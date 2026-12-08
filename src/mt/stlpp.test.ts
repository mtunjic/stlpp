import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BinaryCounter,
  circular,
  connectionPoint,
  exclusiveScan,
  extendedGcd,
  fold,
  gather,
  kmpMatches,
  nextCombination,
  nextPermutation,
  partitionStable,
  power,
  reduceBalanced,
  scan,
  slide,
  steinGcd,
  transformationDistance,
} from './algorithms';
import { DisjointSet, DynamicPQueue, RingBuffer, Rope, Tape, Zipper } from './containers';
import {
  DEFAULT_ORBIT_MAP,
  fibModPower,
  runAdaptiveSortDemo,
  runBTreeDemo,
  runCombinationsDemo,
  runComponentsDemo,
  runDijkstraDemo,
  runOrbitDemo,
  runQuadtreeDemo,
  runTextPipelineDemo,
} from './demos';

test('power computes semigroup exponentiation and matrix Fibonacci accurately', () => {
  assert.equal(power(2, 10, (a, b) => a * b, 1), 1024);
  assert.equal(power(3, 5, (a, b) => a + b, 0), 15);
  assert.equal(power(2, 0, (a, b) => a * b, 1), 1);
  assert.equal(fibModPower(10), 55n);
  assert.equal(fibModPower(30), 832040n);
  assert.equal(fibModPower(1_000_000), 918091266n);
});

test('scan, exclusiveScan, fold, and binaryCounter agree on associative addition', () => {
  const xs = [1, 2, 3, 4];
  assert.deepEqual(scan(xs, (a, b) => a + b), [1, 3, 6, 10]);
  assert.deepEqual(exclusiveScan([1, 2, 3], 0, (a, b) => a + b), [0, 1, 3]);
  assert.equal(fold(xs, 0, (a, b) => a + b), 10);
  assert.equal(reduceBalanced(xs, (a, b) => a + b, 0), 10);

  const counter = new BinaryCounter<number>((a, b) => a + b, 0);
  for (const x of [10, 20, 30, 40, 50]) counter.add(x);
  assert.equal(counter.reduce(), 150);
});

test('orbit forensics recovers exact stem and cycle length on EoP rho map', () => {
  const f = (x: number) => DEFAULT_ORBIT_MAP[x];
  const entry = connectionPoint(0, f);
  assert.equal(entry, 3);
  assert.equal(transformationDistance(0, entry, f), 3);
  assert.equal(transformationDistance(f(entry), entry, f) + 1, 4);
  assert.equal(circular(0, f), false);

  const demo = runOrbitDemo(0, 'eop');
  assert.deepEqual(demo.stemNodes, [0, 1, 2]);
  assert.deepEqual(demo.cycleNodes, [3, 7, 10, 12]);
});

test('kmpMatches finds overlapping occurrences', () => {
  assert.deepEqual(kmpMatches('ababcababa', 'aba'), [0, 5, 7]);
  assert.deepEqual(kmpMatches('AAAA', 'AA'), [0, 1, 2]);
});

test('gather, slide, and partitionStable preserve relative order', () => {
  const a = [9, 0, 1, 4, 4, 0, 7, 7, 8, 0];
  const [lo, hi] = gather(a, 4, (x) => x < 2);
  assert.deepEqual(a.slice(lo, hi), [0, 1, 0, 0]);
  assert.equal(lo, 2);
  assert.equal(hi, 6);

  const w = [0, 1, 2, 3, 4, 5];
  const [s0, s1] = slide(w, 1, 3, 5);
  assert.deepEqual(w.slice(s0, s1), [1, 2]);
  assert.deepEqual(w, [0, 3, 4, 1, 2, 5]);

  const p = [1, 2, 3, 4, 5, 6];
  const mid = partitionStable(p, (x) => x % 2 === 0);
  assert.equal(mid, 3);
  assert.deepEqual(p, [2, 4, 6, 1, 3, 5]);
});

