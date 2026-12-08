#pragma once

#include "concepts.h"
#include "copy.h"
#include "iterator_ops.h"

#include <algorithm>
#include <iterator>
#include <ranges>
#include <utility>
#include <vector>

namespace mt {

/// Rotate `[first, last)` so `middle` becomes the new first element (EoP ch. 9).
/// Returns the iterator to the element that was previously at `first`
/// (`first + (last - middle)`). Used by `slide` / `shift_by` via `std::rotate`;
/// prefer `mt::rotate` when you need the EoP return value explicitly.
///
/// Example:
///   std::vector<int> v{0, 1, 2, 3, 4};
///   auto p = mt::rotate(v.begin(), v.begin() + 2, v.end());
///   // v == {2, 3, 4, 0, 1}, *p == 0
template <std::forward_iterator I>
[[nodiscard]] constexpr I rotate(I first, I middle, I last)
{
    if (middle == first) {
        return last;
    }
    if (middle == last) {
        return first;
    }
    return std::rotate(first, middle, last);
}

template <std::ranges::forward_range R>
[[nodiscard]] constexpr auto rotate(R& range, std::ranges::iterator_t<R> middle)
{
    return rotate(std::ranges::begin(range), middle, std::ranges::end(range));
}

/// Buffer-assisted rotate: move `[first, middle)` aside, slide `[middle, last)`
/// left, then restore the prefix. Returns the same iterator as `rotate`.
template <std::forward_iterator I, std::forward_iterator B>
    requires std::indirectly_movable<I, B> && std::indirectly_movable<B, I>
[[nodiscard]] constexpr I rotate_with_buffer(I first, I middle, I last, B buffer)
{
    if (middle == first) {
        return last;
    }
    if (middle == last) {
        return first;
    }
    B buf_end = std::move(first, middle, buffer);
    I mid_prime = std::move(middle, last, first);
    std::move(buffer, buf_end, mid_prime);
    return mid_prime;
}

/// Allocate a temporary buffer for the shorter side (when bidirectional) and rotate.
template <std::forward_iterator I>
[[nodiscard]] constexpr I rotate_with_buffer(I first, I middle, I last)
{
    if (middle == first) {
        return last;
    }
    if (middle == last) {
        return first;
    }
    using T = Value_type<I>;
    const auto n_left = static_cast<std::size_t>(std::distance(first, middle));
    if constexpr (std::bidirectional_iterator<I>) {
        const auto n_right = static_cast<std::size_t>(std::distance(middle, last));
        if (n_right < n_left) {
            std::vector<T> buf(n_right);
            auto buf_end = std::move(middle, last, buf.begin());
            std::move_backward(first, middle, last);
            return std::move(buf.begin(), buf_end, first);
        }
    }
    std::vector<T> buf(n_left);
    return rotate_with_buffer(first, middle, last, buf.begin());
}

}  // namespace mt
