#pragma once

#include "concepts.h"

#include <compare>
#include <iterator>
#include <utility>

namespace mt {

/// Random-access iterator whose value is an integer (counting / iota iterator).
///
/// Example:
///   std::vector<int> v;
///   std::copy(mt::numeric_iterator<int>{0}, mt::numeric_iterator<int>{4},
///             std::back_inserter(v));
///   // v == {0, 1, 2, 3}
template <Integer T>
class numeric_iterator {
public:
    using iterator_concept = std::random_access_iterator_tag;
    using iterator_category = std::random_access_iterator_tag;
    using value_type = T;
    using difference_type = std::ptrdiff_t;
    using reference = T;
    using pointer = void;

    constexpr numeric_iterator() noexcept = default;
    explicit constexpr numeric_iterator(T value) noexcept : value_(value) {}

    [[nodiscard]] constexpr T operator*() const noexcept { return value_; }

    constexpr numeric_iterator& operator++() noexcept
    {
        ++value_;
        return *this;
    }

    constexpr numeric_iterator operator++(int) noexcept
    {
        numeric_iterator tmp = *this;
        ++*this;
        return tmp;
    }

    constexpr numeric_iterator& operator--() noexcept
    {
        --value_;
        return *this;
    }

    constexpr numeric_iterator operator--(int) noexcept
    {
        numeric_iterator tmp = *this;
        --*this;
        return tmp;
    }

    constexpr numeric_iterator& operator+=(difference_type n) noexcept
    {
        value_ += static_cast<T>(n);
        return *this;
    }

    constexpr numeric_iterator& operator-=(difference_type n) noexcept
    {
        value_ -= static_cast<T>(n);
        return *this;
    }

    [[nodiscard]] constexpr T operator[](difference_type n) const noexcept { return *(*this + n); }

    friend constexpr numeric_iterator operator+(numeric_iterator i, difference_type n) noexcept
    {
        return i += n;
    }

    friend constexpr numeric_iterator operator+(difference_type n, numeric_iterator i) noexcept
    {
        return i += n;
    }

    friend constexpr numeric_iterator operator-(numeric_iterator i, difference_type n) noexcept
    {
        return i -= n;
    }

    friend constexpr difference_type operator-(numeric_iterator a, numeric_iterator b) noexcept
    {
        using U = std::make_unsigned_t<T>;
        if (a.value_ >= b.value_) {
            return static_cast<difference_type>(
                static_cast<U>(static_cast<U>(a.value_) - static_cast<U>(b.value_)));
        }
        const U magnitude = static_cast<U>(b.value_) - static_cast<U>(a.value_);
        return -static_cast<difference_type>(magnitude - 1) - 1;
    }

    friend constexpr bool operator==(numeric_iterator, numeric_iterator) noexcept = default;
    friend constexpr std::strong_ordering operator<=>(numeric_iterator,
                                                      numeric_iterator) noexcept = default;

private:
    T value_{};
};

/// Half-open integer range `[first, last)` as a pair of numeric iterators.
/// Inverted bounds (`last < first`) produce an empty range `[first, first)`.
///
/// Example:
///   for (int x : mt::numeric_range(10, 13)) { ... }  // 10, 11, 12
template <Integer T>
class numeric_range {
    T first_{};
    T last_{};

public:
    using difference_type = std::ptrdiff_t;

    constexpr numeric_range() noexcept = default;
    constexpr numeric_range(T first, T last) noexcept
        : first_(first),
          last_(last < first ? first : last)
    {}

    [[nodiscard]] constexpr numeric_iterator<T> begin() const noexcept
    {
        return numeric_iterator<T>{first_};
    }
    [[nodiscard]] constexpr numeric_iterator<T> end() const noexcept
    {
        return numeric_iterator<T>{last_};
    }
    [[nodiscard]] constexpr difference_type size() const noexcept { return end() - begin(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return first_ == last_; }
};

}  // namespace mt
