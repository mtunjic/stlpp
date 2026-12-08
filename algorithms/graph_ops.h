#pragma once

#include "concepts.h"
#include "disjoint_set.h"
#include "dynamic_pqueue.h"
#include "graph.h"

#include <algorithm>
#include <cstddef>
#include <expected>
#include <functional>
#include <limits>
#include <queue>
#include <ranges>
#include <stdexcept>
#include <tuple>
#include <type_traits>
#include <utility>
#include <vector>

namespace mt {

enum class graph_error {
    cycle_detected,
    negative_edge_weight,
    invalid_source_vertex,
};

struct bfs_result {
    static constexpr std::size_t npos = static_cast<std::size_t>(-1);
    std::vector<std::size_t> distance;
    std::vector<std::size_t> parent;
    std::vector<std::size_t> visit_order;
};

/// Breadth-first search over any `Adjacency_graph` (works identically on `graph`,
/// `weighted_graph`, and `csr_graph`).
template <Adjacency_graph G>
[[nodiscard]] constexpr bfs_result bfs(const G& g, std::size_t source)
{
    const std::size_t n = g.size();
    if (source >= n) {
        throw std::out_of_range("bfs source vertex out of range");
    }
    bfs_result res;
    res.distance.assign(n, bfs_result::npos);
    res.parent.assign(n, bfs_result::npos);
    res.visit_order.reserve(n);

    std::vector<std::size_t> q;
    q.reserve(n);
    std::size_t head = 0;

    res.distance[source] = 0;
    q.push_back(source);

    while (head < q.size()) {
        const std::size_t u = q[head++];
        res.visit_order.push_back(u);
        for (std::size_t v : g.neighbors(u)) {
            if (res.distance[v] == bfs_result::npos) {
                res.distance[v] = res.distance[u] + 1;
                res.parent[v] = u;
                q.push_back(v);
            }
        }
    }
    return res;
}

/// Kahn's topological sort using C++23 `std::expected`.
/// Returns `std::unexpected(graph_error::cycle_detected)` if the graph contains a cycle.
template <Adjacency_graph G>
[[nodiscard]] constexpr std::expected<std::vector<std::size_t>, graph_error> topological_sort(
    const G& g)
{
    const std::size_t n = g.size();
    std::vector<std::size_t> indegree(n, 0);
    for (std::size_t u = 0; u < n; ++u) {
        for (std::size_t v : g.neighbors(u)) {
            ++indegree[v];
        }
    }

    std::vector<std::size_t> q;
    q.reserve(n);
    for (std::size_t u = 0; u < n; ++u) {
        if (indegree[u] == 0) {
            q.push_back(u);
        }
    }

    std::vector<std::size_t> order;
    order.reserve(n);
    std::size_t head = 0;
    while (head < q.size()) {
        const std::size_t u = q[head++];
        order.push_back(u);
        for (std::size_t v : g.neighbors(u)) {
            if (--indegree[v] == 0) {
                q.push_back(v);
            }
        }
    }

    if (order.size() != n) {
        return std::unexpected(graph_error::cycle_detected);
    }
    return order;
}

template <typename W>
struct dijkstra_result {
    static constexpr std::size_t npos = static_cast<std::size_t>(-1);
    std::vector<W> distance;
    std::vector<std::size_t> parent;
    std::size_t pops = 0;
    std::size_t decrease_keys = 0;
};

/// Single-source shortest paths using handle-stable decrease-key on `mt::dynamic_pqueue`.
/// Works on any `Weighted_graph` (`weighted_graph<W>` or `csr_graph<W>`).
template <Weighted_graph G>
[[nodiscard]] std::expected<dijkstra_result<typename G::weight_type>, graph_error> dijkstra(
    const G& g,
    std::size_t source)
{
    using W = typename G::weight_type;
    const std::size_t n = g.size();
    if (source >= n) {
        return std::unexpected(graph_error::invalid_source_vertex);
    }

    constexpr W inf = std::numeric_limits<W>::max() / W{4};
    dijkstra_result<W> res;
    res.distance.assign(n, inf);
    res.parent.assign(n, dijkstra_result<W>::npos);

    struct node_key {
        W dist{};
        std::size_t vertex{};
        constexpr bool operator>(const node_key& o) const noexcept
        {
            return dist != o.dist ? dist > o.dist : vertex > o.vertex;
        }
    };

    dynamic_pqueue<node_key, std::greater<node_key>> pq;
    using handle_t = typename dynamic_pqueue<node_key, std::greater<node_key>>::handle;
    std::vector<handle_t> handles(n);

    res.distance[source] = W{0};
    for (std::size_t v = 0; v < n; ++v) {
        handles[v] = pq.push(node_key{res.distance[v], v});
    }

    while (!pq.empty()) {
        const node_key u = pq.top();
        pq.pop();
        ++res.pops;
        if (u.dist >= inf || u.dist != res.distance[u.vertex]) {
            continue;
        }
        for (const auto& e : g.edges(u.vertex)) {
            if (e.weight < W{0}) {
                return std::unexpected(graph_error::negative_edge_weight);
            }
            const W cand = res.distance[u.vertex] + e.weight;
            if (cand < res.distance[e.to]) {
                res.distance[e.to] = cand;
                res.parent[e.to] = u.vertex;
                pq.update(handles[e.to], node_key{cand, e.to});
                ++res.decrease_keys;
            }
        }
    }
    return res;
}

template <typename W>
struct mst_result {
    std::vector<edge_triple<W>> edges;
    W total_weight{};
    std::size_t components = 0;
    bool connected = false;
};

/// Minimum spanning forest via Kruskal's algorithm from an explicit vertex count and edge list.
template <std::ranges::input_range R>
    requires requires(std::ranges::range_reference_t<R> e) {
        { e.from } -> std::convertible_to<std::size_t>;
        { e.to } -> std::convertible_to<std::size_t>;
        e.weight;
    }
[[nodiscard]] constexpr auto kruskal_mst(std::size_t vertex_count, const R& edge_list)
{
    using Edge = std::ranges::range_value_t<R>;
    using W = std::remove_cvref_t<decltype(std::declval<const Edge&>().weight)>;
    std::vector<edge_triple<W>> all;
    if constexpr (std::ranges::sized_range<R>) {
        all.reserve(std::ranges::size(edge_list));
    }
    for (const auto& e : edge_list) {
        all.push_back(edge_triple<W>{
            static_cast<std::size_t>(e.from),
            static_cast<std::size_t>(e.to),
            e.weight,
        });
    }
    std::ranges::sort(all, [](const edge_triple<W>& a, const edge_triple<W>& b) {
        if (a.weight != b.weight) {
            return a.weight < b.weight;
        }
        return std::tie(a.from, a.to) < std::tie(b.from, b.to);
    });

    disjoint_set dsu(vertex_count);
    mst_result<W> out;
    out.total_weight = W{0};
    for (const auto& e : all) {
        if (dsu.unite(e.from, e.to)) {
            out.edges.push_back(e);
            out.total_weight += e.weight;
        }
    }
    out.components = dsu.components();
    out.connected = (vertex_count <= 1 || out.components == 1);
    return out;
}

/// Minimum spanning forest via Kruskal's algorithm powered by `mt::disjoint_set`.
template <Weighted_graph G>
[[nodiscard]] constexpr mst_result<typename G::weight_type> kruskal_mst(const G& g)
{
    using W = typename G::weight_type;
    const std::size_t n = g.size();
    std::vector<edge_triple<W>> all;
    for (std::size_t u = 0; u < n; ++u) {
        for (const auto& e : g.edges(u)) {
            all.push_back(edge_triple<W>{u, e.to, e.weight});
        }
    }
    return kruskal_mst(n, all);
}

struct scc_result {
    std::vector<std::vector<std::size_t>> components;
    std::vector<std::size_t> component_of;
};

/// Tarjan's strongly connected components over any `Adjacency_graph`.
template <Adjacency_graph G>
[[nodiscard]] constexpr scc_result tarjan_scc(const G& g)
{
    const std::size_t n = g.size();
    constexpr std::size_t unvisited = static_cast<std::size_t>(-1);
    std::vector<std::size_t> index(n, unvisited);
    std::vector<std::size_t> lowlink(n, 0);
    std::vector<bool> on_stack(n, false);
    std::vector<std::size_t> stack;
    stack.reserve(n);

    scc_result res;
    res.component_of.assign(n, 0);
    std::size_t next_index = 0;

    auto strongconnect = [&](auto&& self, std::size_t u) -> void {
        index[u] = lowlink[u] = next_index++;
        stack.push_back(u);
        on_stack[u] = true;

        for (std::size_t v : g.neighbors(u)) {
            if (index[v] == unvisited) {
                self(self, v);
                lowlink[u] = std::min(lowlink[u], lowlink[v]);
            } else if (on_stack[v]) {
                lowlink[u] = std::min(lowlink[u], index[v]);
            }
        }

        if (lowlink[u] == index[u]) {
            const std::size_t comp_id = res.components.size();
            std::vector<std::size_t> comp;
            for (;;) {
                const std::size_t w = stack.back();
                stack.pop_back();
                on_stack[w] = false;
                res.component_of[w] = comp_id;
                comp.push_back(w);
                if (w == u) {
                    break;
                }
            }
            res.components.push_back(std::move(comp));
        }
    };

    for (std::size_t u = 0; u < n; ++u) {
        if (index[u] == unvisited) {
            strongconnect(strongconnect, u);
        }
    }
    return res;
}

}  // namespace mt
