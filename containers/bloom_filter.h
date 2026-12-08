#pragma once

#include <algorithm>
#include <bit>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <span>
#include <string_view>
#include <utility>
#include <vector>

namespace mt {

/// Probabilistic membership filter backed by packed 64-bit words and
/// Kirsch-Mitzenmacher double hashing (`h_i(x) = (h1(x) + i * h2(x)) mod m`).
/// Guarantees zero false negatives; exposes analytical false-positive rate.
template <typename Key, typename Hash = std::hash<Key>>
class bloom_filter {
    std::vector<std::uint64_t> words_;
    std::size_t bit_count_ = 0;
    std::size_t hash_count_ = 1;
    std::size_t inserted_ = 0;
    Hash hasher_{};

    [[nodiscard]] static constexpr std::uint64_t splitmix64(std::uint64_t x) noexcept
    {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }

    [[nodiscard]] std::pair<std::uint64_t, std::uint64_t> hash_pair(const Key& key) const
    {
        const std::uint64_t base = static_cast<std::uint64_t>(hasher_(key));
        const std::uint64_t h1 = splitmix64(base);
        const std::uint64_t h2 = splitmix64(h1 ^ 0x517cc1b727220a95ULL) | 1ULL;
        return {h1, h2};
    }

    [[nodiscard]] bool test_bit(std::size_t idx) const noexcept
    {
        return ((words_[idx >> 6] >> (idx & 63u)) & 1ULL) != 0ULL;
    }

    void set_bit(std::size_t idx) noexcept
    {
        words_[idx >> 6] |= (1ULL << (idx & 63u));
    }

public:
    explicit bloom_filter(std::size_t bit_count = 1024,
                          std::size_t hash_count = 4,
                          Hash hasher = {})
        : words_((std::max<std::size_t>(bit_count, 64) + 63) / 64, 0ULL)
        , bit_count_(std::max<std::size_t>(bit_count, 64))
        , hash_count_(std::max<std::size_t>(hash_count, 1))
        , hasher_(std::move(hasher))
    {}

    /// Construct an optimally sized Bloom filter for `expected_items` and target false positive rate `p`.
    [[nodiscard]] static bloom_filter with_rate(std::size_t expected_items,
                                                double false_positive_target = 0.01,
                                                Hash hasher = {})
    {
        const double n = static_cast<double>(std::max<std::size_t>(expected_items, 1));
        const double p = std::clamp(false_positive_target, 1e-9, 0.5);
        constexpr double ln2 = 0.69314718055994530942;
        const std::size_t m =
            static_cast<std::size_t>(std::ceil(-(n * std::log(p)) / (ln2 * ln2)));
        const std::size_t k = std::max<std::size_t>(
            1, static_cast<std::size_t>(std::round((static_cast<double>(m) / n) * ln2)));
        return bloom_filter(m, k, std::move(hasher));
    }

    void insert(const Key& key)
    {
        const auto [h1, h2] = hash_pair(key);
        for (std::size_t i = 0; i < hash_count_; ++i) {
            const std::size_t bit = static_cast<std::size_t>((h1 + i * h2) % bit_count_);
            set_bit(bit);
        }
        ++inserted_;
    }

    [[nodiscard]] bool possibly_contains(const Key& key) const
    {
        const auto [h1, h2] = hash_pair(key);
        for (std::size_t i = 0; i < hash_count_; ++i) {
            const std::size_t bit = static_cast<std::size_t>((h1 + i * h2) % bit_count_);
            if (!test_bit(bit)) {
                return false;
            }
        }
        return true;
    }

    void clear() noexcept
    {
        std::ranges::fill(words_, 0ULL);
        inserted_ = 0;
    }

    [[nodiscard]] std::size_t bit_count() const noexcept { return bit_count_; }
    [[nodiscard]] std::size_t hash_count() const noexcept { return hash_count_; }
    [[nodiscard]] std::size_t inserted_count() const noexcept { return inserted_; }

    [[nodiscard]] std::size_t set_bits_count() const noexcept
    {
        std::size_t total = 0;
        for (std::uint64_t w : words_) {
            total += static_cast<std::size_t>(std::popcount(w));
        }
        return total;
    }

    /// Analytical false-positive probability `(1 - exp(-k * n / m))^k`.
    [[nodiscard]] double estimated_false_positive_rate() const noexcept
    {
        if (inserted_ == 0 || bit_count_ == 0) {
            return 0.0;
        }
        const double exponent =
            -static_cast<double>(hash_count_ * inserted_) / static_cast<double>(bit_count_);
        return std::pow(1.0 - std::exp(exponent), static_cast<double>(hash_count_));
    }

    [[nodiscard]] std::span<const std::uint64_t> words() const noexcept { return words_; }
};

} // namespace mt
