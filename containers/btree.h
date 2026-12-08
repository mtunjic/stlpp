#pragma once

#include <concepts>
#include <cstddef>
#include <deque>
#include <unordered_map>
#include <utility>

namespace mt {

template <typename T>
struct btree_node {
    T value{};
    btree_node* left = nullptr;
    btree_node* right = nullptr;
    btree_node* parent = nullptr;
};

/// Bifurcate coordinate: pointer to a binary-tree node, or empty (`nullptr`).
template <typename T>
class btree_coord {
    btree_node<T>* p_ = nullptr;

public:
    constexpr btree_coord() = default;
    constexpr explicit btree_coord(btree_node<T>* p) noexcept : p_(p) {}

    [[nodiscard]] constexpr btree_node<T>* ptr() const noexcept { return p_; }

    friend constexpr bool operator==(btree_coord a, btree_coord b) noexcept
    {
        return a.p_ == b.p_;
    }
};

template <typename T>
[[nodiscard]] constexpr bool empty(btree_coord<T> c) noexcept
{
    return c.ptr() == nullptr;
}

template <typename T>
[[nodiscard]] constexpr btree_coord<T> left_successor(btree_coord<T> c) noexcept
{
    return btree_coord<T>{c.ptr()->left};
}

template <typename T>
[[nodiscard]] constexpr btree_coord<T> right_successor(btree_coord<T> c) noexcept
{
    return btree_coord<T>{c.ptr()->right};
}

template <typename T>
[[nodiscard]] constexpr bool has_left_successor(btree_coord<T> c) noexcept
{
    return !empty(left_successor(c));
}

template <typename T>
[[nodiscard]] constexpr bool has_right_successor(btree_coord<T> c) noexcept
{
    return !empty(right_successor(c));
}

template <typename T>
[[nodiscard]] constexpr const T& source(btree_coord<T> c) noexcept
{
    return c.ptr()->value;
}

template <typename T>
[[nodiscard]] constexpr T& sink(btree_coord<T> c) noexcept
{
    return c.ptr()->value;
}

template <typename T>
constexpr void set_left_successor(btree_coord<T> c, btree_coord<T> child) noexcept
{
    c.ptr()->left = child.ptr();
    if (child.ptr() != nullptr) {
        child.ptr()->parent = c.ptr();
    }
}

template <typename T>
constexpr void set_right_successor(btree_coord<T> c, btree_coord<T> child) noexcept
{
    c.ptr()->right = child.ptr();
    if (child.ptr() != nullptr) {
        child.ptr()->parent = c.ptr();
    }
}

template <typename T>
[[nodiscard]] constexpr bool has_predecessor(btree_coord<T> c) noexcept
{
    return c.ptr() != nullptr && c.ptr()->parent != nullptr;
}

template <typename T>
[[nodiscard]] constexpr btree_coord<T> predecessor(btree_coord<T> c) noexcept
{
    return btree_coord<T>{c.ptr()->parent};
}

template <typename T>
[[nodiscard]] constexpr bool is_left_successor(btree_coord<T> j) noexcept
{
    if (!has_predecessor(j)) {
        return false;
    }
    const auto i = predecessor(j);
    return has_left_successor(i) && left_successor(i) == j;
}

template <typename T>
[[nodiscard]] constexpr bool is_right_successor(btree_coord<T> j) noexcept
{
    if (!has_predecessor(j)) {
        return false;
    }
    const auto i = predecessor(j);
    return has_right_successor(i) && right_successor(i) == j;
}

/// Owning binary tree with stable node addresses (deque). Coordinates remain
/// valid until the tree is destroyed or a node is discarded with the tree.
template <typename T>
class btree {
    std::deque<btree_node<T>> nodes_;
    btree_node<T>* root_ = nullptr;

public:
    using coord = btree_coord<T>;

    btree() = default;

    btree(const btree& other)
        requires std::copy_constructible<T>
        : nodes_(other.nodes_)
    {
        std::unordered_map<const btree_node<T>*, btree_node<T>*> copies;
        copies.reserve(nodes_.size());
        for (std::size_t i = 0; i < nodes_.size(); ++i) {
            copies.emplace(&other.nodes_[i], &nodes_[i]);
        }
        auto rebind = [&](btree_node<T>* p) { return p ? copies.at(p) : nullptr; };
        for (auto& n : nodes_) {
            n.left = rebind(n.left);
            n.right = rebind(n.right);
            n.parent = rebind(n.parent);
        }
        root_ = rebind(other.root_);
    }

    btree(btree&& other) noexcept
        : nodes_(std::move(other.nodes_)),
          root_(std::exchange(other.root_, nullptr))
    {}

    btree& operator=(btree other) noexcept
    {
        swap(other);
        return *this;
    }

    void swap(btree& other) noexcept
    {
        nodes_.swap(other.nodes_);
        std::swap(root_, other.root_);
    }

    [[nodiscard]] coord root() const noexcept { return coord{root_}; }

    coord set_root(T value)
    {
        nodes_.push_back(btree_node<T>{std::move(value)});
        root_ = &nodes_.back();
        return coord{root_};
    }

    coord add_left(coord parent, T value)
    {
        nodes_.push_back(btree_node<T>{std::move(value)});
        auto* n = &nodes_.back();
        set_left_successor(parent, coord{n});
        return coord{n};
    }

    coord add_right(coord parent, T value)
    {
        nodes_.push_back(btree_node<T>{std::move(value)});
        auto* n = &nodes_.back();
        set_right_successor(parent, coord{n});
        return coord{n};
    }

    [[nodiscard]] std::size_t size() const noexcept { return nodes_.size(); }
    [[nodiscard]] bool empty() const noexcept { return nodes_.empty(); }
};

}  // namespace mt
