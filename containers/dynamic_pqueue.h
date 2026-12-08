#pragma once

#include <cstddef>
#include <functional>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

/// Binary heap with handles so values can be updated after insertion
/// (Dijkstra-style decrease-key). `std::less` is a max-heap; use `std::greater`
/// for a min-heap.
///
/// Example:
///   mt::dynamic_pqueue<int, std::greater<int>> q;  // min-heap
///   auto h = q.push(5);
///   q.update(h, 1);
///   q.top();  // 1
template <typename T, typename Compare = std::less<T>>
class dynamic_pqueue {
    struct node {
        T value{};
        std::size_t handle = 0;
    };

    std::vector<node> heap_;
    std::vector<std::size_t> where_;  // handle -> heap index, or npos
    std::vector<std::size_t> free_;
    [[no_unique_address]] Compare less_{};

    static constexpr std::size_t npos = static_cast<std::size_t>(-1);

    void swap_nodes(std::size_t i, std::size_t j)
    {
        std::swap(heap_[i], heap_[j]);
        where_[heap_[i].handle] = i;
        where_[heap_[j].handle] = j;
    }

    bool sift_up(std::size_t i)
    {
        if (i == 0) {
            return false;
        }
        std::size_t p = (i - 1) / 2;
        if (!std::invoke(less_, heap_[p].value, heap_[i].value)) {
            return false;
        }
        node moving = std::move(heap_[i]);
        do {
            heap_[i] = std::move(heap_[p]);
            where_[heap_[i].handle] = i;
            i = p;
            if (i == 0) {
                break;
            }
            p = (i - 1) / 2;
        } while (std::invoke(less_, heap_[p].value, moving.value));
        heap_[i] = std::move(moving);
        where_[heap_[i].handle] = i;
        return true;
    }

    void sift_down(std::size_t i)
    {
        const std::size_t n = heap_.size();
        const std::size_t l0 = 2 * i + 1;
        if (l0 >= n) {
            return;
        }
        std::size_t best = l0;
        if (l0 + 1 < n && std::invoke(less_, heap_[l0].value, heap_[l0 + 1].value)) {
            best = l0 + 1;
        }
        if (!std::invoke(less_, heap_[i].value, heap_[best].value)) {
            return;
        }
        node moving = std::move(heap_[i]);
        for (;;) {
            heap_[i] = std::move(heap_[best]);
            where_[heap_[i].handle] = i;
            i = best;
            const std::size_t l = 2 * i + 1;
            if (l >= n) {
                break;
            }
            best = l;
            if (l + 1 < n && std::invoke(less_, heap_[l].value, heap_[l + 1].value)) {
                best = l + 1;
            }
            if (!std::invoke(less_, moving.value, heap_[best].value)) {
                break;
            }
        }
        heap_[i] = std::move(moving);
        where_[heap_[i].handle] = i;
    }

public:
    using handle = std::size_t;

    dynamic_pqueue() = default;
    explicit dynamic_pqueue(Compare comp) : less_(std::move(comp)) {}

    [[nodiscard]] bool empty() const noexcept { return heap_.empty(); }
    [[nodiscard]] std::size_t size() const noexcept { return heap_.size(); }

    void reserve(std::size_t n)
    {
        heap_.reserve(n);
        where_.reserve(n);
    }

    handle push(T value)
    {
        handle h;
        if (!free_.empty()) {
            h = free_.back();
            heap_.push_back(node{std::move(value), h});
            free_.pop_back();
            where_[h] = heap_.size() - 1;
        } else {
            h = where_.size();
            where_.push_back(heap_.size());
            try {
                heap_.push_back(node{std::move(value), h});
            } catch (...) {
                where_.pop_back();
                throw;
            }
        }
        (void)sift_up(heap_.size() - 1);
        return h;
    }

    [[nodiscard]] const T& top() const
    {
        if (heap_.empty()) {
            throw std::out_of_range("dynamic_pqueue::top");
        }
        return heap_.front().value;
    }
    [[nodiscard]] handle top_handle() const
    {
        if (heap_.empty()) {
            throw std::out_of_range("dynamic_pqueue::top_handle");
        }
        return heap_.front().handle;
    }

    void pop()
    {
        if (heap_.empty()) {
            return;
        }
        const handle h = heap_.front().handle;
        if (free_.size() == free_.capacity()) {
            free_.reserve(free_.empty() ? 1 : free_.size() * 2);
        }
        swap_nodes(0, heap_.size() - 1);
        heap_.pop_back();
        where_[h] = npos;
        free_.push_back(h);
        if (!heap_.empty()) {
            sift_down(0);
        }
    }

    [[nodiscard]] bool contains(handle h) const noexcept
    {
        return h < where_.size() && where_[h] != npos;
    }

    void update(handle h, T value)
    {
        if (!contains(h)) {
            return;
        }
        const std::size_t i = where_[h];
        heap_[i].value = std::move(value);
        if (!sift_up(i)) {
            sift_down(i);
        }
    }
};

}  // namespace mt
