#pragma once

#include "integer.h"

#include <bit>
#include <limits>
#include <tuple>
#include <type_traits>
#include <utility>

namespace mt {

template <Integer N>
[[nodiscard]] constexpr auto unsigned_abs(N x) noexcept
{
    if constexpr (std::unsigned_integral<N>) {
        return x;
    } else {
        using U = std::make_unsigned_t<N>;
        const U u = static_cast<U>(x);
        return x < N{0} ? static_cast<U>(0) - u : u;
    }
}

/// Binary GCD (Stein). Uses hardware trailing-zero count (`std::countr_zero`),
/// shifts, and subtraction in unsigned arithmetic so `INT_MIN` is not negated.
///
/// Example:
///   mt::stein_gcd(48, 18);  // 6
///   mt::stein_gcd(0, 7);    // 7
template <Integer N>
[[nodiscard]] constexpr N stein_gcd(N a, N b) noexcept
{
    using U = std::conditional_t<std::unsigned_integral<N>, N, std::make_unsigned_t<N>>;
    U ua = unsigned_abs(a);
    U ub = unsigned_abs(b);
    if (ua == U{0}) {
        return static_cast<N>(ub);
    }
    if (ub == U{0}) {
        return static_cast<N>(ua);
    }

    const unsigned shift = static_cast<unsigned>(std::countr_zero(static_cast<U>(ua | ub)));
    ua = static_cast<U>(ua >> std::countr_zero(ua));
    do {
        ub = static_cast<U>(ub >> std::countr_zero(ub));
        if (ua > ub) {
            std::swap(ua, ub);
        }
        ub = static_cast<U>(ub - ua);
    } while (ub != U{0});
    const U g = static_cast<U>(ua << shift);
    return static_cast<N>(g);
}

/// Extended Euclidean algorithm: returns `{g, x, y}` with `a*x + b*y == g` and
/// `g >= 0` whenever representable in `N`. Iterative (O(1) stack) and uses a
/// wider signed type when available to avoid `INT_MIN / -1` UB.
///
/// Example:
///   auto [g, x, y] = mt::extended_gcd(30, 12);
///   // g == 6, 30*x + 12*y == 6
template <Integer N>
[[nodiscard]] constexpr std::tuple<N, N, N> extended_gcd(N a, N b) noexcept
{
    if constexpr (std::signed_integral<N>) {
        // |b| == 1: a % b is 0, but a / -1 is UB for the most-negative value.
        if (b == N{1}) {
            return {N{1}, N{0}, N{1}};
        }
        if (b == N{-1}) {
            return {N{1}, N{0}, N{-1}};
        }
    }

    using W = std::conditional_t<(sizeof(N) < sizeof(long long)),
                                 std::conditional_t<std::signed_integral<N>, long long,
                                                    unsigned long long>,
                                 N>;

    W r0 = static_cast<W>(a);
    W r1 = static_cast<W>(b);
    W s0 = W{1};
    W s1 = W{0};
    W t0 = W{0};
    W t1 = W{1};

    while (r1 != W{0}) {
        const W q = r0 / r1;
        const W r2 = r0 - q * r1;
        const W s2 = s0 - q * s1;
        const W t2 = t0 - q * t1;
        r0 = r1;
        r1 = r2;
        s0 = s1;
        s1 = s2;
        t0 = t1;
        t1 = t2;
    }

    if constexpr (std::signed_integral<N>) {
        if (r0 < W{0} && r0 != static_cast<W>(std::numeric_limits<N>::min())) {
            r0 = -r0;
            s0 = -s0;
            t0 = -t0;
        }
    }

    return {static_cast<N>(r0), static_cast<N>(s0), static_cast<N>(t0)};
}

}  // namespace mt
