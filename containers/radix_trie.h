#pragma once

#include <algorithm>
#include <cstddef>
#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <variant>
#include <vector>

namespace mt {

/// Compressed Radix Trie (Patricia Tree) mapping `std::string_view` keys to `V`.
/// Splits edges on longest common prefix and merges single-child internal nodes on erase.
template <typename V = std::monostate>
class radix_trie {
public:
    struct edge;

    struct node {
        std::optional<V> value;
        std::vector<edge> children;
    };

    struct edge {
        std::string label;
        std::unique_ptr<node> child;
    };

private:
    std::unique_ptr<node> root_ = std::make_unique<node>();
    std::size_t size_ = 0;

    [[nodiscard]] static std::size_t common_prefix_len(std::string_view a,
                                                       std::string_view b) noexcept
    {
        const std::size_t limit = std::min(a.size(), b.size());
        std::size_t i = 0;
        while (i < limit && a[i] == b[i]) {
            ++i;
        }
        return i;
    }

    static void collect_matches(const node& n,
                                std::string& current,
                                std::vector<std::pair<std::string, V>>& out,
                                std::size_t limit)
    {
        if (out.size() >= limit) {
            return;
        }
        if (n.value.has_value()) {
            out.emplace_back(current, *n.value);
            if (out.size() >= limit) {
                return;
            }
        }
        for (const auto& e : n.children) {
            const std::size_t prev_len = current.size();
            current.append(e.label);
            collect_matches(*e.child, current, out, limit);
            current.resize(prev_len);
            if (out.size() >= limit) {
                return;
            }
        }
    }

    static bool erase_impl(node& cur, std::string_view rem, bool& removed)
    {
        if (rem.empty()) {
            if (!cur.value.has_value()) {
                return false;
            }
            cur.value.reset();
            removed = true;
            return cur.children.empty();
        }
        for (auto it = cur.children.begin(); it != cur.children.end(); ++it) {
            const std::size_t lcp = common_prefix_len(it->label, rem);
            if (lcp == 0) {
                continue;
            }
            if (lcp < it->label.size()) {
                return false;
            }
            const bool prune_child = erase_impl(*it->child, rem.substr(lcp), removed);
            if (!removed) {
                return false;
            }
            if (prune_child) {
                cur.children.erase(it);
            } else if (!it->child->value.has_value() && it->child->children.size() == 1) {
                auto grandchild = std::move(it->child->children.front());
                it->label.append(grandchild.label);
                it->child = std::move(grandchild.child);
            }
            return !cur.value.has_value() && cur.children.empty();
        }
        return false;
    }

public:
    radix_trie() = default;

    [[nodiscard]] std::size_t size() const noexcept { return size_; }
    [[nodiscard]] bool empty() const noexcept { return size_ == 0; }

    void clear()
    {
        root_ = std::make_unique<node>();
        size_ = 0;
    }

    /// Insert or overwrite `key -> value`. Returns `true` if a new key was inserted.
    bool insert(std::string_view key, V value = {})
    {
        node* cur = root_.get();
        std::string_view rem = key;
        while (!rem.empty()) {
            bool matched = false;
            for (auto& e : cur->children) {
                const std::size_t lcp = common_prefix_len(e.label, rem);
                if (lcp == 0) {
                    continue;
                }
                matched = true;
                if (lcp == e.label.size()) {
                    cur = e.child.get();
                    rem.remove_prefix(lcp);
                    break;
                }
                // Split existing edge at `lcp`.
                auto split_node = std::make_unique<node>();
                split_node->children.push_back(edge{
                    e.label.substr(lcp),
                    std::move(e.child),
                });
                e.label.resize(lcp);
                e.child = std::move(split_node);
                cur = e.child.get();
                rem.remove_prefix(lcp);
                break;
            }
            if (!matched) {
                auto leaf = std::make_unique<node>();
                leaf->value = std::move(value);
                cur->children.push_back(edge{std::string(rem), std::move(leaf)});
                std::ranges::sort(cur->children, {}, &edge::label);
                ++size_;
                return true;
            }
        }
        const bool is_new = !cur->value.has_value();
        cur->value = std::move(value);
        if (is_new) {
            ++size_;
        }
        return is_new;
    }

    [[nodiscard]] const V* find(std::string_view key) const noexcept
    {
        const node* cur = root_.get();
        std::string_view rem = key;
        while (!rem.empty()) {
            bool matched = false;
            for (const auto& e : cur->children) {
                const std::size_t lcp = common_prefix_len(e.label, rem);
                if (lcp == 0) {
                    continue;
                }
                if (lcp < e.label.size()) {
                    return nullptr;
                }
                cur = e.child.get();
                rem.remove_prefix(lcp);
                matched = true;
                break;
            }
            if (!matched) {
                return nullptr;
            }
        }
        return cur->value ? &(*cur->value) : nullptr;
    }

    [[nodiscard]] bool contains(std::string_view key) const noexcept
    {
        return find(key) != nullptr;
    }

    bool erase(std::string_view key)
    {
        bool removed = false;
        (void)erase_impl(*root_, key, removed);
        if (removed) {
            --size_;
        }
        return removed;
    }

    /// Autocomplete: returns up to `limit` lexicographically sorted `(key, value)` pairs
    /// whose keys start with `prefix`.
    [[nodiscard]] std::vector<std::pair<std::string, V>> starts_with_prefix(
        std::string_view prefix,
        std::size_t limit = 64) const
    {
        std::vector<std::pair<std::string, V>> out;
        if (limit == 0) {
            return out;
        }
        const node* cur = root_.get();
        std::string_view rem = prefix;
        std::string matched_prefix;
        while (!rem.empty()) {
            bool found = false;
            for (const auto& e : cur->children) {
                const std::size_t lcp = common_prefix_len(e.label, rem);
                if (lcp == 0) {
                    continue;
                }
                if (lcp == rem.size()) {
                    matched_prefix.append(e.label);
                    cur = e.child.get();
                    rem = {};
                    found = true;
                    break;
                }
                if (lcp == e.label.size()) {
                    matched_prefix.append(e.label);
                    cur = e.child.get();
                    rem.remove_prefix(lcp);
                    found = true;
                    break;
                }
                return out;
            }
            if (!found) {
                return out;
            }
        }
        collect_matches(*cur, matched_prefix, out, limit);
        return out;
    }

    [[nodiscard]] const node& root() const noexcept { return *root_; }
};

} // namespace mt
