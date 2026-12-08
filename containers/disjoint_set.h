#pragma once

#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <utility>
#include <vector>

namespace mt {

/// Union-find with union by rank and single-pass path halving.
///
/// Example:
///   mt::disjoint_set ds(3);
///   ds.unite(0, 1);
///   ds.connected(0, 1);  // true
///   ds.connected(0, 2);  // false
class disjoint_set {
    struct node {
        std::size_t parent = 0;
        std::size_t size = 1;
        std::uint8_t rank = 0;
    };

    std::vector<node> nodes_;
    std::size_t components_ = 0;

public:
    constexpr explicit disjoint_set(std::size_t n) : nodes_(n), components_(n)
    {
        for (std::size_t i = 0; i < n; ++i) {
            nodes_[i].parent = i;
        }
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return nodes_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return nodes_.empty(); }
    [[nodiscard]] constexpr std::size_t components() const noexcept { return components_; }

    constexpr std::size_t find(std::size_t x)
    {
        check(x);
        while (nodes_[x].parent != x) {
            const std::size_t p = nodes_[x].parent;
            nodes_[x].parent = nodes_[p].parent;
            x = nodes_[x].parent;
        }
        return x;
    }

    constexpr bool unite(std::size_t a, std::size_t b)
    {
        a = find(a);
        b = find(b);
        if (a == b) {
            return false;
        }
        if (nodes_[a].rank < nodes_[b].rank) {
            std::swap(a, b);
        }
        nodes_[b].parent = a;
        nodes_[a].size += nodes_[b].size;
        if (nodes_[a].rank == nodes_[b].rank) {
            ++nodes_[a].rank;
        }
        --components_;
        return true;
    }

    [[nodiscard]] constexpr bool connected(std::size_t a, std::size_t b)
    {
        return find(a) == find(b);
    }

    [[nodiscard]] constexpr std::size_t component_size(std::size_t x)
    {
        return nodes_[find(x)].size;
    }

private:
    constexpr void check(std::size_t x) const
    {
        if (x >= nodes_.size()) {
            throw std::out_of_range("disjoint_set index");
        }
    }
};

}  // namespace mt
