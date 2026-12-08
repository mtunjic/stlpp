export interface BenchmarkEntry {
  name: string;
  shortName: string;
  cpuTimeNs: number;
  realTimeNs: number;
  iterations: number;
  itemsPerSecond: number;
  category: 'stlpp' | 'std';
}

/**
 * Exact Google Benchmark dataset recorded in bench/history.json (2026-08-19, MAKINA).
 */
export const BENCHMARK_RUN = {
  id: '2026-08-19',
  date: '2026-08-19T09:22:01+02:00',
  hostName: 'MAKINA',
  numCpus: 20,
  mhzPerCpu: 3878,
  buildType: 'debug',
  n: 1024,
  entries: [
    {
      name: 'BM_StdAccumulate_Plus/1024',
      shortName: 'std::accumulate (+)',
      cpuTimeNs: 523.158,
      realTimeNs: 619.784,
      iterations: 298667,
      itemsPerSecond: 1957344051.2,
      category: 'std' as const,
    },
    {
      name: 'BM_Reduce_Sum/1024',
      shortName: 'mt::reduce (+)',
      cpuTimeNs: 1167.762,
      realTimeNs: 1332.053,
      iterations: 133803,
      itemsPerSecond: 876891340.8,
      category: 'stlpp' as const,
    },
    {
      name: 'BM_Map_Double/1024',
      shortName: 'mt::map (×2)',
      cpuTimeNs: 3487.723,
      realTimeNs: 4094.924,
      iterations: 44800,
      itemsPerSecond: 293601280.0,
      category: 'stlpp' as const,
    },
    {
      name: 'BM_Fold_Sum/1024',
      shortName: 'mt::fold (+)',
      cpuTimeNs: 4185.268,
      realTimeNs: 4179.373,
      iterations: 44800,
      itemsPerSecond: 244667733.33,
      category: 'stlpp' as const,
    },
    {
      name: 'BM_BinaryCounter_PlusReduce/1024',
      shortName: 'mt::binary_counter',
      cpuTimeNs: 6422.593,
      realTimeNs: 6720.283,
      iterations: 26761,
      itemsPerSecond: 159437172.36,
      category: 'stlpp' as const,
    },
    {
      name: 'BM_Scan_Plus/1024',
      shortName: 'mt::scan (+)',
      cpuTimeNs: 7847.377,
      realTimeNs: 8751.417,
      iterations: 17920,
      itemsPerSecond: 130489457.78,
      category: 'stlpp' as const,
    },
  ] satisfies BenchmarkEntry[],
};

export interface HeaderCatalogItem {
  module: 'algorithms' | 'containers' | 'iterators' | 'extensions';
  header: string;
  symbols: string[];
  summary: string;
  cppExample: string;
}

