#pragma once

#include <algorithm>
#include <cstddef>
#include <ranges>
#include <vector>

namespace mt {

/// Surround a 1-D range with `fill` on both ends.
///
/// Example:
///   mt::border(std::vector<int>{1, 2, 3}, 0);  // {0, 1, 2, 3, 0}
template <std::ranges::input_range R>
[[nodiscard]] constexpr std::vector<std::ranges::range_value_t<R>>
border(R&& range, const std::ranges::range_value_t<R>& fill)
{
    using T = std::ranges::range_value_t<R>;
    std::vector<T> out;
    if constexpr (std::ranges::sized_range<R>) {
        out.reserve(static_cast<std::size_t>(std::ranges::size(range)) + 2);
    }
    out.push_back(fill);
    for (auto&& x : range) {
        out.push_back(static_cast<T>(x));
    }
    out.push_back(fill);
    return out;
}

/// Surround a rectangular grid with a frame of `fill`.
///
/// Example:
///   std::vector<std::vector<int>> g{{1, 2}, {3, 4}};
///   auto b = mt::border(g, 0);
///   // {{0,0,0,0}, {0,1,2,0}, {0,3,4,0}, {0,0,0,0}}
template <typename T>
[[nodiscard]] constexpr std::vector<std::vector<T>> border(const std::vector<std::vector<T>>& grid,
                                                           const T& fill)
{
    if (grid.empty()) {
        return {{fill, fill}, {fill, fill}};
    }
    std::size_t cols = 0;
    for (const auto& row : grid) {
        cols = std::max(cols, row.size());
    }
    const std::size_t width = cols + 2;
    std::vector<std::vector<T>> out;
    out.reserve(grid.size() + 2);
    out.emplace_back(width, fill);
    for (const auto& row : grid) {
        std::vector<T> framed;
        framed.reserve(width);
        framed.push_back(fill);
        framed.insert(framed.end(), row.begin(), row.end());
        framed.insert(framed.end(), width - 1 - row.size(), fill);
        out.push_back(std::move(framed));
    }
    out.emplace_back(width, fill);
    return out;
}

}  // namespace mt
