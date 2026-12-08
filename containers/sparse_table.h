#pragma once

#include "concepts.h"

#include <bit>
#include <cstddef>
#include <initializer_list>
#include <ranges>
#include <span>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

/// Static Sparse Table for O(1) overlapping range queries `[l, r)` over any
/// C++23 `Idempotent_operation` (e.g., `minimum`, `maximum`, `gcd`, bitwise `&`/`|`).
/// Build time and space are O(n log n); every query performs exactly one `op` call.
template <typename T, typename Op>
    requires Idempotent_operation<Op, T>
class sparse_table {
    std::size_t n_ = 0;
    std::vector<std::vector<T>> table_;
    Op op_{};

public:
    using value_type = T;
    using operation_type = Op;

    constexpr sparse_table() = default;

    template <std::ranges::input_range R>
        requires std::convertible_to<std::ranges::range_value_t<R>, T>
    constexpr explicit sparse_table(R&& r, Op op = {})
        : op_(std::move(op))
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

    constexpr sparse_table(std::initializer_list<T> init, Op op = {})
        : sparse_table(std::span<const T>(init.begin(), init.size()), std::move(op))
    {}

    constexpr void build(std::span<const T> values)
    {
        n_ = values.size();
        table_.clear();
        if (n_ == 0) {
            return;
        }
        const std::size_t levels = std::bit_width(n_);
        table_.resize(levels);
        table_[0].assign(values.begin(), values.end());
        for (std::size_t k = 1; k < levels; ++k) {
            const std::size_t half = std::size_t{1} << (k - 1);
            const std::size_t span_len = std::size_t{1} << k;
            const std::size_t count = n_ - span_len + 1;
            table_[k].resize(count);
            for (std::size_t i = 0; i < count; ++i) {
                table_[k][i] = op_(table_[k - 1][i], table_[k - 1][i + half]);
            }
        }
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return n_; }
    [[nodiscard]] constexpr bool empty() const noexcept { return n_ == 0; }
    [[nodiscard]] constexpr std::size_t levels() const noexcept { return table_.size(); }

    /// O(1) idempotent range query over non-empty half-open interval `[l, r)`.
    [[nodiscard]] constexpr T query(std::size_t l, std::size_t r) const
    {
        if (l >= r || r > n_) {
            throw std::out_of_range("sparse_table::query requires 0 <= l < r <= size()");
        }
        const std::size_t len = r - l;
        const std::size_t k = std::bit_width(len) - 1;
        return op_(table_[k][l], table_[k][r - (std::size_t{1} << k)]);
    }

    [[nodiscard]] constexpr std::span<const T> level(std::size_t k) const
    {
        return table_.at(k);
    }
};

} // namespace mt
