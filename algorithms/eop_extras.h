#pragma once

#include "concepts.h"
#include "select.h"

#include <algorithm>
#include <cstddef>
#include <functional>
#include <initializer_list>
#include <iterator>
#include <queue>
#include <random>
#include <ranges>
#include <utility>
#include <vector>

namespace mt {

/// Set difference of two sorted ranges (`a \ b`).
template <std::input_iterator I1, std::sentinel_for<I1> S1, std::input_iterator I2,
          std::sentinel_for<I2> S2, std::weakly_incrementable O, typename Comp = std::less<>>
constexpr O set_difference(I1 a, S1 a_last, I2 b, S2 b_last, O dest, Comp comp = {})
{
    return std::ranges::set_difference(a, a_last, b, b_last, dest, std::move(comp)).out;
}

template <std::ranges::input_range R1, std::ranges::input_range R2, typename Comp = std::less<>>
[[nodiscard]] constexpr auto set_difference(R1&& a, R2&& b, Comp comp = {})
{
    std::vector<std::ranges::range_value_t<R1>> out;
    set_difference(std::ranges::begin(a), std::ranges::end(a), std::ranges::begin(b),
                   std::ranges::end(b), std::back_inserter(out), std::move(comp));
    return out;
}

/// Symmetric difference of two sorted ranges (`(a \ b) U (b \ a)`).
template <std::input_iterator I1, std::sentinel_for<I1> S1, std::input_iterator I2,
          std::sentinel_for<I2> S2, std::weakly_incrementable O, typename Comp = std::less<>>
constexpr O set_symmetric_difference(I1 a, S1 a_last, I2 b, S2 b_last, O dest, Comp comp = {})
{
    return std::ranges::set_symmetric_difference(a, a_last, b, b_last, dest, std::move(comp)).out;
}

template <std::ranges::input_range R1, std::ranges::input_range R2, typename Comp = std::less<>>
[[nodiscard]] constexpr auto set_symmetric_difference(R1&& a, R2&& b, Comp comp = {})
{
    std::vector<std::ranges::range_value_t<R1>> out;
    set_symmetric_difference(std::ranges::begin(a), std::ranges::end(a), std::ranges::begin(b),
                             std::ranges::end(b), std::back_inserter(out), std::move(comp));
    return out;
}

/// Merge K sorted ranges in O(N log K) using a min-heap over range cursors.
template <std::ranges::input_range OuterRange, typename Comp = std::less<>>
    requires std::ranges::forward_range<std::ranges::range_value_t<OuterRange>>
[[nodiscard]] constexpr auto k_way_merge(const OuterRange& runs, Comp comp = {})
{
    using Inner = std::ranges::range_value_t<OuterRange>;
    using T = std::ranges::range_value_t<Inner>;
    using Iter = std::ranges::iterator_t<const Inner>;
    using Sent = std::ranges::sentinel_t<const Inner>;

    struct cursor {
        Iter it;
        Sent end;
        std::size_t run_id;
    };

    auto heap_cmp = [&comp](const cursor& a, const cursor& b) {
        if (std::invoke(comp, *b.it, *a.it)) {
            return true;
        }
        if (std::invoke(comp, *a.it, *b.it)) {
            return false;
        }
        return a.run_id > b.run_id;  // stable tie-break by run index
    };

    std::vector<cursor> heap;
    std::size_t idx = 0;
    for (const auto& run : runs) {
        auto first = std::ranges::begin(run);
        auto last = std::ranges::end(run);
        if (first != last) {
            heap.push_back(cursor{first, last, idx});
        }
        ++idx;
    }
    std::ranges::make_heap(heap, heap_cmp);

    std::vector<T> out;
    while (!heap.empty()) {
        std::ranges::pop_heap(heap, heap_cmp);
        cursor top = heap.back();
        heap.pop_back();
        out.push_back(*top.it);
        ++top.it;
        if (top.it != top.end) {
            heap.push_back(top);
            std::ranges::push_heap(heap, heap_cmp);
        }
    }
    return out;
}

/// Counted selection (Hoare / median-of-3 quickselect) placing the k-th smallest element
/// of `[first, first + n)` at `first + k` in expected O(n) time.
template <std::random_access_iterator I, Integer N, Integer K, typename Comp = std::less<>>
constexpr I quickselect_n(I first, N n, K k, Comp comp = {})
{
    using diff_t = std::iter_difference_t<I>;
    if (n <= N{0}) {
        return first;
    }
    const diff_t count = static_cast<diff_t>(n);
    if (k < K{0} || static_cast<diff_t>(k) >= count) {
        return first + count;
    }

    const diff_t target = static_cast<diff_t>(k);
    diff_t lo = 0;
    diff_t hi = count;
    while (hi - lo > 1) {
        const diff_t mid = lo + (hi - lo) / 2;
        const auto pivot = select_1_3(first[lo], first[mid], first[hi - 1], comp);

        // 3-way Dutch national flag partition around pivot
        diff_t lt = lo;
        diff_t i = lo;
        diff_t gt = hi;
        while (i < gt) {
            if (std::invoke(comp, first[i], pivot)) {
                std::iter_swap(first + lt, first + i);
                ++lt;
                ++i;
            } else if (std::invoke(comp, pivot, first[i])) {
                --gt;
                std::iter_swap(first + i, first + gt);
            } else {
                ++i;
            }
        }

        if (target < lt) {
            hi = lt;
        } else if (target >= gt) {
            lo = gt;
        } else {
            return first + target;
        }
    }
    return first + target;
}

/// Stepanov's Sieve of Eratosthenes (From Mathematics to Generic Programming, ch. 3).
/// Returns all primes <= limit in ascending order.
template <Integer I = std::size_t>
[[nodiscard]] constexpr std::vector<I> sieve_of_eratosthenes(I limit)
{
    std::vector<I> primes;
    if (limit < I{2}) {
        return primes;
    }
    const std::size_t n = static_cast<std::size_t>(limit);
    std::vector<bool> is_prime(n + 1, true);
    is_prime[0] = false;
    is_prime[1] = false;

    for (std::size_t p = 2; p * p <= n; ++p) {
        if (!is_prime[p]) {
            continue;
        }
        for (std::size_t m = p * p; m <= n; m += p) {
            is_prime[m] = false;
        }
    }
    for (std::size_t i = 2; i <= n; ++i) {
        if (is_prime[i]) {
            primes.push_back(static_cast<I>(i));
        }
    }
    return primes;
}

/// Exponential (galloping) lower_bound: O(log pos) when target lies near `first`.
template <std::random_access_iterator I, std::sentinel_for<I> S, typename T,
          typename Comp = std::less<>>
[[nodiscard]] constexpr I gallop_lower_bound(I first, S last, const T& value, Comp comp = {})
{
    const auto n = std::ranges::distance(first, last);
    if (n <= 0 || !std::invoke(comp, *first, value)) {
        return first;
    }

    std::iter_difference_t<I> bound = 1;
    while (bound < n && std::invoke(comp, first[bound], value)) {
        bound <<= 1;
    }
    const auto lo = bound >> 1;
    const auto hi = std::min(bound, n);
    return std::ranges::lower_bound(first + lo, first + hi, value, comp);
}

/// Algorithm R single-pass reservoir sampling over any input iterator/range.
template <std::input_iterator I, std::sentinel_for<I> S, typename URBG>
[[nodiscard]] auto reservoir_sample(I first, S last, std::size_t k, URBG&& rng)
{
    using T = std::iter_value_t<I>;
    std::vector<T> sample;
    if (k == 0) {
        return sample;
    }
    sample.reserve(k);

    std::size_t seen = 0;
    for (; first != last; ++first, ++seen) {
        if (seen < k) {
            sample.push_back(*first);
        } else {
            std::uniform_int_distribution<std::size_t> dist(0, seen);
            const std::size_t j = dist(rng);
            if (j < k) {
                sample[j] = *first;
            }
        }
    }
    return sample;
}

template <std::ranges::input_range R, typename URBG>
[[nodiscard]] auto reservoir_sample(R&& range, std::size_t k, URBG&& rng)
{
    return reservoir_sample(std::ranges::begin(range), std::ranges::end(range), k,
                            std::forward<URBG>(rng));
}

/// Generic Levenshtein edit distance over any two forward ranges using O(min(m, n)) space.
template <std::ranges::forward_range R1, std::ranges::forward_range R2,
          typename Eq = std::equal_to<>>
[[nodiscard]] constexpr std::size_t edit_distance(const R1& a, const R2& b, Eq eq = {})
{
    std::vector<std::ranges::range_value_t<R1>> va(std::ranges::begin(a), std::ranges::end(a));
    std::vector<std::ranges::range_value_t<R2>> vb(std::ranges::begin(b), std::ranges::end(b));

    const std::size_t m = va.size();
    const std::size_t n = vb.size();
    std::vector<std::size_t> prev(n + 1);
    std::vector<std::size_t> curr(n + 1);
    for (std::size_t j = 0; j <= n; ++j) {
        prev[j] = j;
    }

    for (std::size_t i = 1; i <= m; ++i) {
        curr[0] = i;
        for (std::size_t j = 1; j <= n; ++j) {
            const std::size_t cost = std::invoke(eq, va[i - 1], vb[j - 1]) ? 0u : 1u;
            curr[j] = std::min({prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost});
        }
        std::swap(prev, curr);
    }
    return prev[n];
}

}  // namespace mt
