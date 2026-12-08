#pragma once

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <memory>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

namespace mt {

/// Persistent AVL-balanced binary concatenation tree of strings.
/// Concat/append is O(log N); indexing is O(log N) worst-case.
/// Copies share immutable structure (`shared_ptr<const node>`).
///
/// Example:
///   mt::rope a{"hello "};
///   mt::rope b{"world"};
///   auto c = concat(a, b);
///   c.at(6);           // 'w'
///   c.to_string();     // "hello world"
class rope {
    struct node {
        std::size_t len = 0;
        std::uint8_t height = 1;
        std::string leaf;
        std::shared_ptr<const node> left;
        std::shared_ptr<const node> right;

        [[nodiscard]] bool is_leaf() const noexcept { return !left && !right; }
    };

    using node_ptr = std::shared_ptr<const node>;

    node_ptr root_;

    [[nodiscard]] static int height_of(const node_ptr& n) noexcept
    {
        return n ? static_cast<int>(n->height) : 0;
    }

    static node_ptr make_leaf(std::string s)
    {
        if (s.empty()) {
            return nullptr;
        }
        auto n = std::make_shared<node>();
        n->len = s.size();
        n->height = 1;
        n->leaf = std::move(s);
        return n;
    }

    static node_ptr make_node(node_ptr l, node_ptr r)
    {
        auto n = std::make_shared<node>();
        n->len = l->len + r->len;
        n->height = static_cast<std::uint8_t>(1 + std::max(height_of(l), height_of(r)));
        n->left = std::move(l);
        n->right = std::move(r);
        return n;
    }

    // Purely functional AVL rebalance for subtrees differing in height by at most 2.
    static node_ptr balance(node_ptr l, node_ptr r)
    {
        const int diff = height_of(l) - height_of(r);
        if (diff > 1) {
            if (height_of(l->left) >= height_of(l->right)) {
                return make_node(l->left, make_node(l->right, std::move(r)));
            }
            const auto& lr = l->right;
            return make_node(make_node(l->left, lr->left), make_node(lr->right, std::move(r)));
        }
        if (diff < -1) {
            if (height_of(r->right) >= height_of(r->left)) {
                return make_node(make_node(std::move(l), r->left), r->right);
            }
            const auto& rl = r->left;
            return make_node(make_node(std::move(l), rl->left), make_node(rl->right, r->right));
        }
        return make_node(std::move(l), std::move(r));
    }

    // Persistent AVL join: maintains |height(left) - height(right)| <= 1 for any input heights.
    static node_ptr make_concat(node_ptr l, node_ptr r)
    {
        if (!l) {
            return r;
        }
        if (!r) {
            return l;
        }
        const int hl = height_of(l);
        const int hr = height_of(r);
        if (hl > hr + 1) {
            return balance(l->left, make_concat(l->right, std::move(r)));
        }
        if (hr > hl + 1) {
            return balance(make_concat(std::move(l), r->left), r->right);
        }
        return make_node(std::move(l), std::move(r));
    }

    static char at_node(const node* n, std::size_t i)
    {
        while (n && !n->is_leaf()) {
            const std::size_t left_len = n->left ? n->left->len : 0;
            if (i < left_len) {
                n = n->left.get();
            } else {
                i -= left_len;
                n = n->right.get();
            }
        }
        if (!n || i >= n->leaf.size()) {
            throw std::out_of_range("rope::at");
        }
        return n->leaf[i];
    }

    static void flatten(const node* root, std::string& out)
    {
        if (!root) {
            return;
        }
        std::vector<const node*> stack;
        stack.reserve(root->height);
        stack.push_back(root);
        while (!stack.empty()) {
            const node* n = stack.back();
            stack.pop_back();
            if (n->is_leaf()) {
                out.append(n->leaf);
            } else {
                if (n->right) {
                    stack.push_back(n->right.get());
                }
                if (n->left) {
                    stack.push_back(n->left.get());
                }
            }
        }
    }

public:
    rope() = default;
    explicit rope(std::string s) : root_(make_leaf(std::move(s))) {}
    explicit rope(std::string_view s) : root_(make_leaf(std::string(s))) {}
    explicit rope(const char* s) : rope(std::string(s ? s : "")) {}

    [[nodiscard]] std::size_t size() const noexcept { return root_ ? root_->len : 0; }
    [[nodiscard]] bool empty() const noexcept { return size() == 0; }
    [[nodiscard]] std::size_t height() const noexcept { return root_ ? root_->height : 0; }

    [[nodiscard]] char at(std::size_t i) const
    {
        if (i >= size()) {
            throw std::out_of_range("rope::at");
        }
        return at_node(root_.get(), i);
    }

    [[nodiscard]] char operator[](std::size_t i) const { return at(i); }

    [[nodiscard]] std::string to_string() const
    {
        std::string out;
        out.reserve(size());
        flatten(root_.get(), out);
        return out;
    }

    void append(std::string s)
    {
        if (s.empty()) {
            return;
        }
        root_ = make_concat(std::move(root_), make_leaf(std::move(s)));
    }

    friend rope concat(rope a, rope b);
};

/// O(log N) persistent balanced concat. Named `concat` like the range
/// algorithm; overload resolution picks this when both arguments are `rope`.
[[nodiscard]] inline rope concat(rope a, rope b)
{
    if (!a.root_) {
        return b;
    }
    if (!b.root_) {
        return a;
    }
    rope r;
    r.root_ = rope::make_concat(std::move(a.root_), std::move(b.root_));
    return r;
}

}  // namespace mt
