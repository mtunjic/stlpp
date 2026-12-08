#pragma once

#include <algorithm>
#include <bit>
#include <cstddef>
#include <cstdint>
#include <functional>
#include <optional>
#include <type_traits>
#include <utility>
#include <vector>

namespace mt {

/// Open-addressing hash table (linear probing, power-of-two capacity).
/// `K` must be hashable and equality-comparable. Empty and tombstone slots do
/// not construct `K` or `V`.
///
/// `insert` fails if the key is already present. Use `insert_or_assign` to
/// overwrite. Rehash preserves contents on failure for copyable or nothrow-
/// movable keys/values. For noncopyable types with throwing moves, failed
/// rehash leaves an empty table.
///
/// Example:
///   mt::htable<int, std::string> t;
///   t.insert(3, "three");
///   auto* v = t.find(3);  // "three"
template <typename K, typename V, typename Hash = std::hash<K>>
class htable {
    enum class kind : std::uint8_t { empty, filled, tomb };

    struct slot {
        kind st = kind::empty;
        std::optional<K> key;
        std::optional<V> value;

        void emplace(K&& k, V&& v)
        {
            key.emplace(std::move(k));
            try {
                value.emplace(std::move(v));
            } catch (...) {
                key.reset();
                throw;
            }
            st = kind::filled;
        }

        void bury() noexcept
        {
            key.reset();
            value.reset();
            st = kind::tomb;
        }
    };

    [[no_unique_address]] Hash hash_{};
    std::vector<slot> buckets_{8};
    std::size_t size_ = 0;
    std::size_t used_ = 0;  // filled + tombstones

    [[nodiscard]] static constexpr std::size_t normalize_cap(std::size_t n) noexcept
    {
        return std::bit_ceil(std::max<std::size_t>(8, n));
    }

    [[nodiscard]] std::size_t probe_start(const K& key) const
    {
        return hash_(key) & (buckets_.size() - 1);
    }

    void rehash(std::size_t n)
    {
        const std::size_t cap = normalize_cap(n);
        const std::size_t mask = cap - 1;
        std::vector<slot> replacement(cap);
        std::vector<std::pair<std::size_t, std::size_t>> destinations;
        destinations.reserve(size_);
        for (std::size_t from = 0; from < buckets_.size(); ++from) {
            if (buckets_[from].st != kind::filled) {
                continue;
            }
            std::size_t to = hash_(*buckets_[from].key) & mask;
            while (replacement[to].st == kind::filled) {
                to = (to + 1) & mask;
            }
            replacement[to].st = kind::filled;
            destinations.emplace_back(from, to);
        }
        constexpr bool nothrow_move =
            std::is_nothrow_move_constructible_v<K> && std::is_nothrow_move_constructible_v<V>;
        constexpr bool copyable =
            std::is_copy_constructible_v<K> && std::is_copy_constructible_v<V>;
        try {
            for (auto [from, to] : destinations) {
                auto& src = buckets_[from];
                auto& dst = replacement[to];
                if constexpr (nothrow_move) {
                    dst.key.emplace(std::move(*src.key));
                    dst.value.emplace(std::move(*src.value));
                } else if constexpr (copyable) {
                    dst.key.emplace(*src.key);
                    dst.value.emplace(*src.value);
                } else {
                    dst.key.emplace(std::move(*src.key));
                    dst.value.emplace(std::move(*src.value));
                }
            }
        } catch (...) {
            if constexpr (!nothrow_move && !copyable) {
                // A throwing move may change a key's hash. Leave a valid empty
                // table rather than retaining keys in incorrect probe chains.
                buckets_.clear();
                size_ = 0;
                used_ = 0;
            }
            throw;
        }
        buckets_.swap(replacement);
        used_ = size_;
    }

    slot* locate(const K& key)
    {
        const std::size_t cap = buckets_.size();
        if (cap == 0 || size_ == 0) {
            return nullptr;
        }
        const std::size_t mask = cap - 1;
        std::size_t i = hash_(key) & mask;
        for (std::size_t n = 0; n < cap; ++n) {
            auto& s = buckets_[i];
            if (s.st == kind::empty) {
                return nullptr;
            }
            if (s.st == kind::filled && *s.key == key) {
                return &s;
            }
            i = (i + 1) & mask;
        }
        return nullptr;
    }

