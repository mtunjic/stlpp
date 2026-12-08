#pragma once

#include "sort.h"

#include <algorithm>
#include <array>
#include <concepts>
#include <functional>
#include <iterator>
#include <ranges>
#include <utility>
#include <vector>

namespace mt {

/// Merge two sorted ranges into `dest`.
///
/// Example:
///   mt::merge(std::vector{1, 3}, std::vector{2, 4});  // {1, 2, 3, 4}
template <std::input_iterator I1, std::sentinel_for<I1> S1, std::input_iterator I2,
          std::sentinel_for<I2> S2, std::weakly_incrementable O, typename Comp = std::less<>>
constexpr O merge(I1 a, S1 a_last, I2 b, S2 b_last, O dest, Comp comp = {})
{
    return std::ranges::merge(a, a_last, b, b_last, dest, std::move(comp)).out;
}

template <std::ranges::input_range R1, std::ranges::input_range R2, typename Comp = std::less<>>
[[nodiscard]] constexpr auto merge(R1&& a, R2&& b, Comp comp = {})
{
    std::vector<std::ranges::range_value_t<R1>> out;
    if constexpr (std::ranges::sized_range<R1> && std::ranges::sized_range<R2>) {
        out.reserve(static_cast<std::size_t>(std::ranges::size(a)) +
                    static_cast<std::size_t>(std::ranges::size(b)));
    }
    merge(std::ranges::begin(a), std::ranges::end(a), std::ranges::begin(b), std::ranges::end(b),
          std::back_inserter(out), std::move(comp));
    return out;
}

template <std::input_iterator I1, std::sentinel_for<I1> S1, std::input_iterator I2,
          std::sentinel_for<I2> S2, std::weakly_incrementable O, typename Comp = std::less<>>
constexpr O set_union(I1 a, S1 a_last, I2 b, S2 b_last, O dest, Comp comp = {})
{
    return std::ranges::set_union(a, a_last, b, b_last, dest, std::move(comp)).out;
}

template <std::ranges::input_range R1, std::ranges::input_range R2, typename Comp = std::less<>>
[[nodiscard]] constexpr auto set_union(R1&& a, R2&& b, Comp comp = {})
{
    std::vector<std::ranges::range_value_t<R1>> out;
    if constexpr (std::ranges::sized_range<R1> && std::ranges::sized_range<R2>) {
        out.reserve(std::max(static_cast<std::size_t>(std::ranges::size(a)),
                             static_cast<std::size_t>(std::ranges::size(b))));
    }
    set_union(std::ranges::begin(a), std::ranges::end(a), std::ranges::begin(b),
              std::ranges::end(b), std::back_inserter(out), std::move(comp));
    return out;
}

template <std::input_iterator I1, std::sentinel_for<I1> S1, std::input_iterator I2,
          std::sentinel_for<I2> S2, std::weakly_incrementable O, typename Comp = std::less<>>
constexpr O set_intersection(I1 a, S1 a_last, I2 b, S2 b_last, O dest, Comp comp = {})
{
    return std::ranges::set_intersection(a, a_last, b, b_last, dest, std::move(comp)).out;
}

template <std::ranges::input_range R1, std::ranges::input_range R2, typename Comp = std::less<>>
[[nodiscard]] constexpr auto set_intersection(R1&& a, R2&& b, Comp comp = {})
{
    std::vector<std::ranges::range_value_t<R1>> out;
    if constexpr (std::ranges::sized_range<R1> && std::ranges::sized_range<R2>) {
        out.reserve(std::min(static_cast<std::size_t>(std::ranges::size(a)),
                             static_cast<std::size_t>(std::ranges::size(b))));
    }
    set_intersection(std::ranges::begin(a), std::ranges::end(a), std::ranges::begin(b),
                     std::ranges::end(b), std::back_inserter(out), std::move(comp));
    return out;
}

/// Merge two adjacent counted sorted ranges using a buffer of size `n0` (EoP).
/// Precondition: `[f0, f0+n0)` and `[f1, f1+n1)` are sorted and adjacent
/// (`f1 == f0 + n0`). Returns the end of the merged range.
template <std::forward_iterator I, std::forward_iterator B, typename N, typename Comp = std::less<>>
    requires std::indirectly_movable<I, B> && std::indirectly_movable<B, I>
[[nodiscard]] constexpr I merge_n_with_buffer(I f0, N n0, I f1, N n1, B buffer, Comp comp = {})
{
    if (n0 <= N{0}) {
        I end = f1;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n1));
        return end;
    }
    if (n1 <= N{0}) {
        I end = f0;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n0));
        return end;
    }
    B buf_end = buffer;
    I cur = f0;
    for (N k = N{0}; k < n0; ++k, ++cur, ++buf_end) {
        *buf_end = std::move(*cur);
    }
    I f1_end = f1;
    std::advance(f1_end, static_cast<std::iter_difference_t<I>>(n1));

    B b = buffer;
    I out = f0;
    while (b != buf_end && f1 != f1_end) {
        if (std::invoke(comp, *f1, *b)) {
            *out = std::move(*f1);
            ++f1;
        } else {
            *out = std::move(*b);
            ++b;
        }
        ++out;
    }
    if (b != buf_end) {
        out = std::move(b, buf_end, out);
    } else if (out != f1) {
        out = std::move(f1, f1_end, out);
    } else {
        out = f1_end;
    }
    return out;
}

/// Merge-sort of `n` elements using a buffer of size at least `ceil(n/2)`.
template <std::forward_iterator I, std::forward_iterator B, typename N, typename Comp = std::less<>>
    requires std::indirectly_movable<I, B> && std::indirectly_movable<B, I>
