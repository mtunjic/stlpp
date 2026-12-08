#pragma once

#include <cstddef>
#include <limits>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

namespace detail {

[[nodiscard]] constexpr std::size_t mul_extent(std::size_t a, std::size_t b)
{
    if (b != 0 && a > std::numeric_limits<std::size_t>::max() / b) {
        throw std::length_error("vector_nd size overflow");
    }
    return a * b;
}

}  // namespace detail

/// Dense row-major 2-D array. Supports both `m(r, c)` and C++23 `m[r, c]`.
///
/// Example:
///   mt::vector_2d<int> m(2, 3, 0);
///   m[1, 2] = 7;
///   m.rows();  // 2
template <typename T>
class vector_2d {
    std::size_t rows_ = 0;
    std::size_t cols_ = 0;
    std::vector<T> data_;

    [[nodiscard]] constexpr std::size_t index(std::size_t r, std::size_t c) const noexcept
    {
        return r * cols_ + c;
    }

public:
    constexpr vector_2d() = default;
    constexpr vector_2d(std::size_t rows, std::size_t cols, T fill = T{})
        : rows_(rows),
          cols_(cols),
          data_(detail::mul_extent(rows, cols), std::move(fill))
    {}

    [[nodiscard]] constexpr std::size_t rows() const noexcept { return rows_; }
    [[nodiscard]] constexpr std::size_t cols() const noexcept { return cols_; }
    [[nodiscard]] constexpr std::size_t size() const noexcept { return data_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return data_.empty(); }

    [[nodiscard]] constexpr T& operator()(std::size_t r, std::size_t c)
    {
        check(r, c);
        return data_[index(r, c)];
    }
    [[nodiscard]] constexpr const T& operator()(std::size_t r, std::size_t c) const
    {
        check(r, c);
        return data_[index(r, c)];
    }

#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
    [[nodiscard]] constexpr T& operator[](std::size_t r, std::size_t c) { return (*this)(r, c); }
    [[nodiscard]] constexpr const T& operator[](std::size_t r, std::size_t c) const
    {
        return (*this)(r, c);
    }
#endif

    [[nodiscard]] constexpr T* data() noexcept { return data_.data(); }
    [[nodiscard]] constexpr const T* data() const noexcept { return data_.data(); }

    [[nodiscard]] constexpr auto begin() noexcept { return data_.begin(); }
    [[nodiscard]] constexpr auto end() noexcept { return data_.end(); }
    [[nodiscard]] constexpr auto begin() const noexcept { return data_.begin(); }
    [[nodiscard]] constexpr auto end() const noexcept { return data_.end(); }

private:
    constexpr void check(std::size_t r, std::size_t c) const
    {
        if (r >= rows_ || c >= cols_) {
            throw std::out_of_range("vector_2d index");
        }
    }
};

/// Dense row-major 3-D array. Layout is `i * (d1*d2) + j * d2 + k`.
/// Supports both `v(i, j, k)` and C++23 `v[i, j, k]`.
///
/// Example:
///   mt::vector_3d<int> v(2, 2, 2, 0);
///   v[1, 0, 1] = 4;
template <typename T>
class vector_3d {
    std::size_t d0_ = 0;
    std::size_t d1_ = 0;
    std::size_t d2_ = 0;
    std::vector<T> data_;

    [[nodiscard]] constexpr std::size_t index(std::size_t i, std::size_t j,
                                              std::size_t k) const noexcept
    {
        return (i * d1_ + j) * d2_ + k;
    }

public:
    constexpr vector_3d() = default;
    constexpr vector_3d(std::size_t d0, std::size_t d1, std::size_t d2, T fill = T{})
        : d0_(d0),
          d1_(d1),
          d2_(d2),
          data_(detail::mul_extent(detail::mul_extent(d0, d1), d2), std::move(fill))
    {}