test('nextCombination walks C(6,3)=20 and nextPermutation walks P(3,3)=6', () => {
  const comboDemo = runCombinationsDemo(3);
  assert.equal(comboDemo.combinations.length, 20);
  assert.equal(comboDemo.restoredAfterCombos, true);
  assert.equal(comboDemo.permutations.length, 6);
  assert.equal(comboDemo.restoredAfterPerms, true);

  const c = [1, 2, 3, 4];
  assert.equal(nextCombination(c, 2), true);
  assert.deepEqual(c, [1, 3, 2, 4]);

  const p = [1, 2, 3];
  assert.equal(nextPermutation(p), true);
  assert.deepEqual(p, [1, 3, 2]);
});

test('steinGcd and extendedGcd satisfy Bezout identity', () => {
  assert.equal(steinGcd(48, 18), 6);
  const { g, x, y } = extendedGcd(30, 12);
  assert.equal(g, 6);
  assert.equal(30 * x + 12 * y, g);
});

test('Tape grows dynamically, RingBuffer refuses when full, Zipper edits locally, Rope concats', () => {
  const tape = new Tape([1, 2, 3], () => 0);
  tape.right();
  tape.write(9);
  assert.deepEqual(tape.cells(), [1, 9, 3]);
  tape.left();
  tape.left();
  assert.equal(tape.read(), 0);
  assert.deepEqual(tape.cells(), [0, 1, 9, 3]);

  const rb = new RingBuffer<number>(2);
  assert.equal(rb.tryPush(1), true);
  assert.equal(rb.tryPush(2), true);
  assert.equal(rb.tryPush(3), false);
  assert.equal(rb.tryPop(), 1);
  assert.equal(rb.tryPush(3), true);
  assert.equal(rb.tryPop(), 2);
  assert.equal(rb.tryPop(), 3);

  const z = new Zipper([1, 2, 3]);
  assert.equal(z.focus(), 1);
  z.moveRight();
  z.insertRight(9);
  assert.deepEqual(z.toArray(), [1, 2, 9, 3]);

  const phrase = Rope.concat(new Rope('hello '), new Rope('world'));
  assert.equal(phrase.toString(), 'hello world');
  assert.equal(phrase.at(6), 'w');
});

test('DisjointSet, Quadtree, DynamicPQueue Dijkstra, BTree, AdaptiveSort, and TextPipeline match expected invariants', () => {
  const dsu = new DisjointSet(4);
  dsu.unite(0, 1);
  assert.equal(dsu.connected(0, 1), true);
  assert.equal(dsu.connected(0, 2), false);
  assert.equal(dsu.components(), 3);

  const qt = runQuadtreeDemo();
  assert.equal(qt.countsMatch, true);
  assert.equal(qt.refinedMatchesBrute, true);

  const dij = runDijkstraDemo();
  assert.deepEqual(dij.distances, [0, 1, 2, 3]);
  assert.deepEqual(dij.paths[3], ['HQ', 'Gate', 'Dock', 'Yard']);
  assert.ok(dij.decreaseKeys >= 4);

  const bt = runBTreeDemo();
  assert.equal(bt.trees[0].result, 12);
  assert.equal(bt.isoAB, true);
  assert.equal(bt.eqAB, false);
  assert.equal(bt.isoAC, false);

  const adaptive = runAdaptiveSortDemo(256);
  assert.equal(adaptive.tiny.isSorted, true);
  assert.equal(adaptive.fat.isSorted, true);
  assert.ok(adaptive.fat.moves < adaptive.tiny.moves);

  const textRes = runTextPipelineDemo();
  assert.equal(textRes.roundTripOk, true);
  assert.equal(textRes.headings.length, 2);
  assert.equal(textRes.errors.length, 2);

  const compRes = runComponentsDemo();
  assert.ok(compRes.componentCount >= 1 && compRes.componentCount <= 64);

  const pq = new DynamicPQueue<number>();
  const h1 = pq.push(10);
  pq.push(5);
  pq.update(h1, 1);
  assert.equal(pq.top(), 1);
});
