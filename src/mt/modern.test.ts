import test from 'node:test';
import assert from 'node:assert/strict';

import { HTable, Rope } from './containers';
import {
  BloomFilter,
  CSRGraph,
  FenwickTree,
  GRAPH_PRESETS,
  LRUCache,
  RadixTrie,
  SegmentTree,
  SparseTable,
  WeightedGraph,
  bfsGraph,
  buildPresetGraph,
  dijkstraGraph,
  editDistance,
  gallopLowerBound,
  getMonoidConfig,
  kWayMerge,
  kruskalMst,
  quickselectN,
  radixSort,
  radixSortWithPasses,
  reservoirSample,
  setDifference,
  setSymmetricDifference,
  sieveOfEratosthenes,
  tarjanScc,
  topologicalSortGraph,
} from './modern';

test('AVL Rope stays height-balanced under skewed right concatenations and traces atWithPath', () => {
  let r = new Rope();
  const chunks = ['alpha-', 'beta-', 'gamma-', 'delta-', 'epsilon-', 'zeta-', 'eta-', 'theta'];
  for (const c of chunks) {
    r = Rope.concat(r, new Rope(c));
    assert.equal(r.isBalanced(), true);
  }
  const full = chunks.join('');
  assert.equal(r.toString(), full);
  assert.equal(r.size(), full.length);
  assert.ok(r.depth() <= 5, `Expected AVL depth <= 5 for 8 leaves, got ${r.depth()}`);

  for (let i = 0; i < full.length; i++) {
    const res = r.atWithPath(i);
    assert.equal(res.char, full[i]);
    assert.ok(res.pathIds.length >= 1);
  }
});

test('Open-addressing HTable handles tombstones, linear probing, and tombstone-purging rehash', () => {
  const ht = new HTable<number>(8);
  const keys = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'];
  keys.forEach((k, i) => {
    const res = ht.insertOrAssign(k, i * 10);
    assert.equal(res.action, 'insert');
  });
  assert.equal(ht.size(), 5);

  const upd = ht.insertOrAssign('gamma', 999);
  assert.equal(upd.action, 'update');
  assert.equal(ht.find('gamma'), 999);

  const er = ht.eraseWithProbe('beta');
  assert.equal(er.action, 'erase');
  assert.equal(ht.find('beta'), undefined);
  assert.equal(ht.size(), 4);
  assert.equal(ht.tombstones(), 1);

  // Rehash purges all tombstones while preserving live keys
  ht.rehash(ht.capacity());
  assert.equal(ht.tombstones(), 0);
  assert.equal(ht.size(), 4);
  assert.equal(ht.find('gamma'), 999);
  assert.equal(ht.find('epsilon'), 40);
});

test('SegmentTree, FenwickTree, and SparseTable agree on all subranges and point updates', () => {
  const data = [12, 4, 18, 7, 3, 21, 9, 15, 6];
  const sumCfg = getMonoidConfig('sum');
  const minCfg = getMonoidConfig('min');
  const gcdCfg = getMonoidConfig('gcd');

  const segSum = new SegmentTree(data, sumCfg.op, sumCfg.identity);
  const bit = new FenwickTree(data);
  const spMin = new SparseTable(data, minCfg.op);
  const spGcd = new SparseTable(data, gcdCfg.op);
  const segGcd = new SegmentTree(data, gcdCfg.op, gcdCfg.identity);

  for (let l = 0; l < data.length; l++) {
    for (let r = l + 1; r <= data.length; r++) {
      const slice = data.slice(l, r);
      const expectedSum = slice.reduce((a, b) => a + b, 0);
      const expectedMin = Math.min(...slice);
      assert.equal(segSum.query(l, r), expectedSum);
      assert.equal(bit.rangeQuery(l, r), expectedSum);
      assert.equal(spMin.query(l, r), expectedMin);
      assert.equal(spGcd.query(l, r), segGcd.query(l, r));
    }
  }

  segSum.update(4, 30);
  bit.add(4, 27);
  assert.equal(segSum.query(2, 7), bit.rangeQuery(2, 7));
});

