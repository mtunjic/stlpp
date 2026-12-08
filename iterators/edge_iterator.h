#pragma once

#include "concepts.h"

#include <iterator>
#include <ranges>
#include <utility>

namespace mt {

/// Forward iterator over consecutive pairs `(a[i], a[i+1])` — the edges of a
/// path. A range of n vertices has n-1 edges. Empty and singleton ranges have
/// no edges.
///
/// Example:
///   std::vector<int> v{1, 2, 3, 4};
///   for (auto [from, to] : mt::edges(v)) {
///       // (1,2), (2,3), (3,4)
///   }
template <std::forward_iterator I>
class edge_iterator {
public:
    using iterator_concept = std::forward_iterator_tag;
    using iterator_category = std::forward_iterator_tag;
    using value_type = std::pair<std::iter_value_t<I>, std::iter_value_t<I>>;
    using difference_type = std::iter_difference_t<I>;
    using reference = value_type;
    using pointer = void;

    constexpr edge_iterator() = default;
    constexpr edge_iterator(I current, I limit) : current_(current), limit_(limit) {}

    [[nodiscard]] constexpr reference operator*() const
    {
        I next = current_;
        ++next;
        return {static_cast<std::iter_value_t<I>>(*current_),
                static_cast<std::iter_value_t<I>>(*next)};
    }

    constexpr edge_iterator& operator++()
    {
        ++current_;
        return *this;
    }

    constexpr edge_iterator operator++(int)
    {
        edge_iterator tmp = *this;
        ++*this;
        return tmp;
    }

    friend constexpr bool operator==(edge_iterator a, edge_iterator b)
    {
        return a.current_ == b.current_;
    }

    [[nodiscard]] constexpr I base() const { return current_; }
    [[nodiscard]] constexpr I limit() const { return limit_; }

private:
    I current_{};
    I limit_{};
};

template <std::forward_iterator I>
class edge_range {
    I first_{};
    I last_{};

public:
    constexpr edge_range() = default;
    constexpr edge_range(I first, I last) : first_(first), last_(last) {}

    [[nodiscard]] constexpr edge_iterator<I> begin() const { return {first_, last_}; }

    [[nodiscard]] constexpr edge_iterator<I> end() const
    {
        I cur = first_;
        if (cur == last_) {
            return {cur, last_};
        }
        I nxt = cur;
        ++nxt;
        if (nxt == last_) {
            return {first_, last_};
        }
        if constexpr (std::bidirectional_iterator<I>) {
            return {std::prev(last_), last_};
        } else {
            I e = nxt;
            while (++nxt != last_) {
                ++e;
            }
            return {e, last_};
        }
    }
};

template <std::forward_iterator I>
[[nodiscard]] constexpr edge_range<I> edges(I first, I last)
{
    return {first, last};
}

template <std::ranges::forward_range R>
[[nodiscard]] constexpr auto edges(R& range)
{
    return edges(std::ranges::begin(range), std::ranges::end(range));
}

}  // namespace mt
