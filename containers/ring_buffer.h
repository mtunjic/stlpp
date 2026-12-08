#pragma once

#include <cstddef>
#include <optional>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

/// Fixed-capacity circular buffer. `try_push` fails when full (does not overwrite).
///
/// Example:
///   mt::ring_buffer<int> r(2);
///   r.try_push(1);
///   r.try_push(2);
///   r.try_pop();  // 1
template <typename T>
class ring_buffer {
    std::vector<T> buf_;
    std::size_t head_ = 0;
    std::size_t size_ = 0;

    [[nodiscard]] std::size_t index(std::size_t i) const
    {
        const std::size_t cap = buf_.size();
        if (cap == 0) {
            throw std::out_of_range("ring_buffer::index");
        }
        const std::size_t rem = cap - head_;
        return i < rem ? head_ + i : i - rem;
    }

public:
    explicit ring_buffer(std::size_t capacity) : buf_(capacity) {}
    ring_buffer(const ring_buffer&) = default;
    ring_buffer& operator=(const ring_buffer&) = default;

    ring_buffer(ring_buffer&& other) noexcept
        : buf_(std::move(other.buf_)),
          head_(std::exchange(other.head_, 0)),
          size_(std::exchange(other.size_, 0))
    {}

    ring_buffer& operator=(ring_buffer&& other) noexcept
    {
        if (this != &other) {
            buf_ = std::move(other.buf_);
            head_ = std::exchange(other.head_, 0);
            size_ = std::exchange(other.size_, 0);
        }
        return *this;
    }

    [[nodiscard]] std::size_t capacity() const noexcept { return buf_.size(); }
    [[nodiscard]] std::size_t size() const noexcept { return size_; }
    [[nodiscard]] bool empty() const noexcept { return size_ == 0; }
    [[nodiscard]] bool full() const noexcept { return size_ == buf_.size(); }

    void clear() noexcept
    {
        head_ = 0;
        size_ = 0;
    }

    bool try_push(T value)
    {
        if (full() || buf_.empty()) {
            return false;
        }
        buf_[index(size_)] = std::move(value);
        ++size_;
        return true;
    }

    [[nodiscard]] std::optional<T> try_pop()
    {
        if (empty()) {
            return std::nullopt;
        }
        T value = std::move(buf_[head_]);
        if (++head_ == buf_.size()) {
            head_ = 0;
        }
        --size_;
        return value;
    }

    [[nodiscard]] T& front()
    {
        if (empty()) {
            throw std::out_of_range("ring_buffer::front");
        }
        return buf_[head_];
    }
    [[nodiscard]] const T& front() const
    {
        if (empty()) {
            throw std::out_of_range("ring_buffer::front");
        }
        return buf_[head_];
    }

    [[nodiscard]] T& back()
    {
        if (empty()) {
            throw std::out_of_range("ring_buffer::back");
        }
        return buf_[index(size_ - 1)];
    }
    [[nodiscard]] const T& back() const
    {
        if (empty()) {
            throw std::out_of_range("ring_buffer::back");
        }
        return buf_[index(size_ - 1)];
    }

    [[nodiscard]] T& operator[](std::size_t i)
    {
        if (i >= size_) {
            throw std::out_of_range("ring_buffer::operator[]");
        }
        return buf_[index(i)];
    }
    [[nodiscard]] const T& operator[](std::size_t i) const
    {
        if (i >= size_) {
            throw std::out_of_range("ring_buffer::operator[]");
        }
        return buf_[index(i)];
    }
};

}  // namespace mt