export const HEADER_CATALOG: readonly HeaderCatalogItem[] = [
  {
    module: 'algorithms',
    header: 'algorithms/power.h',
    symbols: ['mt::power'],
    summary: 'Semigroup binary exponentiation — O(log n) associative applications without iterators.',
    cppExample: 'mt::power(2, 10, std::multiplies<int>{}); // 1024',
  },
  {
    module: 'algorithms',
    header: 'algorithms/scan.h',
    symbols: ['mt::scan', 'mt::exclusive_scan'],
    summary: 'Inclusive and exclusive prefix scans over counted or full ranges.',
    cppExample: 'auto prefix = mt::scan(v, mt::plus<int>{}); // {1, 3, 6, 10}',
  },
  {
    module: 'algorithms',
    header: 'algorithms/reduce.h',
    symbols: ['mt::fold', 'mt::reduce', 'mt::reduce_balanced'],
    summary: 'Left-associated fold, parallel CPU reduce above cutoff, and balanced binary-counter reduction.',
    cppExample: 'int total = mt::fold(v, 0, mt::plus<int>{}); // 10',
  },
  {
    module: 'algorithms',
    header: 'algorithms/binary_counter.h',
    symbols: ['mt::binary_counter'],
    summary: 'Stepanov’s log-depth power-of-two slot accumulator for associative operations.',
    cppExample: 'mt::binary_counter<int, std::plus<int>> c(std::plus<int>{}, 0);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/orbit.h',
    symbols: ['mt::collision_point', 'mt::connection_point', 'mt::transformation_distance', 'mt::circular'],
    summary: 'EoP ch. 2 functional orbit forensics (stem μ and cycle λ) in O(1) memory.',
    cppExample: 'int entry = mt::connection_point(start, f);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/partition.h',
    symbols: ['mt::gather', 'mt::partition_stable', 'mt::partition_point_n', 'mt::stable_partition_position'],
    summary: 'Stable clustering around a pivot, counted partition point, and position-predicate partitioning.',
    cppExample: 'auto [lo, hi] = mt::gather(a.begin(), a.end(), mid, pred);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/rotate.h',
    symbols: ['mt::slide', 'mt::shift_by'],
    summary: 'Window sliding and signed bidirectional range rotation.',
    cppExample: 'auto [lo, hi] = mt::slide(w.begin() + 1, w.begin() + 3, w.begin() + 5);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/matches.h',
    symbols: ['mt::matches'],
    summary: 'Knuth-Morris-Pratt overlapping pattern match offset finder.',
    cppExample: 'mt::matches("ababcababa", "aba"); // {0, 5, 7}',
  },
  {
    module: 'algorithms',
    header: 'algorithms/combination.h',
    symbols: ['mt::next_combination', 'mt::next_permutation'],
    summary: 'In-place k-combination and permutation generators with sorted partition invariants.',
    cppExample: 'mt::next_combination(v.begin(), v.begin() + k, v.end());',
  },
  {
    module: 'algorithms',
    header: 'algorithms/gcd.h',
    symbols: ['mt::stein_gcd', 'mt::extended_gcd'],
    summary: 'Binary Stein GCD and Bézout extended Euclidean solver.',
    cppExample: 'auto [g, x, y] = mt::extended_gcd(30, 12); // 30x + 12y == 6',
  },
  {
    module: 'algorithms',
    header: 'algorithms/sort.h',
    symbols: ['mt::sort_n_adaptive', 'mt::binary_insertion_sort_n', 'mt::sort_sums'],
    summary: 'Buffer-adaptive counted merge sort and insertion primitives.',
    cppExample: 'mt::sort_n_adaptive(data.begin(), n, buf.begin(), n_buf, less);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/bifurcate.h',
    symbols: ['mt::traverse_nonempty', 'mt::weight', 'mt::height', 'mt::bifurcate_isomorphic', 'mt::bifurcate_equal'],
    summary: 'EoP ch. 7 coordinate tree traversals, shape isomorphism, and value equality.',
    cppExample: 'mt::bifurcate_isomorphic(a.root(), b.root());',
  },
  {
    module: 'containers',
    header: 'containers/tape.h',
    symbols: ['mt::tape'],
    summary: 'Turing tape backed by deque with auto-growing left/right head steps and begin/end.',
    cppExample: 'mt::tape<int> t{1, 2, 3}; t.right(); t.write(9);',
  },
  {
    module: 'containers',
    header: 'containers/rope.h',
    symbols: ['mt::rope', 'mt::concat'],
    summary: 'Structural concatenation tree for large documents without O(n) copy per append.',
    cppExample: 'auto phrase = mt::concat(mt::rope{"hello "}, mt::rope{"world"});',
  },
  {
    module: 'containers',
    header: 'containers/zipper.h',
    symbols: ['mt::zipper'],
    summary: 'Huet focus cursor supporting O(1) local move, insert, edit, and erase.',
    cppExample: 'mt::zipper<int> z{std::vector{1, 2, 3}}; z.move_right(); z.insert_right(9);',
  },
  {
    module: 'containers',
    header: 'containers/ring_buffer.h',
    symbols: ['mt::ring_buffer'],
    summary: 'Fixed-capacity wrap-around queue; try_push refuses when full (no silent overwrite).',
    cppExample: 'mt::ring_buffer<int> r(2); r.try_push(1); r.try_pop();',
  },
  {
    module: 'containers',
    header: 'containers/disjoint_set.h',
    symbols: ['mt::disjoint_set'],
    summary: 'Path-compressed union-find tracking connectivity and component sizes in ~α(n).',
    cppExample: 'mt::disjoint_set ds(4); ds.unite(0, 1); ds.connected(0, 1);',
  },
  {
    module: 'containers',
    header: 'containers/quadtree.h',
    symbols: ['mt::quadtree', 'mt::rect_2d', 'mt::point_2d'],
    summary: '2D spatial subdivision tree for rectangular range queries and nearest search.',
    cppExample: 'mt::quadtree q({0, 0, 100, 100}); q.insert({10, 10});',
  },
  {
    module: 'containers',
    header: 'containers/dynamic_pqueue.h',
    symbols: ['mt::dynamic_pqueue'],
    summary: 'Handle-stable binary heap supporting O(log n) decrease-key update() for Dijkstra.',
    cppExample: 'auto h = pq.push(5); pq.update(h, 1); pq.top(); // 1',
  },
  {
    module: 'iterators',
    header: 'iterators/numeric_iterator.h',
    symbols: ['mt::numeric_iterator', 'mt::numeric_range'],
    summary: 'Zero-allocation lazy integer sequence iterator.',
    cppExample: 'for (int x : mt::numeric_range(0, 200)) {}',
  },
  {
    module: 'iterators',
    header: 'iterators/filter_iterator.h',
    symbols: ['mt::filter'],
    summary: 'Lazy predicate-filtering range adaptor over any forward sequence.',
    cppExample: 'for (int x : mt::filter(v, [](int n) { return n % 2 == 0; })) {}',
  },
  {
    module: 'iterators',
    header: 'iterators/window_iterator.h',
    symbols: ['mt::windows', 'mt::chunks'],
    summary: 'Overlapping sliding windows and non-overlapping fixed chunks.',
    cppExample: 'for (auto w : mt::windows(odds, 5)) { mt::fold(w, 0, std::plus<>{}); }',
  },
  {
    module: 'algorithms',
    header: 'algorithms/concepts.h',
    symbols: ['Monoid_operation', 'Group_operation', 'Idempotent_operation', 'Radix_key', 'Adjacency_graph', 'Weighted_graph'],
    summary: 'C++23 algebraic and structural concepts constraining monoid range trees, radix sort, and graph ops.',
    cppExample: 'static_assert(mt::Monoid_operation<std::plus<int>, int>);',
  },
  {
    module: 'algorithms',
    header: 'algorithms/radix_sort.h',
    symbols: ['mt::radix_sort'],
    summary: 'O(n) constexpr 8-bit LSD radix sort constrained on Radix_key (signed/unsigned ints, IEEE-754 floats, projections).',
    cppExample: 'mt::radix_sort(nums); // handles negative ints & doubles stably',
  },
  {
    module: 'algorithms',
    header: 'algorithms/graph_ops.h',
    symbols: ['mt::bfs', 'mt::topological_sort', 'mt::dijkstra', 'mt::kruskal_mst', 'mt::tarjan_scc'],
    summary: 'Generic C++23 graph algorithms returning std::expected diagnostics over graph, weighted_graph, and csr_graph.',
    cppExample: 'auto order = mt::topological_sort(csr); // std::expected<vector, graph_error>',
  },
  {
    module: 'algorithms',
    header: 'algorithms/eop_extras.h',
    symbols: ['mt::set_difference', 'mt::set_symmetric_difference', 'mt::k_way_merge', 'mt::quickselect_n', 'mt::sieve_of_eratosthenes', 'mt::gallop_lower_bound', 'mt::reservoir_sample', 'mt::edit_distance'],
    summary: 'Missing EoP set algebra, 3-way Dutch quickselect, odd-only prime sieve, exponential search, and Levenshtein distance.',
    cppExample: 'auto primes = mt::sieve_of_eratosthenes(100);',
  },
  {
    module: 'containers',
    header: 'containers/graph.h',
    symbols: ['mt::graph', 'mt::weighted_graph', 'mt::csr_graph', 'mt::weighted_edge'],
    summary: 'Unweighted adjacency list, weighted_graph<W>, and cache-dense immutable csr_graph<W> with std::span slices.',
    cppExample: 'auto csr = mt::csr_graph<double>::from_weighted(wg);',
  },
  {
    module: 'containers',
    header: 'containers/htable.h',
    symbols: ['mt::htable'],
    summary: 'Open-addressing linear-probing hash table with power-of-two bitmask slots and tombstone-purging rehash.',
    cppExample: 'mt::htable<std::string, int> ht; ht.insert_or_assign("radix", 256);',
  },
  {
    module: 'containers',
    header: 'containers/segment_tree.h',
    symbols: ['mt::segment_tree'],
    summary: 'C++23 constexpr iterative bottom-up segment tree parameterized over any Monoid_operation.',
    cppExample: 'mt::segment_tree<int> st{2, 4, 6, 8}; st.query(1, 4); // 18',
  },
  {
    module: 'containers',
    header: 'containers/fenwick_tree.h',
    symbols: ['mt::fenwick_tree'],
    summary: 'C++23 constexpr Binary Indexed Tree supporting O(log n) prefix/range queries over Group_operation.',
    cppExample: 'mt::fenwick_tree<int> ft{1, 3, 5, 7}; ft.range_query(1, 4); // 15',
  },
  {
    module: 'containers',
    header: 'containers/sparse_table.h',
    symbols: ['mt::sparse_table'],
    summary: 'C++23 constexpr static Sparse Table using std::bit_width for O(1) Idempotent_operation queries.',
    cppExample: 'mt::sparse_table<int, min_op> sp{9, 4, 7, 2}; sp.query(0, 4); // 2',
  },
  {
    module: 'containers',
    header: 'containers/radix_trie.h',
    symbols: ['mt::radix_trie'],
    summary: 'Compressed Patricia prefix tree with longest-common-prefix edge splitting and starts_with_prefix autocomplete.',
    cppExample: 'mt::radix_trie<int> t; t.insert("radix", 1); t.starts_with_prefix("ra");',
  },
  {
    module: 'containers',
    header: 'containers/bloom_filter.h',
    symbols: ['mt::bloom_filter'],
    summary: 'Packed 64-bit probabilistic membership filter using Kirsch-Mitzenmacher double hashing and std::popcount.',
    cppExample: 'auto bf = mt::bloom_filter<std::string>::with_rate(1000, 0.01);',
  },
  {
    module: 'containers',
    header: 'containers/lru_cache.h',
    symbols: ['mt::lru_cache'],
    summary: 'O(1) recency-ordered cache returning evicted entries on overflow and tracking hit/miss/eviction metrics.',
    cppExample: 'mt::lru_cache<std::string, int> c(64); c.put("a", 1);',
  },
  {
    module: 'extensions',
    header: 'extensions/string_ext.h',
    symbols: ['mt::trim_right_if', 'mt::sanitize', 'mt::is_palindrome', 'mt::to_title'],
    summary: 'In-place and _copy string utilities, predicates, and sanitizers.',
    cppExample: 'mt::sanitize_copy("Hello, 12!"); // "hello12"',
  },
  {
    module: 'extensions',
    header: 'extensions/vector_ext.h',
    symbols: ['mt::keep_if', 'mt::distinct', 'mt::fast_erase', 'mt::delete_if'],
    summary: 'Ergonomic in-place vector filtering, deduplication, and O(1) swap-erase.',
    cppExample: 'mt::keep_if(v, mt::less_than<int>{8}); mt::distinct(v);',
  },
];
