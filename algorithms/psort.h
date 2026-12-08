#pragma once

#include "concepts.h"
#include "parallel.h"

#include <algorithm>
#include <cmath>
#include <functional>
#include <iterator>
#include <ranges>
#include <type_traits>
#include <utility>
#include <vector>

namespace mt {

/// Adaptive parallel sort: `std::sort` below `par::default_cutoff`, otherwise
/// chunk-sort + pairwise `inplace_merge`.
///
/// Example:
///   std::vector<int> v{3, 1, 4, 1, 5};
///   mt::psort(v);
///   // v == {1, 1, 3, 4, 5}
template <std::random_access_iterator I, typename Comp = std::less<>>
void psort(I first, I last, Comp comp = {})
{
    using D = std::iter_difference_t<I>;
    const D n = last - first;
    if (n < 2) {
        return;
    }
    const unsigned t = par::thread_count();
    if (static_cast<std::size_t>(n) < par::default_cutoff || t <= 1) {
        std::sort(first, last, comp);
        return;
    }

    const unsigned chunks = par::worker_chunks(static_cast<std::size_t>(n));
    if (chunks == 0) {
        return;
    }
    std::vector<I> cuts(chunks + 1);
    cuts[0] = first;
    for (unsigned i = 0; i < chunks; ++i) {
        cuts[i + 1] =
            first + static_cast<D>(par::split_at(static_cast<std::size_t>(n), i + 1, chunks));
    }

    par::for_index(chunks, [&](std::size_t i) { std::sort(cuts[i], cuts[i + 1], comp); });

    for (unsigned width = 1; width < chunks; width *= 2) {
        const unsigned stride = width * 2;
        const unsigned jobs = (chunks + stride - 1) / stride;
        par::for_index(jobs, [&](std::size_t j) {
            const unsigned lo = static_cast<unsigned>(j) * stride;
            const unsigned mid = lo + width;
            if (mid >= chunks) {
                return;
            }
            const unsigned hi = std::min(lo + stride, chunks);
            std::inplace_merge(cuts[lo], cuts[mid], cuts[hi], comp);
        });
    }
}

template <std::ranges::random_access_range R, typename Comp = std::less<>>
void psort(R&& range, Comp comp = {})
{
    psort(std::ranges::begin(range), std::ranges::end(range), std::move(comp));
}

/// Parallel bucket sort for arithmetic values: histogram into B buckets, sort
/// each bucket, concatenate. Dual-GPU offload is not implemented (no CUDA/HIP
/// in this tree); buckets run on CPU threads instead.
///
/// Example:
///   std::vector<int> v{9, 1, 8, 2, 7};
///   mt::partial_bucketsort(v);
///   // v == {1, 2, 7, 8, 9}
template <std::random_access_iterator I>
    requires Number<std::iter_value_t<I>>
void partial_bucketsort(I first, I last)
{
    using T = std::iter_value_t<I>;
    using D = std::iter_difference_t<I>;
    const D diff = last - first;
    if (diff < 2) {
        return;
    }
    const auto n = static_cast<std::size_t>(diff);
    if (n < par::default_cutoff || par::thread_count() <= 1) {
        std::sort(first, last);
        return;
    }
    if constexpr (std::integral<T> && sizeof(T) > sizeof(int)) {
        std::sort(first, last);
    } else {
        T lo = *first;
        T hi = lo;
        if constexpr (std::floating_point<T>) {
            if (!std::isfinite(lo)) {
                std::sort(first, last);
                return;
            }
        }
        for (I it = first + 1; it != last; ++it) {
            const T v = *it;
            if constexpr (std::floating_point<T>) {
                if (!std::isfinite(v)) {
                    std::sort(first, last);
                    return;
                }
            }
            if (v < lo) {
                lo = v;
            } else if (hi < v) {
                hi = v;
            }
        }
        if (lo == hi) {
            return;
        }

        const std::size_t B = std::min(
            n, std::max<std::size_t>(static_cast<std::size_t>(par::thread_count()) * 8, 16));
        const double dlo = static_cast<double>(lo);
        const double span = static_cast<double>(hi) - dlo;
        if (!std::isfinite(dlo) || !std::isfinite(span) || span <= 0.0) {
            std::sort(first, last);
            return;
        }
        const double scale = static_cast<double>(B - 1) / span;
        auto bucket_of = [dlo, scale, B](T v) -> std::size_t {
            const double scaled = (static_cast<double>(v) - dlo) * scale;
            if (scaled <= 0.0) {
                return 0;
            }
            const auto i = static_cast<std::size_t>(scaled);
            return i < B ? i : B - 1;
        };

        const unsigned chunks = par::worker_chunks(n);
        if (chunks == 0) {
            std::sort(first, last);
            return;
        }

        // Pass 1: flat per-chunk histograms (1 allocation instead of chunks * B vectors).
        std::vector<std::size_t> hist(static_cast<std::size_t>(chunks) * B, 0);
        par::for_index(chunks, [&](std::size_t c) {
            auto [b, e] = par::chunk_bounds(first, n, static_cast<unsigned>(c), chunks);
            std::size_t* counts = hist.data() + c * B;
            for (; b != e; ++b) {
                ++counts[bucket_of(*b)];
            }
        });

        // Prefix sum to compute global bucket boundaries and per-chunk scatter cursors.
        std::vector<std::size_t> bucket_offsets(B + 1, 0);
        std::size_t running = 0;
        for (std::size_t k = 0; k < B; ++k) {
            bucket_offsets[k] = running;
            for (unsigned c = 0; c < chunks; ++c) {
                const std::size_t idx = static_cast<std::size_t>(c) * B + k;
                const std::size_t cnt = hist[idx];
                hist[idx] = running;
                running += cnt;
            }
        }
        bucket_offsets[B] = running;

        // Pass 2: contention-free parallel scatter into a single contiguous scratch buffer.
        std::vector<T> scratch(n);
        par::for_index(chunks, [&](std::size_t c) {
            auto [b, e] = par::chunk_bounds(first, n, static_cast<unsigned>(c), chunks);
            std::size_t* offsets = hist.data() + c * B;
            for (; b != e; ++b) {
                const T v = *b;
                scratch[offsets[bucket_of(v)]++] = v;
            }
        });

        // Pass 3: sort each bucket in place inside `scratch` and write back in parallel.
        par::for_index(B, [&](std::size_t k) {
            const auto b_off = static_cast<D>(bucket_offsets[k]);
            const auto e_off = static_cast<D>(bucket_offsets[k + 1]);
            std::sort(scratch.begin() + b_off, scratch.begin() + e_off);
            std::copy(scratch.begin() + b_off, scratch.begin() + e_off, first + b_off);
        });
    }
}

template <std::ranges::random_access_range R>
    requires Number<std::ranges::range_value_t<R>>
void partial_bucketsort(R&& range)
{
    partial_bucketsort(std::ranges::begin(range), std::ranges::end(range));
}

}  // namespace mt
