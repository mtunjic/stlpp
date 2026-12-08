#pragma once

#include "concepts.h"
#include "functors.h"

#include <bit>
#include <cstddef>
#include <functional>
#include <initializer_list>
#include <ranges>
#include <span>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

/// Binary Indexed Tree (Fenwick Tree) over a commutative `Monoid_operation` `Op`.
/// Supports O(n) construction, O(log n) point update (`add`), O(log n) prefix query,
/// and O(log n) range query `[l, r)` when an inverse operation `Inv` forms a `Group_operation`.
template <typename T, typename Op = std::plus<T>, typename Inv = std::minus<T>>
    requires Monoid_operation<Op, T>
class fenwick_tree {
    std::vector<T> bit_; // 1-indexed: bit_[1..n]
    Op op_{};
    Inv inv_{};
    T identity_{resolve_identity(op_)};

    [[nodiscard]] static constexpr T resolve_identity(const Op& op)
    {
        if constexpr (requires { identity_element(op); }) {
            return static_cast<T>(identity_element(op));
        } else {
            return T{};
        }
    }

    [[nodiscard]] constexpr const T& id() const noexcept { return identity_; }

public:
    using value_type = T;
    using operation_type = Op;

    constexpr fenwick_tree() = default;

    constexpr explicit fenwick_tree(std::size_t n, Op op = {}, Inv inv = {})
        : op_(std::move(op))
        , inv_(std::move(inv))
        , identity_(resolve_identity(op_))
    {
        bit_.assign(n + 1, identity_);
    }

    constexpr fenwick_tree(std::size_t n, Op op, Inv inv, T identity)
        : op_(std::move(op))
        , inv_(std::move(inv))
        , identity_(std::move(identity))
    {
        bit_.assign(n + 1, identity_);
    }

    template <std::ranges::input_range R>
        requires std::convertible_to<std::ranges::range_value_t<R>, T>
    constexpr explicit fenwick_tree(R&& r, Op op = {}, Inv inv = {})
        : op_(std::move(op))
        , inv_(std::move(inv))
        , identity_(resolve_identity(op_))
    {
        std::vector<T> vals;
        if constexpr (std::ranges::sized_range<R>) {
            vals.reserve(std::ranges::size(r));
        }
        for (auto&& x : r) {
            vals.emplace_back(static_cast<T>(x));
        }
        build(std::span<const T>(vals));
    }

    template <std::ranges::input_range R>
        requires std::convertible_to<std::ranges::range_value_t<R>, T>
    constexpr fenwick_tree(R&& r, Op op, Inv inv, T identity)
        : op_(std::move(op))
        , inv_(std::move(inv))
        , identity_(std::move(identity))
    {
        std::vector<T> vals;
        if constexpr (std::ranges::sized_range<R>) {
            vals.reserve(std::ranges::size(r));
        }
        for (auto&& x : r) {
            vals.emplace_back(static_cast<T>(x));
        }
        build(std::span<const T>(vals));
    }

    constexpr fenwick_tree(std::initializer_list<T> init, Op op = {}, Inv inv = {})
        : fenwick_tree(std::span<const T>(init.begin(), init.size()), std::move(op), std::move(inv))
    {}

    /// Linear-time O(n) Fenwick tree construction.
    constexpr void build(std::span<const T> values)
    {
        const std::size_t n = values.size();
        bit_.assign(n + 1, id());
        for (std::size_t i = 1; i <= n; ++i) {
            bit_[i] = op_(bit_[i], values[i - 1]);
            const std::size_t parent = i + (i & (~i + 1u));
            if (parent <= n) {
                bit_[parent] = op_(bit_[parent], bit_[i]);
            }
        }
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept
    {
        return bit_.empty() ? 0 : bit_.size() - 1;
    }

    [[nodiscard]] constexpr bool empty() const noexcept { return size() == 0; }

    /// Point update at 0-based `index`: applies `a[index] = op_(a[index], delta)` in O(log n).
    constexpr void add(std::size_t index, const T& delta)
    {
        const std::size_t n = size();
        if (index >= n) {
            throw std::out_of_range("fenwick_tree::add index out of range");
        }
        for (std::size_t i = index + 1; i <= n; i += (i & (~i + 1u))) {
            bit_[i] = op_(bit_[i], delta);
        }
    }

    /// Fold prefix `[0, count)` in O(log n).
    [[nodiscard]] constexpr T prefix_query(std::size_t count) const
    {
        if (count > size()) {
            throw std::out_of_range("fenwick_tree::prefix_query count out of range");
        }
        T acc = id();
        for (std::size_t i = count; i > 0; i -= (i & (~i + 1u))) {
            acc = op_(acc, bit_[i]);
        }
        return acc;
    }

    /// Half-open range query `[l, r)` in O(log n), constrained on `Group_operation<Op, Inv, T>`.
    [[nodiscard]] constexpr T range_query(std::size_t l, std::size_t r) const
        requires Group_operation<Op, Inv, T>
    {
        if (l > r || r > size()) {
            throw std::out_of_range("fenwick_tree::range_query range out of bounds");
        }
        return inv_(prefix_query(r), prefix_query(l));
    }

    /// Point value recovery when `Op`/`Inv` forms a group.
    [[nodiscard]] constexpr T at(std::size_t index) const
        requires Group_operation<Op, Inv, T>
    {
        if (index >= size()) {
            throw std::out_of_range("fenwick_tree::at index out of range");
        }
        return range_query(index, index + 1);
    }

    /// Find smallest `count` in `[0, size()]` whose prefix sum is `>= target` (for non-negative
    /// elements under standard addition) in O(log n) using binary lifting.
    [[nodiscard]] constexpr std::size_t lower_bound_prefix(const T& target) const
        requires std::totally_ordered<T>
    {
        const std::size_t n = size();
        std::size_t pos = 0;
        T acc = id();
        for (std::size_t step = n == 0 ? 0 : std::bit_floor(n); step > 0; step >>= 1) {
            if (pos + step <= n) {
                T candidate = op_(acc, bit_[pos + step]);
                if (candidate < target) {
                    acc = std::move(candidate);
                    pos += step;
                }
            }
        }
        return pos + 1 <= n ? pos : n;
    }

    [[nodiscard]] constexpr std::span<const T> tree() const noexcept { return bit_; }
};

} // namespace mt
