#pragma once

#include "concepts.h"

#include <algorithm>
#include <iterator>
#include <ranges>
#include <utility>

namespace mt {

/// Random-access adaptor that walks an underlying iterator in strides of `step`.
/// Precondition: `step > 0`. Stores a logical index so comparisons never form a
/// pointer past one-past-the-end; `base()` clamps to the underlying `last`.
///
/// Example:
///   std::vector<int> v{0, 1, 2, 3, 4, 5};
///   auto s = mt::step(v, 2);
///   // yields 0, 2, 4
template <std::random_access_iterator I>
class step_iterator {
public:
    using iterator_concept = std::random_access_iterator_tag;
    using iterator_category = std::random_access_iterator_tag;
    using value_type = std::iter_value_t<I>;
    using difference_type = std::iter_difference_t<I>;
    using reference = std::iter_reference_t<I>;
    using pointer = I;

    constexpr step_iterator() = default;
    constexpr step_iterator(I origin, I limit, difference_type index, difference_type step)
        : origin_(origin),
          limit_(limit),
          index_(index),
          step_(step)
    {}

    [[nodiscard]] constexpr reference operator*() const { return *(origin_ + index_ * step_); }
    [[nodiscard]] constexpr pointer operator->() const { return base(); }

    constexpr step_iterator& operator++()
    {
        ++index_;
        return *this;
    }

    constexpr step_iterator operator++(int)
    {
        step_iterator tmp = *this;
        ++*this;
        return tmp;
    }

    constexpr step_iterator& operator--()
    {
        --index_;
        return *this;
    }

    constexpr step_iterator operator--(int)
    {
        step_iterator tmp = *this;
        --*this;
        return tmp;
    }

    constexpr step_iterator& operator+=(difference_type n)
    {
        index_ += n;
        return *this;
    }

    constexpr step_iterator& operator-=(difference_type n) { return *this += -n; }

    [[nodiscard]] constexpr reference operator[](difference_type n) const { return *(*this + n); }

    friend constexpr step_iterator operator+(step_iterator i, difference_type n) { return i += n; }
    friend constexpr step_iterator operator+(difference_type n, step_iterator i) { return i += n; }
    friend constexpr step_iterator operator-(step_iterator i, difference_type n) { return i += -n; }

    friend constexpr difference_type operator-(step_iterator a, step_iterator b)
    {
        return a.index_ - b.index_;
    }

    friend constexpr bool operator==(step_iterator a, step_iterator b)
    {
        return a.origin_ == b.origin_ && a.index_ == b.index_;
    }

    friend constexpr bool operator<(step_iterator a, step_iterator b)
    {
        return a.origin_ == b.origin_ ? a.index_ < b.index_ : a.origin_ < b.origin_;
    }
    friend constexpr bool operator>(step_iterator a, step_iterator b) { return b < a; }
    friend constexpr bool operator<=(step_iterator a, step_iterator b) { return !(b < a); }
    friend constexpr bool operator>=(step_iterator a, step_iterator b) { return !(a < b); }

    [[nodiscard]] constexpr I base() const
    {
        const difference_type span = limit_ - origin_;
        if (span <= 0 || step_ <= 0) {
            return origin_;
        }
        const difference_type count = span / step_ + (span % step_ != 0);
        if (index_ >= count) {
            return limit_;
        }
        if (index_ <= 0) {
            return origin_;
        }
        return origin_ + index_ * step_;
    }
    [[nodiscard]] constexpr difference_type step() const noexcept { return step_; }

private:
    I origin_{};
    I limit_{};
    difference_type index_{0};
    difference_type step_{1};
};

template <std::random_access_iterator I>
class step_range {
    I first_{};
    I last_{};
    std::iter_difference_t<I> step_{1};

public:
    using difference_type = std::iter_difference_t<I>;

    constexpr step_range() = default;
    constexpr step_range(I first, I last, difference_type step)
        : first_(first),
          last_(last),
          step_(step)
    {}

    [[nodiscard]] constexpr step_iterator<I> begin() const { return {first_, last_, 0, step_}; }

    [[nodiscard]] constexpr step_iterator<I> end() const
    {
        return {first_, last_, size(), step_};
    }

    [[nodiscard]] constexpr difference_type size() const
    {
        const difference_type n = last_ - first_;
        if (n <= 0 || step_ <= 0) {
            return 0;
        }
        return n / step_ + (n % step_ != 0);
    }

    [[nodiscard]] constexpr bool empty() const { return size() == 0; }
};

template <std::random_access_iterator I>
[[nodiscard]] constexpr step_range<I> step(I first, I last, std::iter_difference_t<I> stride)
{
    return {first, last, stride};
}

template <std::ranges::random_access_range R>
[[nodiscard]] constexpr auto step(R& range, std::ranges::range_difference_t<R> stride)
{
    return step(std::ranges::begin(range), std::ranges::end(range), stride);
}

}  // namespace mt