    [[nodiscard]] constexpr std::size_t extent(std::size_t dim) const
    {
        switch (dim) {
        case 0:
            return d0_;
        case 1:
            return d1_;
        case 2:
            return d2_;
        default:
            throw std::out_of_range("vector_3d extent");
        }
    }
    [[nodiscard]] constexpr std::size_t size() const noexcept { return data_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return data_.empty(); }

    [[nodiscard]] constexpr T& operator()(std::size_t i, std::size_t j, std::size_t k)
    {
        check(i, j, k);
        return data_[index(i, j, k)];
    }
    [[nodiscard]] constexpr const T& operator()(std::size_t i, std::size_t j, std::size_t k) const
    {
        check(i, j, k);
        return data_[index(i, j, k)];
    }

#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
    [[nodiscard]] constexpr T& operator[](std::size_t i, std::size_t j, std::size_t k)
    {
        return (*this)(i, j, k);
    }
    [[nodiscard]] constexpr const T& operator[](std::size_t i, std::size_t j, std::size_t k) const
    {
        return (*this)(i, j, k);
    }
#endif

    [[nodiscard]] constexpr T* data() noexcept { return data_.data(); }
    [[nodiscard]] constexpr const T* data() const noexcept { return data_.data(); }

    [[nodiscard]] constexpr auto begin() noexcept { return data_.begin(); }
    [[nodiscard]] constexpr auto end() noexcept { return data_.end(); }
    [[nodiscard]] constexpr auto begin() const noexcept { return data_.begin(); }
    [[nodiscard]] constexpr auto end() const noexcept { return data_.end(); }

private:
    constexpr void check(std::size_t i, std::size_t j, std::size_t k) const
    {
        if (i >= d0_ || j >= d1_ || k >= d2_) {
            throw std::out_of_range("vector_3d index");
        }
    }
};

/// 2-D grid with 4-neighbour walks. Storage is a `vector_2d`.
///
/// Example:
///   mt::grid<int> g(3, 3, 0);
///   g[1, 1] = 1;
///   for (auto [r, c] : g.neighbors4(1, 1)) { ... }
template <typename T>
class grid {
    vector_2d<T> cells_;

public:
    constexpr grid() = default;
    constexpr grid(std::size_t rows, std::size_t cols, T fill = T{})
        : cells_(rows, cols, std::move(fill))
    {}

    [[nodiscard]] constexpr std::size_t rows() const noexcept { return cells_.rows(); }
    [[nodiscard]] constexpr std::size_t cols() const noexcept { return cells_.cols(); }
    [[nodiscard]] constexpr std::size_t size() const noexcept { return cells_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return cells_.empty(); }

    [[nodiscard]] constexpr T& operator()(std::size_t r, std::size_t c) { return cells_(r, c); }
    [[nodiscard]] constexpr const T& operator()(std::size_t r, std::size_t c) const
    {
        return cells_(r, c);
    }

#if defined(__cpp_multidimensional_subscript) && __cpp_multidimensional_subscript >= 202110L
    [[nodiscard]] constexpr T& operator[](std::size_t r, std::size_t c) { return cells_(r, c); }
    [[nodiscard]] constexpr const T& operator[](std::size_t r, std::size_t c) const
    {
        return cells_(r, c);
    }
#endif

    [[nodiscard]] constexpr std::vector<std::pair<std::size_t, std::size_t>>
    neighbors4(std::size_t r, std::size_t c) const
    {
        std::vector<std::pair<std::size_t, std::size_t>> out;
        if (r < rows() && c < cols()) {
            out.reserve(4);
            if (r > 0) {
                out.emplace_back(r - 1, c);
            }
            if (r + 1 < rows()) {
                out.emplace_back(r + 1, c);
            }
            if (c > 0) {
                out.emplace_back(r, c - 1);
            }
            if (c + 1 < cols()) {
                out.emplace_back(r, c + 1);
            }
        }
        return out;
    }
};

}  // namespace mt