[[nodiscard]] constexpr I sort_n_with_buffer(I first, N n, B buffer, Comp comp = {})
{
    if (n <= N{0}) {
        return first;
    }
    const N h = n / N{2};
    if (h == N{0}) {
        I end = first;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n));
        return end;
    }
    I mid = sort_n_with_buffer(first, h, buffer, comp);
    (void)sort_n_with_buffer(mid, n - h, buffer, comp);
    return merge_n_with_buffer(first, h, mid, n - h, buffer, comp);
}

/// Counted merge-sort allocating an internal buffer of size `ceil(n/2)`.
template <std::forward_iterator I, typename N, typename Comp = std::less<>>
[[nodiscard]] constexpr I sort_n(I first, N n, Comp comp = {})
{
    if (n <= N{1}) {
        I end = first;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n > N{0} ? n : N{0}));
        return end;
    }
    using T = std::iter_value_t<I>;
    std::vector<T> buf(static_cast<std::size_t>(n / N{2} + n % N{2}));
    return sort_n_with_buffer(first, n, buf.begin(), std::move(comp));
}

/// Adaptive merge: use the buffer when large enough for `n0`, otherwise perform
/// a stable zero-allocation divide-and-conquer rotation merge (EoP).
template <std::forward_iterator I, std::forward_iterator B, typename N, typename Comp = std::less<>>
    requires std::indirectly_movable<I, B> && std::indirectly_movable<B, I>
[[nodiscard]] constexpr I merge_n_adaptive(I f0, N n0, I f1, N n1, B buffer, N n_buf,
                                           Comp comp = {})
{
    if (n0 <= N{0}) {
        I end = f1;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n1));
        return end;
    }
    if (n1 <= N{0}) {
        I end = f0;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n0));
        return end;
    }
    if (n_buf >= n0) {
        return merge_n_with_buffer(f0, n0, f1, n1, buffer, comp);
    }

    if (n0 >= n1) {
        const N n0_0 = n0 / N{2};
        I f0_1 = f0;
        std::advance(f0_1, static_cast<std::iter_difference_t<I>>(n0_0));
        I f1_1 = lower_bound_n(f1, n1, *f0_1, comp);
        const N n1_0 = static_cast<N>(std::distance(f1, f1_1));
        const N n0_1 = n0 - n0_0;
        const N n1_1 = n1 - n1_0;
        I new_mid = std::rotate(f0_1, f1, f1_1);
        (void)merge_n_adaptive(f0, n0_0, f0_1, n1_0, buffer, n_buf, comp);
        return merge_n_adaptive(std::next(new_mid), n0_1 - N{1}, f1_1, n1_1, buffer, n_buf, comp);
    }

    const N n1_0 = n1 / N{2};
    I f1_1 = f1;
    std::advance(f1_1, static_cast<std::iter_difference_t<I>>(n1_0));
    I f0_1 = upper_bound_n(f0, n0, *f1_1, comp);
    const N n0_0 = static_cast<N>(std::distance(f0, f0_1));
    const N n0_1 = n0 - n0_0;
    const N n1_1 = n1 - n1_0;
    I new_mid = std::rotate(f0_1, f1, f1_1);
    (void)merge_n_adaptive(f0, n0_0, f0_1, n1_0, buffer, n_buf, comp);
    return merge_n_adaptive(new_mid, n0_1, f1_1, n1_1, buffer, n_buf, comp);
}

/// Adaptive counted merge-sort using a caller-provided buffer of size `n_buf`.
template <std::forward_iterator I, std::forward_iterator B, typename N, typename Comp = std::less<>>
    requires std::indirectly_movable<I, B> && std::indirectly_movable<B, I>
[[nodiscard]] constexpr I sort_n_adaptive(I first, N n, B buffer, N n_buf, Comp comp = {})
{
    if (n <= N{0}) {
        return first;
    }
    const N h = n / N{2};
    if (h == N{0}) {
        I end = first;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n));
        return end;
    }
    I mid = sort_n_adaptive(first, h, buffer, n_buf, comp);
    (void)sort_n_adaptive(mid, n - h, buffer, n_buf, comp);
    return merge_n_adaptive(first, h, mid, n - h, buffer, n_buf, comp);
}

/// Convenience: adaptive sort with a small fixed-size stack buffer (zero heap
/// allocation for small value types), falling back to a small heap buffer.
template <std::forward_iterator I, typename N, typename Comp = std::less<>>
[[nodiscard]] constexpr I advanced_sort_n(I first, N n, Comp comp = {})
{
    using T = std::iter_value_t<I>;
    constexpr std::size_t k_stack_sz = 32;
    constexpr N k_stack = static_cast<N>(k_stack_sz);
    if (n <= N{1}) {
        I end = first;
        std::advance(end, static_cast<std::iter_difference_t<I>>(n > N{0} ? n : N{0}));
        return end;
    }
    if constexpr (std::default_initializable<T> && sizeof(T) <= 64) {
        std::array<T, k_stack_sz> stack_buf{};
        if (n <= k_stack * N{2}) {
            return sort_n_with_buffer(first, n, stack_buf.begin(), std::move(comp));
        }
        return sort_n_adaptive(first, n, stack_buf.begin(), k_stack, std::move(comp));
    } else {
        if (n <= k_stack * N{2}) {
            std::vector<T> buf(static_cast<std::size_t>(n / N{2} + n % N{2}));
            return sort_n_with_buffer(first, n, buf.begin(), std::move(comp));
        }
        std::vector<T> buf(k_stack_sz);
        return sort_n_adaptive(first, n, buf.begin(), k_stack, std::move(comp));
    }
}

}  // namespace mt
