#pragma once

#include "parallel.h"

#include <algorithm>
#include <atomic>
#include <functional>
#include <iterator>
#include <ranges>
#include <vector>

namespace mt {

/// Parallel `find_if`. Returns the leftmost match, or `last`.
/// Sequential below `par::default_cutoff`.
///
/// Example:
///   std::vector<int> v{1, 3, 4, 6};
///   auto it = mt::pfind_if(v, [](int x) { return x % 2 == 0; });
///   // *it == 4
template <std::random_access_iterator I, std::sentinel_for<I> S, typename P>
    requires std::predicate<P&, std::iter_reference_t<I>>
[[nodiscard]] I pfind_if(I first, S last, P pred)
{
    using D = std::iter_difference_t<I>;
    const I end = std::ranges::next(first, last);
    const D n = end - first;
    if (n <= 0) {
        return end;
    }
    const unsigned t = par::thread_count();
    if (static_cast<std::size_t>(n) <= par::default_cutoff || t <= 1) {
        return std::find_if(first, end, std::move(pred));
    }

    const unsigned chunks = par::worker_chunks(static_cast<std::size_t>(n));
    if (chunks == 0) {
        return end;
    }
    std::vector<I> hits(chunks, end);
    std::atomic<std::size_t> earliest_chunk{chunks};
    par::for_index(chunks, [&](std::size_t c) {
        if (earliest_chunk.load(std::memory_order_relaxed) <= c) {
            return;
        }
        auto [b, e] =
            par::chunk_bounds(first, static_cast<std::size_t>(n), static_cast<unsigned>(c), chunks);
        constexpr D k_check_stride = 256;
        while (b < e) {
            if (earliest_chunk.load(std::memory_order_relaxed) <= c) {
                return;
            }
            const I seg_end = (e - b > k_check_stride) ? (b + k_check_stride) : e;
            auto it = std::find_if(b, seg_end, pred);
            if (it != seg_end) {
                hits[c] = it;
                std::size_t prev = earliest_chunk.load(std::memory_order_relaxed);
                while (c < prev &&
                       !earliest_chunk.compare_exchange_weak(prev, c, std::memory_order_relaxed)) {
                }
                return;
            }
            b = seg_end;
        }
    });
    const std::size_t best_chunk = earliest_chunk.load(std::memory_order_relaxed);
    return best_chunk < chunks ? hits[best_chunk] : end;
}

template <std::ranges::random_access_range R, typename P>
[[nodiscard]] auto pfind_if(R& range, P pred)
{
    return pfind_if(std::ranges::begin(range), std::ranges::end(range), std::move(pred));
}

/// Parallel `find`. Returns the leftmost match, or `last`.
///
/// Example:
///   std::vector<int> v{9, 1, 4, 1};
///   auto it = mt::pfind(v, 1);  // first 1
template <std::random_access_iterator I, std::sentinel_for<I> S, typename T>
[[nodiscard]] I pfind(I first, S last, const T& value)
{
    return pfind_if(first, last, [&](const auto& x) { return x == value; });
}

template <std::ranges::random_access_range R, typename T>
[[nodiscard]] auto pfind(R& range, const T& value)
{
    return pfind(std::ranges::begin(range), std::ranges::end(range), value);
}

}  // namespace mt
