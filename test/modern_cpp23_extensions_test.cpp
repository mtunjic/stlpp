#include <gtest/gtest.h>

#include "stlpp.h"

#include <algorithm>
#include <array>
#include <cstdint>
#include <functional>
#include <iterator>
#include <numeric>
#include <random>
#include <string>
#include <string_view>
#include <vector>

namespace {

struct min_op {
    template <typename T>
    constexpr T operator()(const T& a, const T& b) const noexcept
    {
        return a < b ? a : b;
    }
};

struct max_op {
    template <typename T>
    constexpr T operator()(const T& a, const T& b) const noexcept
    {
        return a > b ? a : b;
    }
};

struct gcd_op {
    constexpr int operator()(int a, int b) const noexcept
    {
        return std::gcd(a, b);
    }
};

// Compile-time C++23 concept verification
static_assert(mt::Monoid_operation<std::plus<int>, int>);
static_assert(mt::Group_operation<std::plus<int>, std::minus<int>, int>);
static_assert(mt::Idempotent_operation<min_op, int>);
static_assert(mt::Idempotent_operation<max_op, int>);
static_assert(mt::Idempotent_operation<gcd_op, int>);
static_assert(mt::Radix_key<int>);
static_assert(mt::Radix_key<std::uint64_t>);
static_assert(mt::Radix_key<double>);
static_assert(!mt::Radix_key<bool>);
static_assert(mt::Adjacency_graph<mt::graph>);
static_assert(mt::Adjacency_graph<mt::weighted_graph<double>>);
static_assert(mt::Weighted_graph<mt::weighted_graph<double>>);
static_assert(mt::Adjacency_graph<mt::csr_graph<double>>);
static_assert(mt::Weighted_graph<mt::csr_graph<double>>);

// Compile-time constexpr checks
constexpr int constexpr_segment_tree_sum()
{
    std::array<int, 5> vals{2, 4, 6, 8, 10};
    mt::segment_tree<int> st(vals);
    st.update(2, 12);
    return st.query(1, 4); // 4 + 12 + 8 = 24
}
static_assert(constexpr_segment_tree_sum() == 24);

constexpr int constexpr_fenwick_range()
{
    std::array<int, 6> vals{1, 3, 5, 7, 9, 11};
    mt::fenwick_tree<int> ft(vals);
    ft.add(3, 3); // 7 -> 10
    return ft.range_query(2, 5); // 5 + 10 + 9 = 24
}
static_assert(constexpr_fenwick_range() == 24);

constexpr int constexpr_sparse_min()
{
    std::array<int, 6> vals{9, 4, 7, 2, 8, 5};
    mt::sparse_table<int, min_op> sp(vals);
    return sp.query(1, 5); // min(4, 7, 2, 8) = 2
}
static_assert(constexpr_sparse_min() == 2);

TEST(ModernCpp23MonoidRange, SegmentFenwickAndSparseAgree)
{
    std::vector<int> data{12, 4, 18, 7, 3, 21, 9, 15, 6};
    mt::segment_tree<int> seg(data);
    mt::fenwick_tree<int> bit(data);
    mt::sparse_table<int, min_op> sp_min(data);
    mt::sparse_table<int, gcd_op> sp_gcd(data);

    for (std::size_t l = 0; l < data.size(); ++l) {
        for (std::size_t r = l + 1; r <= data.size(); ++r) {
            int expected_sum = 0;
            int expected_min = data[l];
            int expected_gcd = data[l];
            for (std::size_t i = l; i < r; ++i) {
                expected_sum += data[i];
                expected_min = std::min(expected_min, data[i]);
                expected_gcd = std::gcd(expected_gcd, data[i]);
            }
            EXPECT_EQ(seg.query(l, r), expected_sum);
            EXPECT_EQ(bit.range_query(l, r), expected_sum);
            EXPECT_EQ(sp_min.query(l, r), expected_min);
            EXPECT_EQ(sp_gcd.query(l, r), expected_gcd);
        }
    }

    seg.update(4, 30);
    bit.add(4, 27);
    EXPECT_EQ(seg.query(2, 7), bit.range_query(2, 7));
}

TEST(ModernCpp23Graphs, WeightedAndCsrParity)
{
    mt::weighted_graph<double> wg(6);
    wg.add_edge(0, 1, 2.5);
    wg.add_edge(0, 2, 1.0);
    wg.add_edge(2, 1, 1.0);
    wg.add_edge(1, 3, 3.0);
    wg.add_edge(2, 4, 4.5);
    wg.add_edge(3, 5, 1.5);
    wg.add_edge(4, 5, 1.0);

    auto csr = mt::csr_graph<double>::from_weighted(wg);

    auto bfs_adj = mt::bfs(wg, 0);
    auto bfs_csr = mt::bfs(csr, 0);
    EXPECT_EQ(bfs_adj.distance, bfs_csr.distance);

    auto topo_adj = mt::topological_sort(wg);
    auto topo_csr = mt::topological_sort(csr);
    ASSERT_TRUE(topo_adj.has_value());
    ASSERT_TRUE(topo_csr.has_value());
    EXPECT_EQ(topo_adj->size(), 6u);
    EXPECT_EQ(*topo_adj, *topo_csr);

    auto d_adj = mt::dijkstra(wg, 0);
    auto d_csr = mt::dijkstra(csr, 0);
    ASSERT_TRUE(d_adj.has_value());
    ASSERT_TRUE(d_csr.has_value());
    EXPECT_DOUBLE_EQ(d_adj->distance[5], 6.5);
    EXPECT_DOUBLE_EQ(d_csr->distance[5], 6.5);

    // Cycle detection via std::expected
    wg.add_edge(5, 0, 1.0);
    auto cyclic = mt::topological_sort(wg);
    ASSERT_FALSE(cyclic.has_value());
    EXPECT_EQ(cyclic.error(), mt::graph_error::cycle_detected);

    auto scc = mt::tarjan_scc(wg);
    EXPECT_EQ(scc.components.size(), 1u);
}

TEST(ModernCpp23Graphs, KruskalMst)
{
    std::vector<mt::edge_triple<int>> edges{
        {0, 1, 4},
        {0, 2, 1},
        {2, 1, 2},
        {1, 3, 5},
        {2, 3, 8},
        {3, 4, 3},
    };
    auto mst = mt::kruskal_mst(5, edges);
    EXPECT_TRUE(mst.connected);
    EXPECT_EQ(mst.edges.size(), 4u);
    EXPECT_EQ(mst.total_weight, 11); // 1 + 2 + 3 + 5
}

TEST(ModernCpp23Algorithms, RadixSortSignedAndFloating)
{
    std::vector<int> nums{42, -17, 0, 1024, -500, 7, -1, 42, -17};
    std::vector<int> expected = nums;
    std::ranges::sort(expected);
    mt::radix_sort(nums);
    EXPECT_EQ(nums, expected);

    std::vector<double> floats{3.5, -0.0, -12.25, 0.25, -0.5, 100.0, -100.5};
    std::vector<double> expected_f = floats;
    std::ranges::sort(expected_f);
    mt::radix_sort(floats);
    EXPECT_EQ(floats, expected_f);
}

TEST(ModernCpp23Algorithms, EopExtras)
{
    std::vector<int> a{1, 2, 4, 6, 8};
    std::vector<int> b{2, 3, 6, 9};
    std::vector<int> diff;
    mt::set_difference(a.begin(), a.end(), b.begin(), b.end(), std::back_inserter(diff));
    EXPECT_EQ(diff, (std::vector<int>{1, 4, 8}));

    std::vector<int> sym;
    mt::set_symmetric_difference(a.begin(), a.end(), b.begin(), b.end(), std::back_inserter(sym));
    EXPECT_EQ(sym, (std::vector<int>{1, 3, 4, 8, 9}));

    std::vector<std::vector<int>> runs{{1, 7, 10}, {2, 5, 9}, {3, 4, 8, 12}};
    auto merged = mt::k_way_merge(runs);
    EXPECT_EQ(merged, (std::vector<int>{1, 2, 3, 4, 5, 7, 8, 9, 10, 12}));

    std::vector<int> sel{9, 1, 8, 3, 7, 2, 6, 4, 5};
    auto nth = mt::quickselect_n(sel.begin(), sel.size(), 4);
    EXPECT_EQ(*nth, 5);

    auto primes = mt::sieve_of_eratosthenes(30);
    EXPECT_EQ(primes, (std::vector<int>{2, 3, 5, 7, 11, 13, 17, 19, 23, 29}));

    auto lb = mt::gallop_lower_bound(merged.begin(), merged.end(), 8);
    EXPECT_EQ(*lb, 8);

    std::mt19937 rng(42);
    auto sample = mt::reservoir_sample(merged, 4, rng);
    EXPECT_EQ(sample.size(), 4u);

    EXPECT_EQ(mt::edit_distance(std::string_view("kitten"), std::string_view("sitting")), 3u);
}

TEST(ModernCpp23Structures, RadixTrieBloomAndLru)
{
    mt::radix_trie<int> trie;
    trie.insert("radix", 1);
    trie.insert("range", 2);
    trie.insert("random", 3);
    trie.insert("rope", 4);
    EXPECT_EQ(trie.size(), 4u);
    EXPECT_TRUE(trie.contains("radix"));
    EXPECT_FALSE(trie.contains("rad"));

    auto matches = trie.starts_with_prefix("ra");
    ASSERT_EQ(matches.size(), 3u);
    EXPECT_EQ(matches[0].first, "radix");
    EXPECT_EQ(matches[1].first, "random");
    EXPECT_EQ(matches[2].first, "range");

    EXPECT_TRUE(trie.erase("random"));
    EXPECT_FALSE(trie.contains("random"));
    EXPECT_EQ(trie.size(), 3u);

    auto bf = mt::bloom_filter<std::string>::with_rate(100, 0.01);
    for (int i = 0; i < 50; ++i) {
        bf.insert("key_" + std::to_string(i));
    }
    for (int i = 0; i < 50; ++i) {
        EXPECT_TRUE(bf.possibly_contains("key_" + std::to_string(i)));
    }
    EXPECT_GT(bf.set_bits_count(), 0u);
    EXPECT_LT(bf.estimated_false_positive_rate(), 0.05);

    mt::lru_cache<std::string, int> cache(2);
    EXPECT_FALSE(cache.put("a", 1).has_value());
    EXPECT_FALSE(cache.put("b", 2).has_value());
    EXPECT_EQ(cache.get("a"), 1);
    auto evicted = cache.put("c", 3);
    ASSERT_TRUE(evicted.has_value());
    EXPECT_EQ(evicted->first, "b");
    EXPECT_FALSE(cache.contains("b"));
    EXPECT_EQ(cache.evictions(), 1u);
    EXPECT_NE(cache.peek("a"), nullptr);
    EXPECT_EQ(*cache.peek("a"), 1);
    EXPECT_TRUE(cache.erase("a"));
    EXPECT_EQ(cache.peek("a"), nullptr);
    EXPECT_EQ(cache.size(), 1u);
}

TEST(ModernCpp23EdgeCases, CustomIdentityGraphErrorsAndProjections)
{
    // Segment tree with explicit identity for min monoid
    std::vector<int> vals{9, 3, 7, 1, 8};
    mt::segment_tree<int, min_op> seg_min(vals, min_op{}, 1000000);
    EXPECT_EQ(seg_min.query(0, 5), 1);
    EXPECT_EQ(seg_min.query(0, 3), 3);
    EXPECT_EQ(seg_min.query(2, 2), 1000000);
    seg_min.update(3, 12);
    EXPECT_EQ(seg_min.query(0, 5), 3);

    // Fenwick tree point recovery and lower_bound_prefix
    mt::fenwick_tree<int> ft{2, 5, 3, 4};
    EXPECT_EQ(ft.at(1), 5);
    EXPECT_EQ(ft.lower_bound_prefix(7), 1u);  // prefix [0..1] = 2+5 = 7
    EXPECT_EQ(ft.lower_bound_prefix(8), 2u);  // prefix [0..2] = 10 >= 8

    // Weighted graph Kruskal overload and disconnected components
    mt::weighted_graph<int> disconnected(4);
    disconnected.add_undirected_edge(0, 1, 3);
    disconnected.add_undirected_edge(2, 3, 5);
    auto forest = mt::kruskal_mst(disconnected);
    EXPECT_FALSE(forest.connected);
    EXPECT_EQ(forest.components, 2u);
    EXPECT_EQ(forest.edges.size(), 2u);
    EXPECT_EQ(forest.total_weight, 8);

    // Dijkstra negative weight and invalid source error handling via std::expected
    mt::weighted_graph<int> neg(2);
    neg.add_edge(0, 1, -2);
    auto neg_res = mt::dijkstra(neg, 0);
    ASSERT_FALSE(neg_res.has_value());
    EXPECT_EQ(neg_res.error(), mt::graph_error::negative_edge_weight);
    auto bad_src = mt::dijkstra(neg, 99);
    ASSERT_FALSE(bad_src.has_value());
    EXPECT_EQ(bad_src.error(), mt::graph_error::invalid_source_vertex);

    // Stable LSD radix_sort with struct projection
    struct Item {
        int key;
        int id;
    };
    std::vector<Item> items{{5, 0}, {-2, 1}, {5, 2}, {-2, 3}, {0, 4}};
    mt::radix_sort(items, &Item::key);
    ASSERT_EQ(items.size(), 5u);
    EXPECT_EQ(items[0].key, -2);
    EXPECT_EQ(items[0].id, 1);
    EXPECT_EQ(items[1].key, -2);
    EXPECT_EQ(items[1].id, 3);
    EXPECT_EQ(items[2].key, 0);
    EXPECT_EQ(items[3].key, 5);
    EXPECT_EQ(items[3].id, 0);
    EXPECT_EQ(items[4].key, 5);
    EXPECT_EQ(items[4].id, 2);

    // Quickselect with duplicates and empty k-way merge runs
    std::vector<int> dups{4, 1, 4, 2, 4, 3, 1};
    auto mid = mt::quickselect_n(dups.begin(), dups.size(), 3);
    EXPECT_EQ(*mid, 3);

    std::vector<std::vector<int>> sparse_runs{{}, {2, 6}, {}, {1, 5}};
    EXPECT_EQ(mt::k_way_merge(sparse_runs), (std::vector<int>{1, 2, 5, 6}));

    // Radix trie overwrite + non-matching prefix + Bloom clear
    mt::radix_trie<int> rt;
    EXPECT_TRUE(rt.insert("stlpp", 10));
    EXPECT_FALSE(rt.insert("stlpp", 20));
    ASSERT_NE(rt.find("stlpp"), nullptr);
    EXPECT_EQ(*rt.find("stlpp"), 20);
    EXPECT_TRUE(rt.starts_with_prefix("zzz").empty());

    auto bf = mt::bloom_filter<std::string>::with_rate(32, 0.01);
    bf.insert("alpha");
    EXPECT_TRUE(bf.possibly_contains("alpha"));
    bf.clear();
    EXPECT_EQ(bf.set_bits_count(), 0u);
    EXPECT_FALSE(bf.possibly_contains("alpha"));
}

} // namespace
