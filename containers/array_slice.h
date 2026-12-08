#pragma once

#include <concepts>
#include <cstddef>
#include <span>
#include <stdexcept>
#include <vector>

namespace mt {

/// Non-owning contiguous window (the Slice container). Distinct from the
/// `slice` algorithm, which returns an iterator pair.
///
/// Example:
///   std::vector<int> v{0, 1, 2, 3, 4};
///   mt::array_slice<int> s{v.data() + 1, 3};
///   s[0];          // 1
///   s.size();      // 3
template <typename T>
class array_slice {
    T* data_ = nullptr;
    std::size_t size_ = 0;

public:
    using value_type = T;
    using iterator = T*;
    using const_iterator = const T*;

    constexpr array_slice() noexcept = default;
    constexpr array_slice(T* data, std::size_t n) noexcept
        : data_(data),
          size_(data == nullptr ? 0 : n)
    {}
    constexpr array_slice(std::span<T> s) noexcept : data_(s.data()), size_(s.size()) {}

    template <std::size_t N>
    constexpr explicit array_slice(T (&arr)[N]) noexcept : data_(arr),
                                                           size_(N)
    {}

    constexpr array_slice(std::vector<T>& v) noexcept : data_(v.data()), size_(v.size()) {}
    constexpr array_slice(std::vector<T>& v, std::size_t start, std::size_t count) noexcept
    {
        if (start > v.size()) {
            start = v.size();
        }
        if (count > v.size() - start) {
            count = v.size() - start;
        }
        data_ = v.data() + start;
        size_ = count;
    }

    template <typename U>
        requires std::same_as<T, const U>
    constexpr array_slice(const std::vector<U>& v) noexcept : data_(v.data()),
                                                              size_(v.size())
    {}

    template <typename U>
        requires std::same_as<T, const U>
    constexpr array_slice(const std::vector<U>& v, std::size_t start, std::size_t count) noexcept
    {
        if (start > v.size()) {
            start = v.size();
        }
        if (count > v.size() - start) {
            count = v.size() - start;
        }
        data_ = v.data() + start;
        size_ = count;
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return size_; }
    [[nodiscard]] constexpr bool empty() const noexcept { return size_ == 0; }

    [[nodiscard]] constexpr T& operator[](std::size_t i)
    {
        check(i);
        return data_[i];
    }
    [[nodiscard]] constexpr const T& operator[](std::size_t i) const
    {
        check(i);
        return data_[i];
    }

    [[nodiscard]] constexpr T& front() { return (*this)[0]; }
    [[nodiscard]] constexpr const T& front() const { return (*this)[0]; }
    [[nodiscard]] constexpr T& back()
    {
        if (size_ == 0) {
            throw std::out_of_range("array_slice::back");
        }
        return (*this)[size_ - 1];
    }
    [[nodiscard]] constexpr const T& back() const
    {
        if (size_ == 0) {
            throw std::out_of_range("array_slice::back");
        }
        return (*this)[size_ - 1];
    }

    [[nodiscard]] constexpr T* data() noexcept { return data_; }
    [[nodiscard]] constexpr const T* data() const noexcept { return data_; }
    [[nodiscard]] constexpr std::span<T> as_span() const noexcept { return {data_, size_}; }

    [[nodiscard]] constexpr iterator begin() noexcept { return data_; }
    [[nodiscard]] constexpr iterator end() noexcept { return data_ + size_; }
    [[nodiscard]] constexpr const_iterator begin() const noexcept { return data_; }
    [[nodiscard]] constexpr const_iterator end() const noexcept { return data_ + size_; }
    [[nodiscard]] constexpr const_iterator cbegin() const noexcept { return data_; }
    [[nodiscard]] constexpr const_iterator cend() const noexcept { return data_ + size_; }

    [[nodiscard]] constexpr array_slice sub(std::size_t start, std::size_t count) const noexcept
    {
        if (start > size_) {
            start = size_;
        }
        if (count > size_ - start) {
            count = size_ - start;
        }
        return {data_ + start, count};
    }

private:
    constexpr void check(std::size_t i) const
    {
        if (i >= size_ || data_ == nullptr) {
            throw std::out_of_range("array_slice index");
        }
    }
};

}  // namespace mt
