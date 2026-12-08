#pragma once

#include "concepts.h"

#include <iterator>
#include <memory>
#include <type_traits>
#include <utility>

namespace mt {

/// Iterator generated from a Stepanov *basis* (state + increment/deref).
/// Bidirectional and random-access operations exist only when the basis
/// provides them.
///
/// Example:
///   struct counting_basis { ... increment(); deref(); };
///   mt::iterator<counting_basis> i{0};
template <IteratorBasis B>
class iterator {
public:
    using basis_type = B;
    using state_type = typename B::state_type;
    using value_type = typename B::value_type;
    using difference_type = typename B::difference_type;
    using reference = typename B::reference;
    using iterator_category = typename B::iterator_category;
    using iterator_concept = typename B::iterator_category;
    using pointer =
        std::conditional_t<std::is_lvalue_reference_v<reference>,
                           std::add_pointer_t<std::remove_reference_t<reference>>, void>;

    B basis{};

    constexpr iterator() = default;
    explicit constexpr iterator(state_type x) : basis{std::move(x)} {}
    explicit constexpr iterator(B b) : basis{std::move(b)} {}

    [[nodiscard]] constexpr state_type state() const { return basis.state(); }

    [[nodiscard]] constexpr reference operator*() const { return basis.deref(); }

    constexpr pointer operator->() const
        requires std::is_lvalue_reference_v<reference>
    {
        return std::addressof(basis.deref());
    }

    constexpr iterator& operator++()
    {
        basis.increment();
        return *this;
    }

    constexpr iterator operator++(int)
    {
        iterator tmp = *this;
        ++*this;
        return tmp;
    }

    friend constexpr bool operator==(const iterator& x, const iterator& y)
    {
        return x.state() == y.state();
    }

    constexpr iterator& operator--()
        requires BidirectionalIteratorBasis<B>
    {
        basis.decrement();
        return *this;
    }

    constexpr iterator operator--(int)
        requires BidirectionalIteratorBasis<B>
    {
        iterator tmp = *this;
        --*this;
        return tmp;
    }

    constexpr iterator& operator+=(difference_type n)
        requires RandomAccessIteratorBasis<B>
    {
        basis.offset(n);
        return *this;
    }

    constexpr iterator& operator-=(difference_type n)
        requires RandomAccessIteratorBasis<B>
    {
        return *this += -n;
    }

    [[nodiscard]] constexpr reference operator[](difference_type n) const
        requires RandomAccessIteratorBasis<B>
    {
        return *(*this + n);
    }

    friend constexpr difference_type operator-(const iterator& x, const iterator& y)
        requires RandomAccessIteratorBasis<B>
    {
        return x.basis.difference(y.basis);
    }

    friend constexpr iterator operator+(iterator x, difference_type n)
        requires RandomAccessIteratorBasis<B>
    {
        return x += n;
    }

    friend constexpr iterator operator+(difference_type n, iterator x)
        requires RandomAccessIteratorBasis<B>
    {
        return x += n;
    }

    friend constexpr iterator operator-(iterator x, difference_type n)
        requires RandomAccessIteratorBasis<B>
    {
        return x += -n;
    }

    friend constexpr bool operator<(const iterator& x, const iterator& y)
        requires RandomAccessIteratorBasis<B>
    {
        return (x - y) < 0;
    }

    friend constexpr bool operator>(const iterator& x, const iterator& y)
        requires RandomAccessIteratorBasis<B>
    {
        return y < x;
    }

    friend constexpr bool operator<=(const iterator& x, const iterator& y)
        requires RandomAccessIteratorBasis<B>
    {
        return !(y < x);
    }

    friend constexpr bool operator>=(const iterator& x, const iterator& y)
        requires RandomAccessIteratorBasis<B>
    {
        return !(x < y);
    }
};

}  // namespace mt
