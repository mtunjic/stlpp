#pragma once

#include "concepts.h"

#include <algorithm>
#include <array>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <iterator>
#include <ranges>
#include <type_traits>
#include <vector>

namespace mt {

namespace detail {

template <Radix_key T>
[[nodiscard]] constexpr auto radix_encode(T value) noexcept
{
    using V = std::remove_cvref_t<T>;
    if constexpr (std::unsigned_integral<V>) {
        return value;
    } else if constexpr (std::signed_integral<V>) {
        using U = std::make_unsigned_t<V>;
        constexpr U sign_mask = U{1} << (sizeof(U) * 8 - 1);
        return static_cast<U>(value) ^ sign_mask;
    } else if constexpr (sizeof(V) == 4) {
        const auto bits = std::bit_cast<std::uint32_t>(value);
        const std::uint32_t mask = (bits & 0x80000000u) ? 0xFFFFFFFFu : 0x80000000u;
        return bits ^ mask;
    } else {
        const auto bits = std::bit_cast<std::uint64_t>(value);
        const std::uint64_t mask =
            (bits & 0x8000000000000000ULL) ? 0xFFFFFFFFFFFFFFFFULL : 0x8000000000000000ULL;
        return bits ^ mask;
    }
}

}  // namespace detail

/// Stable O(n) 8-bit LSD radix sort for signed/unsigned integers and IEEE-754 floats,
/// with optional key projection (`proj`).
///
/// Example:
///   std::vector<int> v{42, -7, 0, 19, -100, 3};
///   mt::radix_sort(v);  // {-100, -7, 0, 3, 19, 42}
template <std::random_access_iterator I, std::sentinel_for<I> S, typename Proj = std::identity>
    requires Radix_key<std::invoke_result_t<Proj&, std::iter_reference_t<I>>>
constexpr void radix_sort(I first, S last, Proj proj = {})
{
    const auto n = static_cast<std::size_t>(std::ranges::distance(first, last));
    if (n <= 1) {
        return;
    }

    using Value = std::iter_value_t<I>;
    using Key = std::remove_cvref_t<std::invoke_result_t<Proj&, std::iter_reference_t<I>>>;
    constexpr std::size_t passes = sizeof(Key);

    std::vector<Value> buffer(n);
    bool in_buffer = false;

    for (std::size_t pass = 0; pass < passes; ++pass) {
        const unsigned shift = static_cast<unsigned>(pass * 8);
        std::array<std::size_t, 256> counts{};

        if (!in_buffer) {
            for (std::size_t i = 0; i < n; ++i) {
                const auto encoded = detail::radix_encode(std::invoke(proj, first[i]));
                ++counts[static_cast<std::size_t>((encoded >> shift) & 0xFFu)];
            }
        } else {
            for (std::size_t i = 0; i < n; ++i) {
                const auto encoded = detail::radix_encode(std::invoke(proj, buffer[i]));
                ++counts[static_cast<std::size_t>((encoded >> shift) & 0xFFu)];
            }
        }

        // Skip degenerate pass when all keys share the same byte
        bool single_bucket = false;
        for (std::size_t c : counts) {
            if (c == n) {
                single_bucket = true;
                break;
            }
        }
        if (single_bucket) {
            continue;
        }

        std::array<std::size_t, 256> offsets{};
        std::size_t sum = 0;
        for (std::size_t b = 0; b < 256; ++b) {
            offsets[b] = sum;
            sum += counts[b];
        }

        if (!in_buffer) {
            for (std::size_t i = 0; i < n; ++i) {
                const auto encoded = detail::radix_encode(std::invoke(proj, first[i]));
                const std::size_t bucket = static_cast<std::size_t>((encoded >> shift) & 0xFFu);
                buffer[offsets[bucket]++] = std::move(first[i]);
            }
        } else {
            for (std::size_t i = 0; i < n; ++i) {
                const auto encoded = detail::radix_encode(std::invoke(proj, buffer[i]));
                const std::size_t bucket = static_cast<std::size_t>((encoded >> shift) & 0xFFu);
                first[offsets[bucket]++] = std::move(buffer[i]);
            }
        }
        in_buffer = !in_buffer;
    }

    if (in_buffer) {
        for (std::size_t i = 0; i < n; ++i) {
            first[i] = std::move(buffer[i]);
        }
    }
}

template <std::ranges::random_access_range R, typename Proj = std::identity>
    requires Radix_key<std::invoke_result_t<Proj&, std::ranges::range_reference_t<R>>>
constexpr void radix_sort(R&& range, Proj proj = {})
{
    radix_sort(std::ranges::begin(range), std::ranges::end(range), std::move(proj));
}

}  // namespace mt
