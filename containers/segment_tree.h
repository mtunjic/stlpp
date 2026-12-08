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

/// Iterative bottom-up Segment Tree parameterized over any C++23 `Monoid_operation`.
/// Supports O(n) build, O(log n) point update, and O(log n) half-open `[l, r)` range fold.
template <typename T, typename Op = std::plus<T>>
    requires Monoid_operation<Op, T>
class segment_tree {
    std::size_t n_ = 0;
    std::size_t leaf_offset_ = 0;
    std::vector<T> tree_;
    Op op_{};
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

    constexpr void rebuild_internal()
    {
        for (std::size_t i = leaf_offset_ - 1; i > 0; --i) {
            tree_[i] = op_(tree_[2 * i], tree_[2 * i + 1]);
        }
    }

public:
    using value_type = T;
    using operation_type = Op;

    constexpr segment_tree() = default;

    constexpr explicit segment_tree(std::size_t n, Op op = {})
        : n_(n)
        , leaf_offset_(n == 0 ? 0 : std::bit_ceil(n))
        , op_(std::move(op))
        , identity_(resolve_identity(op_))
    {
        tree_.assign(leaf_offset_ * 2, identity_);
    }

    constexpr segment_tree(std::size_t n, Op op, T identity)
        : n_(n)
        , leaf_offset_(n == 0 ? 0 : std::bit_ceil(n))
        , op_(std::move(op))
        , identity_(std::move(identity))
    {
        tree_.assign(leaf_offset_ * 2, identity_);
    }

    template <std::ranges::input_range R>
        requires std::convertible_to<std::ranges::range_value_t<R>, T>
    constexpr explicit segment_tree(R&& r, Op op = {})
        : op_(std::move(op))
        , identity_(resolve_identity(op_))
    {
        std::vector<T> init;
        if constexpr (std::ranges::sized_range<R>) {
            init.reserve(std::ranges::size(r));
        }
        for (auto&& x : r) {
            init.emplace_back(static_cast<T>(x));
        }
        build(std::span<const T>(init));
    }

    template <std::ranges::input_range R>
        requires std::convertible_to<std::ranges::range_value_t<R>, T>
    constexpr segment_tree(R&& r, Op op, T identity)
        : op_(std::move(op))
        , identity_(std::move(identity))
    {
        std::vector<T> init;
        if constexpr (std::ranges::sized_range<R>) {
            init.reserve(std::ranges::size(r));
        }
        for (auto&& x : r) {
            init.emplace_back(static_cast<T>(x));
        }
        build(std::span<const T>(init));
    }

    constexpr segment_tree(std::initializer_list<T> init, Op op = {})
        : segment_tree(std::span<const T>(init.begin(), init.size()), std::move(op))
    {}

    constexpr segment_tree(std::initializer_list<T> init, Op op, T identity)
        : segment_tree(std::span<const T>(init.begin(), init.size()),
                       std::move(op),
                       std::move(identity))
    {}

    constexpr void build(std::span<const T> values)
    {
        n_ = values.size();
        leaf_offset_ = n_ == 0 ? 0 : std::bit_ceil(n_);
        tree_.assign(leaf_offset_ * 2, id());
        for (std::size_t i = 0; i < n_; ++i) {
            tree_[leaf_offset_ + i] = values[i];
        }
        if (leaf_offset_ > 1) {
            rebuild_internal();
        }
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return n_; }
    [[nodiscard]] constexpr bool empty() const noexcept { return n_ == 0; }
    [[nodiscard]] constexpr std::size_t leaf_offset() const noexcept { return leaf_offset_; }

    [[nodiscard]] constexpr const T& at(std::size_t index) const
    {
        if (index >= n_) {
            throw std::out_of_range("segment_tree::at index out of range");
        }
        return tree_[leaf_offset_ + index];
    }

    [[nodiscard]] constexpr const T& operator[](std::size_t index) const noexcept
    {
        return tree_[leaf_offset_ + index];
    }

    /// Replace element at `index` with `value` in O(log n).
    constexpr void update(std::size_t index, T value)
    {
        if (index >= n_) {
            throw std::out_of_range("segment_tree::update index out of range");
        }
        std::size_t pos = leaf_offset_ + index;
        tree_[pos] = std::move(value);
        for (pos >>= 1; pos > 0; pos >>= 1) {
            tree_[pos] = op_(tree_[2 * pos], tree_[2 * pos + 1]);
        }
    }

    /// Combine element at `index` with `delta` via `op_(current, delta)` in O(log n).
    constexpr void combine(std::size_t index, const T& delta)
    {
        if (index >= n_) {
            throw std::out_of_range("segment_tree::combine index out of range");
        }
        update(index, op_(tree_[leaf_offset_ + index], delta));
    }

    /// Fold the half-open range `[l, r)` in O(log n), preserving left-to-right associativity
    /// even for non-commutative monoids.
    [[nodiscard]] constexpr T query(std::size_t l, std::size_t r) const
    {
        if (l > r || r > n_) {
            throw std::out_of_range("segment_tree::query range out of bounds");
        }
        if (l == r) {
            return id();
        }
        T left_acc = id();
        T right_acc = id();
        std::size_t left = leaf_offset_ + l;
        std::size_t right = leaf_offset_ + r;
        while (left < right) {
            if ((left & 1u) != 0u) {
                left_acc = op_(left_acc, tree_[left++]);
            }
            if ((right & 1u) != 0u) {
                right_acc = op_(tree_[--right], right_acc);
            }
            left >>= 1;
            right >>= 1;
        }
        return op_(left_acc, right_acc);
    }

    [[nodiscard]] constexpr T query_all() const
    {
        return n_ == 0 ? id() : tree_[1];
    }

    /// Read-only view of the underlying 1-indexed heap array (index 0 unused).
    [[nodiscard]] constexpr std::span<const T> nodes() const noexcept
    {
        return tree_;
    }
};

} // namespace mt
