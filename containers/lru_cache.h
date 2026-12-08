#pragma once

#include <cstddef>
#include <functional>
#include <list>
#include <optional>
#include <stdexcept>
#include <unordered_map>
#include <utility>

namespace mt {

/// O(1) Least-Recently-Used Cache combining an intrusive recency `std::list`
/// with an O(1) `std::unordered_map` index.
template <typename Key,
          typename Value,
          typename Hash = std::hash<Key>,
          typename KeyEqual = std::equal_to<Key>>
class lru_cache {
public:
    using entry_type = std::pair<Key, Value>;
    using list_type = std::list<entry_type>;

private:
    std::size_t capacity_ = 0;
    list_type order_; // front = most recently used, back = least recently used
    std::unordered_map<Key, typename list_type::iterator, Hash, KeyEqual> index_;
    std::size_t hits_ = 0;
    std::size_t misses_ = 0;
    std::size_t evictions_ = 0;

public:
    explicit lru_cache(std::size_t capacity)
        : capacity_(capacity)
    {
        if (capacity_ == 0) {
            throw std::invalid_argument("lru_cache capacity must be positive");
        }
        index_.reserve(capacity_);
    }

    [[nodiscard]] std::size_t capacity() const noexcept { return capacity_; }
    [[nodiscard]] std::size_t size() const noexcept { return order_.size(); }
    [[nodiscard]] bool empty() const noexcept { return order_.empty(); }
    [[nodiscard]] std::size_t hits() const noexcept { return hits_; }
    [[nodiscard]] std::size_t misses() const noexcept { return misses_; }
    [[nodiscard]] std::size_t evictions() const noexcept { return evictions_; }

    [[nodiscard]] bool contains(const Key& key) const { return index_.contains(key); }

    /// Look up `key`, promoting it to most-recently-used on hit.
    [[nodiscard]] std::optional<Value> get(const Key& key)
    {
        auto it = index_.find(key);
        if (it == index_.end()) {
            ++misses_;
            return std::nullopt;
        }
        ++hits_;
        order_.splice(order_.begin(), order_, it->second);
        return it->second->second;
    }

    /// Peek at `key` without modifying recency order or hit/miss counters.
    [[nodiscard]] const Value* peek(const Key& key) const
    {
        auto it = index_.find(key);
        if (it == index_.end()) {
            return nullptr;
        }
        return &it->second->second;
    }

    /// Insert or update `key -> value`, returning the evicted `(key, value)` if capacity overflowed.
    std::optional<entry_type> put(Key key, Value value)
    {
        auto it = index_.find(key);
        if (it != index_.end()) {
            it->second->second = std::move(value);
            order_.splice(order_.begin(), order_, it->second);
            return std::nullopt;
        }
        std::optional<entry_type> evicted;
        if (order_.size() == capacity_) {
            auto victim = std::prev(order_.end());
            evicted = std::move(*victim);
            index_.erase(evicted->first);
            order_.erase(victim);
            ++evictions_;
        }
        order_.emplace_front(std::move(key), std::move(value));
        index_.emplace(order_.front().first, order_.begin());
        return evicted;
    }

    bool erase(const Key& key)
    {
        auto it = index_.find(key);
        if (it == index_.end()) {
            return false;
        }
        order_.erase(it->second);
        index_.erase(it);
        return true;
    }

    void clear() noexcept
    {
        index_.clear();
        order_.clear();
        hits_ = 0;
        misses_ = 0;
        evictions_ = 0;
    }

    [[nodiscard]] auto begin() const noexcept { return order_.begin(); }
    [[nodiscard]] auto end() const noexcept { return order_.end(); }
};

} // namespace mt