    const slot* locate(const K& key) const { return const_cast<htable*>(this)->locate(key); }

    template <typename Put>
    bool place(K key, V value, Put put)
    {
        if (buckets_.empty()) {
            rehash(8);
        }
        for (;;) {
            const std::size_t cap = buckets_.size();
            const std::size_t mask = cap - 1;
            const std::size_t max_load = cap - cap / 4;
            std::size_t i = hash_(key) & mask;
            std::size_t first_tomb = cap;
            std::size_t empty_i = cap;
            for (std::size_t n = 0; n < cap; ++n) {
                auto& s = buckets_[i];
                if (s.st == kind::filled && *s.key == key) {
                    return put(s, std::move(key), std::move(value));
                }
                if (s.st == kind::tomb && first_tomb == cap) {
                    first_tomb = i;
                }
                if (s.st == kind::empty) {
                    empty_i = i;
                    break;
                }
                i = (i + 1) & mask;
            }
            const bool reusing_tomb = (first_tomb != cap);
            const std::size_t dest = reusing_tomb ? first_tomb : empty_i;
            const std::size_t next_used = reusing_tomb ? used_ : used_ + 1;
            if (dest == cap || size_ + 1 > max_load || next_used > max_load) {
                const std::size_t next_cap = (size_ + 1 > cap / 2) ? cap * 2 : cap;
                rehash(next_cap);
                continue;
            }
            buckets_[dest].emplace(std::move(key), std::move(value));
            ++size_;
            if (!reusing_tomb) {
                ++used_;
            }
            return true;
        }
    }

public:
    htable() = default;
    htable(const htable&) = default;
    htable& operator=(const htable&) = default;

    htable(htable&& other) noexcept(std::is_nothrow_move_constructible_v<Hash>)
        : hash_(std::move(other.hash_)),
          buckets_(std::move(other.buckets_)),
          size_(std::exchange(other.size_, 0)),
          used_(std::exchange(other.used_, 0))
    {
        other.buckets_.clear();
    }

    htable& operator=(htable&& other) noexcept(std::is_nothrow_move_assignable_v<Hash>)
    {
        if (this != &other) {
            hash_ = std::move(other.hash_);
            buckets_ = std::move(other.buckets_);
            size_ = std::exchange(other.size_, 0);
            used_ = std::exchange(other.used_, 0);
            other.buckets_.clear();
        }
        return *this;
    }

    [[nodiscard]] std::size_t size() const noexcept { return size_; }
    [[nodiscard]] bool empty() const noexcept { return size_ == 0; }

    void clear() noexcept
    {
        for (auto& s : buckets_) {
            s.key.reset();
            s.value.reset();
            s.st = kind::empty;
        }
        size_ = 0;
        used_ = 0;
    }

    void reserve(std::size_t count)
    {
        if (count == 0) {
            return;
        }
        const std::size_t needed = normalize_cap(count + count / 3 + 1);
        if (needed > buckets_.size()) {
            rehash(needed);
        }
    }

    /// Insert only if `key` is absent. Returns true when a new slot was filled.
    bool insert(K key, V value)
    {
        return place(std::move(key), std::move(value), [](slot&, K&&, V&&) { return false; });
    }

    /// Insert or overwrite. Returns true when a new key was inserted.
    bool insert_or_assign(K key, V value)
    {
        return place(std::move(key), std::move(value), [](slot& s, K&&, V&& v) {
            s.value = std::move(v);
            return false;
        });
    }

    [[nodiscard]] V* find(const K& key)
    {
        slot* s = locate(key);
        return s ? &*s->value : nullptr;
    }

    [[nodiscard]] const V* find(const K& key) const
    {
        const slot* s = locate(key);
        return s ? &*s->value : nullptr;
    }

    [[nodiscard]] bool contains(const K& key) const { return locate(key) != nullptr; }

    bool erase(const K& key)
    {
        slot* s = locate(key);
        if (!s) {
            return false;
        }
        s->bury();
        --size_;
        return true;
    }
};

}  // namespace mt