test('WeightedGraph and CSRGraph produce identical BFS, TopoSort, Dijkstra, and Tarjan SCC results', () => {
  const dagPreset = GRAPH_PRESETS.find((p) => p.id === 'dag')!;
  const { weighted, csr } = buildPresetGraph(dagPreset);

  assert.deepEqual(bfsGraph(weighted, 0).distance, bfsGraph(csr, 0).distance);

  const topoW = topologicalSortGraph(weighted);
  const topoC = topologicalSortGraph(csr);
  assert.equal(topoW.ok, true);
  assert.equal(topoC.ok, true);
  if (topoW.ok && topoC.ok) {
    assert.deepEqual(topoW.order, topoC.order);
    assert.equal(topoW.order.length, dagPreset.nodes.length);
  }

  const dW = dijkstraGraph(weighted, 0);
  const dC = dijkstraGraph(csr, 0);
  assert.equal(dW.ok, true);
  assert.equal(dC.ok, true);
  if (dW.ok && dC.ok) {
    assert.deepEqual(dW.distance, dC.distance);
    assert.equal(dW.distance[5], 4); // 0->2 (1) -> 4 (2) -> 5 (1) = 4
  }

  const cyclicPreset = GRAPH_PRESETS.find((p) => p.id === 'cyclic')!;
  const cyclicG = buildPresetGraph(cyclicPreset).csr;
  const cyclicTopo = topologicalSortGraph(cyclicG);
  assert.equal(cyclicTopo.ok, false);
  if (!cyclicTopo.ok) {
    assert.equal(cyclicTopo.error, 'cycle_detected');
  }

  const sccPreset = GRAPH_PRESETS.find((p) => p.id === 'scc')!;
  const sccRes = tarjanScc(buildPresetGraph(sccPreset).weighted);
  assert.equal(sccRes.components.length, 3);

  const netPreset = GRAPH_PRESETS.find((p) => p.id === 'network')!;
  const mst = kruskalMst(netPreset.nodes.length, netPreset.edges);
  assert.equal(mst.connected, true);
  assert.equal(mst.edges.length, netPreset.nodes.length - 1);
  assert.equal(mst.totalWeight, 11); // 1 + 2 + 2 + 3 + 3
});

test('LSD radixSort matches comparison sort on signed negative/positive integers', () => {
  const nums = [42, -17, 0, 1024, -500, 7, -1, 42, -17, 65536, -65536];
  const expected = [...nums].sort((a, b) => a - b);
  const { sorted, passes } = radixSortWithPasses(nums);
  assert.deepEqual(sorted, expected);
  assert.equal(passes.length, 4);
  assert.deepEqual(radixSort([]), []);
});

test('EoP extras: set_difference, set_symmetric_difference, k_way_merge, quickselect_n, sieve, gallop, reservoir, edit_distance', () => {
  const a = [1, 2, 4, 6, 8];
  const b = [2, 3, 6, 9];
  assert.deepEqual(setDifference(a, b), [1, 4, 8]);
  assert.deepEqual(setSymmetricDifference(a, b), [1, 3, 4, 8, 9]);

  const merged = kWayMerge([[1, 7, 10], [2, 5, 9], [3, 4, 8, 12]]);
  assert.deepEqual(merged, [1, 2, 3, 4, 5, 7, 8, 9, 10, 12]);

  const sel = quickselectN([9, 1, 8, 3, 7, 2, 6, 4, 5], 4);
  assert.equal(sel.value, 5);

  assert.deepEqual(sieveOfEratosthenes(30), [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);

  const lb = gallopLowerBound(merged, 8);
  assert.equal(merged[lb.index], 8);
  assert.ok(lb.probes > 0);

  const sample = reservoirSample(merged, 4, 1337);
  assert.equal(sample.length, 4);

  assert.equal(editDistance([...'kitten'], [...'sitting']), 3);
});

test('RadixTrie, BloomFilter, and LRUCache satisfy core invariants', () => {
  const trie = new RadixTrie<number>();
  trie.insert('radix', 1);
  trie.insert('range', 2);
  trie.insert('random', 3);
  trie.insert('rope', 4);
  assert.equal(trie.size(), 4);
  assert.equal(trie.contains('radix'), true);
  assert.equal(trie.contains('rad'), false);

  const matches = trie.startsWithPrefix('ra');
  assert.deepEqual(
    matches.map((m) => m.key),
    ['radix', 'random', 'range'],
  );

  assert.equal(trie.erase('random'), true);
  assert.equal(trie.contains('random'), false);
  assert.equal(trie.size(), 3);

  const bf = new BloomFilter(128, 3);
  const words = ['segment', 'fenwick', 'sparse', 'kruskal', 'tarjan'];
  for (const w of words) bf.insert(w);
  for (const w of words) {
    assert.equal(bf.possiblyContains(w).result, true);
  }
  assert.ok(bf.setBitsCount() > 0);
  assert.ok(bf.estimatedFalsePositiveRate() < 0.15);

  const cache = new LRUCache<string, number>(2);
  assert.equal(cache.put('a', 1).evicted, undefined);
  assert.equal(cache.put('b', 2).evicted, undefined);
  assert.equal(cache.get('a'), 1); // 'a' becomes MRU, 'b' is LRU
  const ev = cache.put('c', 3);
  assert.deepEqual(ev.evicted, ['b', 2]);
  assert.equal(cache.contains('b'), false);
  assert.equal(cache.evictions(), 1);
  assert.deepEqual(
    cache.entriesMRU().map(([k]) => k),
    ['c', 'a'],
  );
});

test('CSRGraph matches WeightedGraph edge counts and slices', () => {
  const wg = new WeightedGraph(4);
  wg.addEdge(0, 1, 5);
  wg.addEdge(0, 2, 3);
  wg.addEdge(2, 3, 7);
  const csr = CSRGraph.fromWeighted(wg);
  assert.equal(csr.size(), 4);
  assert.equal(csr.edgeCount(), 3);
  assert.deepEqual(csr.neighbors(0), [1, 2]);
  assert.deepEqual(csr.neighbors(1), []);
  assert.deepEqual(csr.weightedNeighbors(2), [{ to: 3, weight: 7 }]);
});
