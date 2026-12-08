#pragma once

#include <cstddef>
#include <stdexcept>
#include <vector>

namespace mt {

/// Directed adjacency-list graph. Vertices are `0 .. size()-1`.
///
/// Example:
///   mt::graph g(3);
///   g.add_edge(0, 1);
///   g.add_edge(1, 2);
///   g.neighbors(0);  // {1}
class graph {
    std::vector<std::vector<std::size_t>> adj_;

public:
    constexpr graph() = default;
    constexpr explicit graph(std::size_t n) : adj_(n) {}

    constexpr void reserve(std::size_t n) { adj_.reserve(n); }

    constexpr std::size_t add_vertex()
    {
        adj_.emplace_back();
        return adj_.size() - 1;
    }

    constexpr void add_edge(std::size_t u, std::size_t v)
    {
        check(u);
        check(v);
        adj_[u].push_back(v);
    }

    constexpr void add_undirected_edge(std::size_t u, std::size_t v)
    {
        add_edge(u, v);
        add_edge(v, u);
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return adj_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return adj_.empty(); }

    [[nodiscard]] constexpr const std::vector<std::size_t>& neighbors(std::size_t u) const
    {
        check(u);
        return adj_[u];
    }
    [[nodiscard]] constexpr std::vector<std::size_t>& neighbors(std::size_t u)
    {
        check(u);
        return adj_[u];
    }

private:
    constexpr void check(std::size_t u) const
    {
        if (u >= adj_.size()) {
            throw std::out_of_range("graph vertex");
        }
    }
};

}  // namespace mt
