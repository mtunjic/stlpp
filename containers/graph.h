#pragma once

#include <concepts>
#include <cstddef>
#include <span>
#include <stdexcept>
#include <utility>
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

/// Weighted outgoing edge record used by weighted_graph and csr_graph.
template <typename W = int>
struct weighted_edge {
    std::size_t to{};
    W weight{};
    constexpr bool operator==(const weighted_edge&) const = default;
};

/// Full triple edge record for edge-list algorithms such as Kruskal MST.
template <typename W = int>
struct edge_triple {
    std::size_t from{};
    std::size_t to{};
    W weight{};
    constexpr bool operator==(const edge_triple&) const = default;
};

/// Directed weighted adjacency-list graph (C++23 constexpr).
/// Satisfies both `Weighted_graph` and `Adjacency_graph` (via `edges(u)` and `neighbors(u)`).
template <typename W = int>
    requires std::semiregular<W>
class weighted_graph {
    std::vector<std::vector<weighted_edge<W>>> adj_;

public:
    using weight_type = W;
    using edge_type = weighted_edge<W>;

    constexpr weighted_graph() = default;
    constexpr explicit weighted_graph(std::size_t n) : adj_(n) {}

    constexpr std::size_t add_vertex()
    {
        adj_.emplace_back();
        return adj_.size() - 1;
    }

    constexpr void add_edge(std::size_t u, std::size_t v, W w)
    {
        check(u);
        check(v);
        adj_[u].push_back(weighted_edge<W>{v, std::move(w)});
    }

    constexpr void add_undirected_edge(std::size_t u, std::size_t v, W w)
    {
        add_edge(u, v, w);
        add_edge(v, u, std::move(w));
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept { return adj_.size(); }
    [[nodiscard]] constexpr bool empty() const noexcept { return adj_.empty(); }

    [[nodiscard]] constexpr std::size_t edge_count() const noexcept
    {
        std::size_t total = 0;
        for (const auto& list : adj_) {
            total += list.size();
        }
        return total;
    }

    [[nodiscard]] constexpr std::span<const weighted_edge<W>> edges(std::size_t u) const
    {
        check(u);
        return adj_[u];
    }

    [[nodiscard]] constexpr std::vector<std::size_t> neighbors(std::size_t u) const
    {
        check(u);
        std::vector<std::size_t> out;
        out.reserve(adj_[u].size());
        for (const auto& e : adj_[u]) {
            out.push_back(e.to);
        }
        return out;
    }

    [[nodiscard]] constexpr std::vector<edge_triple<W>> all_edges() const
    {
        std::vector<edge_triple<W>> out;
        out.reserve(edge_count());
        for (std::size_t u = 0; u < adj_.size(); ++u) {
            for (const auto& e : adj_[u]) {
                out.push_back(edge_triple<W>{u, e.to, e.weight});
            }
        }
        return out;
    }

private:
    constexpr void check(std::size_t u) const
    {
        if (u >= adj_.size()) {
            throw std::out_of_range("weighted_graph vertex");
        }
    }
};

/// Immutable Compressed Sparse Row (CSR) graph layout.
/// Stores all outgoing edges contiguously for cache-friendly traversals and exposes
/// zero-allocation `std::span` slices per vertex.
template <typename W = int>
    requires std::semiregular<W>
class csr_graph {
    std::vector<std::size_t> offsets_{0};
    std::vector<weighted_edge<W>> flat_edges_{};

public:
    using weight_type = W;
    using edge_type = weighted_edge<W>;

    constexpr csr_graph() = default;

    /// Build a CSR layout in O(V + E) from a `weighted_graph<W>`.
    constexpr explicit csr_graph(const weighted_graph<W>& g)
    {
        const std::size_t n = g.size();
        offsets_.assign(n + 1, 0);
        for (std::size_t u = 0; u < n; ++u) {
            offsets_[u + 1] = offsets_[u] + g.edges(u).size();
        }
        flat_edges_.reserve(offsets_[n]);
        for (std::size_t u = 0; u < n; ++u) {
            for (const auto& e : g.edges(u)) {
                flat_edges_.push_back(e);
            }
        }
    }

    /// Build a unit-weight CSR layout from an unweighted `graph`.
    constexpr explicit csr_graph(const graph& g, W unit_weight = W{1})
    {
        const std::size_t n = g.size();
        offsets_.assign(n + 1, 0);
        for (std::size_t u = 0; u < n; ++u) {
            offsets_[u + 1] = offsets_[u] + g.neighbors(u).size();
        }
        flat_edges_.reserve(offsets_[n]);
        for (std::size_t u = 0; u < n; ++u) {
            for (std::size_t v : g.neighbors(u)) {
                flat_edges_.push_back(weighted_edge<W>{v, unit_weight});
            }
        }
    }

    /// Build directly from vertex count and an edge triple span in O(V + E).
    constexpr csr_graph(std::size_t vertex_count, std::span<const edge_triple<W>> triples)
    {
        offsets_.assign(vertex_count + 1, 0);
        for (const auto& e : triples) {
            if (e.from >= vertex_count || e.to >= vertex_count) {
                throw std::out_of_range("csr_graph edge vertex out of range");
            }
            ++offsets_[e.from + 1];
        }
        for (std::size_t u = 0; u < vertex_count; ++u) {
            offsets_[u + 1] += offsets_[u];
        }
        flat_edges_.resize(offsets_[vertex_count]);
        std::vector<std::size_t> cursor = offsets_;
        for (const auto& e : triples) {
            flat_edges_[cursor[e.from]++] = weighted_edge<W>{e.to, e.weight};
        }
    }

    [[nodiscard]] static constexpr csr_graph from_weighted(const weighted_graph<W>& g)
    {
        return csr_graph(g);
    }

    [[nodiscard]] static constexpr csr_graph from_graph(const graph& g, W unit_weight = W{1})
    {
        return csr_graph(g, std::move(unit_weight));
    }

    [[nodiscard]] constexpr std::size_t size() const noexcept
    {
        return offsets_.empty() ? 0 : offsets_.size() - 1;
    }

    [[nodiscard]] constexpr bool empty() const noexcept { return size() == 0; }
    [[nodiscard]] constexpr std::size_t edge_count() const noexcept { return flat_edges_.size(); }

    [[nodiscard]] constexpr std::span<const std::size_t> offsets() const noexcept
    {
        return offsets_;
    }

    [[nodiscard]] constexpr std::span<const weighted_edge<W>> raw_edges() const noexcept
    {
        return flat_edges_;
    }

    [[nodiscard]] constexpr std::span<const weighted_edge<W>> edges(std::size_t u) const
    {
        if (u >= size()) {
            throw std::out_of_range("csr_graph vertex");
        }
        return std::span<const weighted_edge<W>>(flat_edges_.data() + offsets_[u],
                                                 offsets_[u + 1] - offsets_[u]);
    }

    [[nodiscard]] constexpr std::vector<std::size_t> neighbors(std::size_t u) const
    {
        auto es = edges(u);
        std::vector<std::size_t> out;
        out.reserve(es.size());
        for (const auto& e : es) {
            out.push_back(e.to);
        }
        return out;
    }
};

}  // namespace mt
