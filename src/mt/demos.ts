import {
  BinaryCounter,
  circular,
  collisionPoint,
  connectionPoint,
  fold,
  gather,
  groupBy,
  kmpMatches,
  lines,
  nextCombination,
  nextPermutation,
  partitionStable,
  power,
  reduceBalanced,
  scan,
  slide,
  sortNAdaptiveInstrumented,
  startsWith,
  transformationDistance,
  unlines,
  unwords,
  words,
} from './algorithms';
import {
  BTreeNode,
  DisjointSet,
  DynamicPQueue,
  Point2D,
  Quadtree,
  Rect2D,
  Rope,
  Zipper,
  bifurcateEqual,
  bifurcateIsomorphic,
  btreeHeight,
  btreeWeight,
  rectContains,
  traverseNonempty,
} from './containers';

export type DemoKey =
  | 'orbit'
  | 'fibpower'
  | 'hotspots'
  | 'btree'
  | 'rope'
  | 'parallel'
  | 'cards'
  | 'components'
  | 'pipeline'
  | 'adaptive'
  | 'quadtree'
  | 'dijkstra'
  | 'text'
  | 'combo'
  | 'graph_ops'
  | 'monoid_range'
  | 'radix_sort'
  | 'eop_extras';

export interface DemoMeta {
  key: DemoKey;
  index: number;
  title: string;
  blurb: string;
  category: 'Algorithms' | 'Containers' | 'Graphs' | 'Iterators' | 'Hybrid';
  headers: string[];
}

export const DEMO_LIST: readonly DemoMeta[] = [
  {
    key: 'orbit',
    index: 1,
    title: 'Orbit forensics (ρ-structure)',
    blurb: 'Floyd collision + connection_point on a functional map — stem & cycle lengths.',
    category: 'Algorithms',
    headers: ['algorithms/orbit.h'],
  },
  {
    key: 'fibpower',
    index: 2,
    title: 'Fibonacci via matrix power',
    blurb: 'O(log n) F_n using mt::power on an associative 2×2 matrix monoid.',
    category: 'Algorithms',
    headers: ['algorithms/power.h'],
  },
  {
    key: 'hotspots',
    index: 3,
    title: 'Pattern hotspots pipeline',
    blurb: 'KMP matches → prefix scan → window scores → sorted density hotspots.',
    category: 'Algorithms',
    headers: ['algorithms/matches.h', 'algorithms/scan.h', 'algorithms/psort.h'],
  },
  {
    key: 'btree',
    index: 4,
    title: 'Bifurcate expression trees',
    blurb: 'Build and evaluate binary expr trees; demonstrate isomorphic ≠ equal.',
    category: 'Containers',
    headers: ['containers/btree.h', 'algorithms/bifurcate.h'],
  },
  {
    key: 'rope',
    index: 5,
    title: 'Rope + zipper edit buffer',
    blurb: 'Persistent AVL-balanced concat vs string rebuild; Huet zipper focus editing.',
    category: 'Containers',
    headers: ['containers/rope.h', 'containers/zipper.h'],
  },
  {
    key: 'parallel',
    index: 6,
    title: 'Fold vs balanced reduce',
    blurb: 'Compare left-associated fold, binary-counter reduce, and mapped transforms.',
    category: 'Hybrid',
    headers: ['algorithms/reduce.h', 'algorithms/map.h', 'algorithms/binary_counter.h'],
  },
  {
    key: 'cards',
    index: 7,
    title: 'Deck gather / slide / partition',
    blurb: 'In-place gather, slide, and partition_stable on a 52-card deck.',
    category: 'Algorithms',
    headers: ['algorithms/partition.h', 'algorithms/rotate.h'],
  },
  {
    key: 'components',
    index: 8,
    title: 'Grid connected components',
    blurb: 'Random planar grid edges + bridges tracked via mt::disjoint_set.',
    category: 'Graphs',
    headers: ['containers/disjoint_set.h', 'containers/graph.h'],
  },
  {
    key: 'pipeline',
    index: 9,
    title: 'Lazy iterator pipeline',
    blurb: 'numeric_range → filter → windows → fold without nested index arithmetic.',
    category: 'Iterators',
    headers: ['iterators/numeric_iterator.h', 'iterators/filter_iterator.h', 'iterators/window_iterator.h'],
  },
  {
    key: 'adaptive',
    index: 10,
    title: 'Adaptive sort_n buffer story',
    blurb: 'Same shuffled input, tiny vs large scratch buffer — compare moves & comps.',
    category: 'Algorithms',
    headers: ['algorithms/sort.h', 'algorithms/merge.h'],
  },
  {
    key: 'quadtree',
    index: 11,
    title: 'Quadtree range + nearest',
    blurb: '2D range query vs brute scan; expanding Chebyshev box nearest with refine.',
    category: 'Containers',
    headers: ['containers/quadtree.h'],
  },
  {
    key: 'dijkstra',
    index: 12,
    title: 'Dijkstra via dynamic_pqueue',
    blurb: 'Handle-stable decrease-key shortest paths on a directed weighted graph.',
    category: 'Graphs',
    headers: ['containers/dynamic_pqueue.h', 'containers/graph.h'],
  },
  {
    key: 'text',
    index: 13,
    title: 'Text lines / words pipeline',
    blurb: 'lines → starts_with filters → words → group_by token frequencies.',
    category: 'Algorithms',
    headers: ['algorithms/text.h', 'algorithms/starts_with.h', 'extensions/string_ext.h'],
  },
  {
    key: 'combo',
    index: 14,
    title: 'Combinations vs permutations',
    blurb: 'In-place Hinnant next_combination contrasted with next_permutation.',
    category: 'Algorithms',
    headers: ['algorithms/combination.h'],
  },
  {
    key: 'graph_ops',
    index: 15,
    title: 'Weighted & CSR graph studio',
    blurb: 'C++23 Adjacency_graph algorithms: BFS, std::expected TopoSort, Dijkstra, Kruskal MST, Tarjan SCC.',
    category: 'Graphs',
    headers: ['containers/graph.h', 'algorithms/graph_ops.h'],
  },
  {
    key: 'monoid_range',
    index: 16,
    title: 'Monoid range structures',
    blurb: 'Compare Segment Tree (Monoid), Fenwick Tree (Group), and Sparse Table (Idempotent O(1)).',
    category: 'Containers',
    headers: ['containers/segment_tree.h', 'containers/fenwick_tree.h', 'containers/sparse_table.h'],
  },
  {
    key: 'radix_sort',
    index: 17,
    title: 'O(n) LSD radix sort passes',
    blurb: '8-bit LSD radix_sort constrained on Radix_key with sign-bit encoding across 4 byte passes.',
    category: 'Hybrid',
    headers: ['algorithms/radix_sort.h', 'algorithms/concepts.h'],
  },
  {
    key: 'eop_extras',
    index: 18,
    title: 'EoP set, quickselect & sieve',
    blurb: '3-way quickselect_n, odd-only sieve_of_eratosthenes, set_difference, k_way_merge, and edit_distance.',
    category: 'Algorithms',
    headers: ['algorithms/eop_extras.h'],
  },
];

// Deterministic PRNG (Mulberry32) so every demo is reproducible and verifiable
export function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1. Orbit forensics
export interface OrbitResult {
  start: number;
  collision: number;
  connection: number;
  stemLength: number;
  cycleLength: number;
  isCircular: boolean;
  stemNodes: number[];
  cycleNodes: number[];
  transcript: string;
}

export const DEFAULT_ORBIT_MAP = [1, 2, 3, 7, 4, 5, 6, 10, 8, 9, 12, 11, 3, 13, 14, 15];

export function runOrbitDemo(start = 0, mode: 'eop' | 'modular' = 'eop', modN = 17): OrbitResult {
  const f =
    mode === 'eop'
      ? (x: number) => DEFAULT_ORBIT_MAP[((x % 16) + 16) % 16]
      : (x: number) => (x * x + 1) % Math.max(5, modN);

  const s = mode === 'eop' ? ((start % 16) + 16) % 16 : ((start % modN) + modN) % modN;
  const collide = collisionPoint(s, f);
  const connect = connectionPoint(s, f);
  const stemLength = transformationDistance(s, connect, f);
  const cycleLength = transformationDistance(f(connect), connect, f) + 1;
  const isCircular = circular(s, f);

  const stemNodes: number[] = [];
  let cur = s;
  for (let i = 0; i < stemLength; i++) {
    stemNodes.push(cur);
    cur = f(cur);
  }

  const cycleNodes: number[] = [];
  cur = connect;
  for (let i = 0; i < cycleLength; i++) {
    cycleNodes.push(cur);
    cur = f(cur);
  }

  const transcript = [
    '== Orbit forensics — Floyd + connection_point (EoP ch. 2) ==',
    mode === 'eop'
      ? 'Map:  explicit next[] on {0..15} (ρ: 0→1→2→3⇄7→10→12)'
      : `Map:  f(x) = (x² + 1) mod ${modN}`,
    `Start: x₀ = ${s}`,
    '',
    `collision_point  → ${collide}`,
    `connection_point → ${connect}  (entry to the cycle)`,
    `stem length μ    → ${stemLength}`,
    `cycle length λ   → ${cycleLength}`,
    `circular(start)? → ${isCircular}`,
    '',
    `Stem walk:  ${stemNodes.length > 0 ? `${stemNodes.join(' → ')} → ` : ''}[${connect}]`,
    `Cycle walk: ${cycleNodes.join(' → ')} → (${connect}…)`,
  ].join('\n');

  return {
    start: s,
    collision: collide,
    connection: connect,
    stemLength,
    cycleLength,
    isCircular,
    stemNodes,
    cycleNodes,
    transcript,
  };
}

// 2. Matrix Fibonacci via mt::power
const FIB_MOD = 1_000_000_007n;

interface Mat2 {
  a: bigint;
  b: bigint;
  c: bigint;
  d: bigint;
}

const matMulMod = (x: Mat2, y: Mat2): Mat2 => ({
  a: (x.a * y.a + x.b * y.c) % FIB_MOD,
  b: (x.a * y.b + x.b * y.d) % FIB_MOD,
  c: (x.c * y.a + x.d * y.c) % FIB_MOD,
  d: (x.c * y.b + x.d * y.d) % FIB_MOD,
});

export function fibModPower(n: number): bigint {
  if (n <= 0) return 0n;
  const step: Mat2 = { a: 1n, b: 1n, c: 1n, d: 0n };
  const id: Mat2 = { a: 1n, b: 0n, c: 0n, d: 1n };
  return power(step, n, matMulMod, id).b;
}

export interface FibPowerResult {
  n: number;
  valueMod: string;
  matrixOps: number;
  samples: Array<{ n: number; exact: string; mod: string }>;
  transcript: string;
}

export function runFibPowerDemo(targetN = 1_000_000): FibPowerResult {
  const safeN = Math.max(0, Math.min(10_000_000, Math.trunc(targetN)));
  const fibExact = (k: number): bigint => {
    let a = 0n;
    let b = 1n;
    for (let i = 0; i < k; i++) {
      const c = a + b;
      a = b;
      b = c;
    }
    return a;
  };

  let matrixOps = 0;
  const countedMul = (x: Mat2, y: Mat2): Mat2 => {
    matrixOps++;
    return matMulMod(x, y);
  };
  const step: Mat2 = { a: 1n, b: 1n, c: 1n, d: 0n };
  const id: Mat2 = { a: 1n, b: 0n, c: 0n, d: 1n };
  const val = safeN === 0 ? 0n : power(step, safeN, countedMul, id).b;

  const sampleNs = [0, 1, 2, 5, 10, 20, 30, 40, 60];
  const samples = sampleNs.map((k) => ({
    n: k,
    exact: fibExact(k).toString(),
    mod: fibModPower(k).toString(),
  }));

  const transcript = [
    '== Algebraic power — Fibonacci via 2×2 matrix (mt::power) ==',
    '[[1,1],[1,0]]^n ≡ [[F_{n+1}, F_n], [F_n, F_{n-1}]] (mod 1,000,000,007)',
    '',
    ...samples.slice(0, 7).map((s) => `  F_${String(s.n).padStart(2, ' ')} = ${s.exact.padEnd(10, ' ')} (mod M: ${s.mod})`),
    '',
    `Target: F_${safeN.toLocaleString()} ≡ ${val.toString()} (mod 1,000,000,007)`,
    `Matrix multiplications performed: ${matrixOps} (vs ${safeN.toLocaleString()} linear additions)`,
  ].join('\n');

  return {
    n: safeN,
    valueMod: val.toString(),
    matrixOps,
    samples,
    transcript,
  };
}

// 3. Pattern hotspots (KMP + scan + sort)
export const DEFAULT_GENOME =
  'ACGTACACACGTACGTACACACGTXXXXACACACGTACGTACAC' +
  'ACGTACACACGTACACACGTACGTACACACGTACGTACACACGT' +
  'NNNNACACACGTACGTACACACGTACACACGTACGTACAC';

export interface HotspotsResult {
  genome: string;
  motif: string;
  windowSize: number;
  hits: number[];
  topWindows: Array<{ start: number; count: number; snippet: string }>;
  totalBalanced: number;
  transcript: string;
}

export function runHotspotsDemo(
  genome = DEFAULT_GENOME,
  motif = 'ACAC',
  windowSize = 16,
): HotspotsResult {
  const cleanMotif = motif.length > 0 ? motif : 'ACAC';
  const wSize = Math.max(cleanMotif.length, Math.min(genome.length || 1, Math.trunc(windowSize)));
  const hits = kmpMatches(genome, cleanMotif);
  const density = new Array<number>(genome.length).fill(0);
  for (const h of hits) density[h] += 1;
  const prefix = scan(density, (a, b) => a + b);

  const windows: Array<{ start: number; count: number; snippet: string }> = [];
  for (let i = 0; i + wSize <= genome.length; i++) {
    const right = prefix[i + wSize - 1] ?? 0;
    const left = i === 0 ? 0 : prefix[i - 1];
    windows.push({
      start: i,
      count: right - left,
      snippet: genome.slice(i, i + wSize),
    });
  }
  windows.sort((a, b) => (b.count !== a.count ? b.count - a.count : a.start - b.start));
  const topWindows = windows.slice(0, 6);
  const totalBalanced = reduceBalanced(density, (a, b) => a + b, 0);

  const transcript = [
    '== Pattern hotspots — KMP matches + prefix scan + sort ==',
    `Text length n=${genome.length}, motif="${cleanMotif}" (m=${cleanMotif.length})`,
    `Overlapping KMP hits: ${hits.length}`,
    `  offsets: ${hits.join(', ')}`,
    '',
    `Top ${wSize}-base windows by motif density:`,
    ...topWindows.map(
      (w, idx) =>
        `  #${idx + 1}  start=${String(w.start).padStart(3, ' ')}  hits=${w.count}  snippet="${w.snippet}"`,
    ),
    '',
    `reduce_balanced(density) = ${totalBalanced} (matches hits.size())`,
  ].join('\n');

  return { genome, motif: cleanMotif, windowSize: wSize, hits, topWindows, totalBalanced, transcript };
}

// 4. Bifurcate expression trees
export interface ExprVal {
  tag: 'Num' | '+' | '*' | '-';
  value: number;
}

export interface BTreeDemoResult {
  trees: Array<{
    id: 'A' | 'B' | 'C';
    label: string;
    infix: string;
    result: number;
    weight: number;
    height: number;
    root: BTreeNode<ExprVal>;
  }>;
  isoAB: boolean;
  eqAB: boolean;
  isoAC: boolean;
  eqAC: boolean;
  transcript: string;
}

const exprEq = (x: ExprVal, y: ExprVal) => x.tag === y.tag && x.value === y.value;

function evalExprTree(root: BTreeNode<ExprVal>): number {
  const stack: number[] = [];
  traverseNonempty(root, (visit, node) => {
    if (visit !== 'post') return;
    const e = node.value;
    if (e.tag === 'Num') {
      stack.push(e.value);
      return;
    }
    const rhs = stack.pop() ?? 0;
    const lhs = stack.pop() ?? 0;
    if (e.tag === '+') stack.push(lhs + rhs);
    else if (e.tag === '*') stack.push(lhs * rhs);
    else if (e.tag === '-') stack.push(lhs - rhs);
  });
  return stack[stack.length - 1] ?? 0;
}

function formatExprInfix(root: BTreeNode<ExprVal>): string {
  let out = '';
  traverseNonempty(root, (visit, node) => {
    const e = node.value;
    if (e.tag === 'Num') {
      if (visit === 'pre') out += String(e.value);
      return;
    }
    if (visit === 'pre') out += '(';
    else if (visit === 'in') out += ` ${e.tag} `;
    else out += ')';
  });
  return out;
}

export function runBTreeDemo(leafOffset = 0): BTreeDemoResult {
  const num = (v: number): BTreeNode<ExprVal> => ({ value: { tag: 'Num', value: v }, left: null, right: null });
  const op = (tag: '+' | '*' | '-', left: BTreeNode<ExprVal>, right: BTreeNode<ExprVal>): BTreeNode<ExprVal> => ({
    value: { tag, value: 0 },
    left,
    right,
  });

  const a = op('+', op('*', num(2 + leafOffset), num(3)), op('-', num(10), num(4)));
  const b = op('+', op('*', num(5), num(7)), op('-', num(1), num(1)));
  const c = op('*', num(2 + leafOffset), op('+', num(3), op('-', num(10), num(4))));

  const trees = [
    { id: 'A' as const, label: 'Tree A (Balanced)', root: a },
    { id: 'B' as const, label: 'Tree B (Same shape)', root: b },
    { id: 'C' as const, label: 'Tree C (Right-skewed)', root: c },
  ].map((t) => ({
    ...t,
    infix: formatExprInfix(t.root),
    result: evalExprTree(t.root),
    weight: btreeWeight(t.root),
    height: btreeHeight(t.root),
  }));

  const isoAB = bifurcateIsomorphic(a, b);
  const eqAB = bifurcateEqual(a, b, exprEq);
  const isoAC = bifurcateIsomorphic(a, c);
  const eqAC = bifurcateEqual(a, c, exprEq);

  const transcript = [
    '== Bifurcate expression trees — traverse, evaluate, iso ≠ equal ==',
    ...trees.map((t) => `${t.id}: ${t.infix} = ${t.result}  (weight=${t.weight}, height=${t.height})`),
    '',
    `bifurcate_isomorphic(A, B) = ${isoAB}`,
    `bifurcate_equal(A, B)      = ${eqAB}`,
    `bifurcate_isomorphic(A, C) = ${isoAC}`,
    `bifurcate_equal(A, C)      = ${eqAC}`,
  ].join('\n');

  return { trees, isoAB, eqAB, isoAC, eqAC, transcript };
}

// 5. Rope + Zipper
export interface RopeZipperResult {
  chunks: number;
  chunkLen: number;
  totalBytes: number;
  ropeDepth: number;
  ropeMatch: boolean;
  midChar: string;
  zipperEdited: string;
  transcript: string;
}

export function runRopeZipperDemo(chunks = 250, chunkLen = 16): RopeZipperResult {
  const safeChunks = Math.max(10, Math.min(2000, Math.trunc(chunks)));
  const safeLen = Math.max(4, Math.min(64, Math.trunc(chunkLen)));
  const piece = 'x'.repeat(safeLen);

  let r = new Rope();
  let flatStr = '';
  for (let i = 0; i < safeChunks; i++) {
    r = Rope.concat(r, new Rope(piece));
    flatStr += piece;
  }
  const ropeStr = r.toString();
  const midChar = r.at(Math.floor(r.size() / 2));

  const prefixChars = ropeStr.slice(0, 32).split('');
  const z = new Zipper<string>(prefixChars);
  for (let i = 0; i < 10; i++) z.moveRight();
  z.insertRight('[');
  z.moveRight();
  z.insertRight(']');
  z.setFocus('*');
  const zipperEdited = z.toArray().join('');

  const transcript = [
    '== Rope + zipper — structural concat vs linear rebuild ==',
    `Built ${safeChunks} × ${safeLen}-byte document (size=${r.size()})`,
    `  rope tree depth: ${r.depth()}`,
    `  strings match?   ${ropeStr === flatStr}`,
    `  mid char at():   '${midChar}'`,
    '',
    'Zipper focus edit on 32-char prefix:',
    `  ${zipperEdited}`,
  ].join('\n');

  return {
    chunks: safeChunks,
    chunkLen: safeLen,
    totalBytes: r.size(),
    ropeDepth: r.depth(),
    ropeMatch: ropeStr === flatStr,
    midChar,
    zipperEdited,
    transcript,
  };
}

// 6. Parallel map / fold vs balanced reduce
export interface ParallelRaceResult {
  n: number;
  foldSum: number;
  reduceSum: number;
  binaryCounterSlots: number;
  foldMs: number;
  reduceMs: number;
  mapChecksum: number;
  checksumMatch: boolean;
  transcript: string;
}

export function runParallelDemo(n = 50_000): ParallelRaceResult {
  const count = Math.max(100, Math.min(250_000, Math.trunc(n)));
  const rng = makeRng(42);
  const data = new Array<number>(count);
  for (let i = 0; i < count; i++) data[i] = rng();

  const t0 = performance.now();
  const foldSum = fold(data, 0, (a, b) => a + b);
  const t1 = performance.now();

  const counter = new BinaryCounter<number>((a, b) => a + b, 0);
  const t2 = performance.now();
  for (let i = 0; i < count; i++) counter.add(data[i]);
  const reduceSum = counter.reduce();
  const t3 = performance.now();

  let mapChecksum = 0;
  for (let i = 0; i < count; i++) {
    const s = Math.sin(data[i]);
    const c = Math.cos(data[i]);
    mapChecksum += s * s + c * c;
  }

  const checksumMatch = Math.abs(foldSum - reduceSum) < 1e-6 && Math.abs(mapChecksum - count) < 1e-4;

  const transcript = [
    '== Fold vs balanced reduce + map (associative algebra) ==',
    `n = ${count.toLocaleString()} doubles (browser single-thread emulation; C++ uses std::thread above cutoff 4096)`,
    '',
    `  fold (left assoc):        ${(t1 - t0).toFixed(3)} ms   sum = ${foldSum.toFixed(6)}`,
    `  reduce_balanced (tree):   ${(t3 - t2).toFixed(3)} ms   sum = ${reduceSum.toFixed(6)}`,
    `  binary_counter slots:     ${counter.slots().length} (⌈log₂ n⌉)`,
    `  sin²(x)+cos²(x) checksum: ${mapChecksum.toFixed(4)} (expected ${count})`,
    `  checksums match?          ${checksumMatch}`,
  ].join('\n');

  return {
    n: count,
    foldSum,
    reduceSum,
    binaryCounterSlots: counter.slots().length,
    foldMs: t1 - t0,
    reduceMs: t3 - t2,
    mapChecksum,
    checksumMatch,
    transcript,
  };
}

// 7. Deck choreography — gather / slide / partition_stable
export interface Card {
  suit: 0 | 1 | 2 | 3; // 0:♥ 1:♦ 2:♣ 3:♠
  rank: number; // 1..13
}

export const SUIT_SYMBOLS = ['♥', '♦', '♣', '♠'] as const;
export const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export function createShuffledDeck(seed = 7): Card[] {
  const deck: Card[] = [];
  for (let s = 0; s < 4; s++) {
    for (let r = 1; r <= 13; r++) {
      deck.push({ suit: s as 0 | 1 | 2 | 3, rank: r });
    }
  }
  const rng = makeRng(seed);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function applyDeckStep(
  deck: readonly Card[],
  step: 'gather-red' | 'slide-5' | 'partition-black',
): { deck: Card[]; highlightRange: [number, number]; description: string } {
  const next = [...deck];
  if (step === 'gather-red') {
    const mid = Math.floor(next.length / 2);
    const [lo, hi] = gather(next, mid, (c) => c.suit < 2);
    return {
      deck: next,
      highlightRange: [lo, hi],
      description: `gather(red → mid=${mid}): reds stably occupy [${lo}, ${hi})`,
    };
  }
  if (step === 'slide-5') {
    const [lo, hi] = slide(next, 0, 5, Math.min(next.length, 39));
    return {
      deck: next,
      highlightRange: [lo, hi],
      description: `slide([0, 5) → 39): first 5 cards moved stably to [${lo}, ${hi})`,
    };
  }
  const pivot = partitionStable(next, (c) => c.suit >= 2);
  return {
    deck: next,
    highlightRange: [0, pivot],
    description: `partition_stable(black | red): blacks [0, ${pivot}), reds [${pivot}, ${next.length})`,
  };
}

// 8. Connected components on 8x8 grid
export interface ComponentsResult {
  width: number;
  height: number;
  roots: number[];
  edges: Array<[number, number]>;
  bridges: Array<[number, number]>;
  componentCount: number;
  cornersConnected: boolean;
  distinctComponents: Array<{ root: number; size: number; label: string }>;
  transcript: string;
}

export function runComponentsDemo(seed = 99, edgeProb = 0.55, bridgeCount = 6): ComponentsResult {
  const W = 8;
  const H = 8;
  const N = W * H;
  const id = (x: number, y: number) => y * W + x;
  const dsu = new DisjointSet(N);
  const rng = makeRng(seed);
  const edges: Array<[number, number]> = [];
  const bridges: Array<[number, number]> = [];

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (x + 1 < W && rng() < edgeProb) {
        const a = id(x, y);
        const b = id(x + 1, y);
        edges.push([a, b]);
        dsu.unite(a, b);
      }
      if (y + 1 < H && rng() < edgeProb) {
        const a = id(x, y);
        const b = id(x, y + 1);
        edges.push([a, b]);
        dsu.unite(a, b);
      }
    }
  }

  for (let i = 0; i < bridgeCount; i++) {
    const a = Math.floor(rng() * N);
    const b = Math.floor(rng() * N);
    if (a !== b) {
      bridges.push([a, b]);
      dsu.unite(a, b);
    }
  }

  const roots = Array.from({ length: N }, (_, i) => dsu.find(i));
  const seen = new Set<number>();
  const distinctComponents: Array<{ root: number; size: number; label: string }> = [];
  for (const r of roots) {
    if (!seen.has(r)) {
      seen.add(r);
      distinctComponents.push({
        root: r,
        size: dsu.componentSize(r),
        label: String.fromCharCode(65 + (r % 26)),
      });
    }
  }
  distinctComponents.sort((a, b) => b.size - a.size);

  const cornersConnected = dsu.connected(id(0, 0), id(W - 1, H - 1));
  const asciiRows: string[] = [];
  for (let y = 0; y < H; y++) {
    const line: string[] = [];
    for (let x = 0; x < W; x++) {
      line.push(String.fromCharCode(65 + (roots[id(x, y)] % 26)));
    }
    asciiRows.push('  ' + line.join(' '));
  }

  const transcript = [
    '== Connected components — graph edges + disjoint_set ==',
    `Grid ${W}×${H} (p=${edgeProb.toFixed(2)}, bridges=${bridgeCount})`,
    `components = ${dsu.components()}   corners connected? ${cornersConnected}`,
    '',
    'ASCII component map:',
    ...asciiRows,
  ].join('\n');

  return {
    width: W,
    height: H,
    roots,
    edges,
    bridges,
    componentCount: dsu.components(),
    cornersConnected,
    distinctComponents,
    transcript,
  };
}

// 9. Lazy iterator pipeline
export interface LazyPipelineResult {
  n: number;
  windowK: number;
  oddsCount: number;
  windowCount: number;
  maxWindowSum: number;
  meanWindowSum: number;
  firstWindows: number[][];
  transcript: string;
}

export function runLazyPipelineDemo(n = 200, windowK = 5): LazyPipelineResult {
  const safeN = Math.max(10, Math.min(2000, Math.trunc(n)));
  const k = Math.max(2, Math.min(20, Math.trunc(windowK)));

  // Generator models numeric_range -> filter(odd) lazily
  function* oddNumericRange(limit: number): Generator<number> {
    for (let i = 0; i < limit; i++) {
      if ((i & 1) === 1) yield i;
    }
  }

  const odds = Array.from(oddNumericRange(safeN));
  const windowCount = Math.max(0, odds.length - k + 1);
  let totalSum = 0;
  let maxWindowSum = 0;
  const firstWindows: number[][] = [];

  for (let i = 0; i < windowCount; i++) {
    const win = odds.slice(i, i + k);
    if (firstWindows.length < 5) firstWindows.push(win);
    const s = fold(win, 0, (a, b) => a + b);
    totalSum += s;
    if (s > maxWindowSum) maxWindowSum = s;
  }
  const meanWindowSum = windowCount === 0 ? 0 : totalSum / windowCount;

  const transcript = [
    '== Lazy iterator pipeline — numeric_range → filter → windows ==',
    `Source: numeric_range(0, ${safeN}) → filter(odd) → windows(k=${k}) → fold(+)`,
    '',
    `odds kept:        ${odds.length}`,
    `windows of ${k}:     ${windowCount}`,
    `max window sum:   ${maxWindowSum}`,
    `mean window sum:  ${meanWindowSum.toFixed(2)}`,
    `first window:     [${firstWindows[0]?.join(', ') ?? ''}]`,
  ].join('\n');

  return {
    n: safeN,
    windowK: k,
    oddsCount: odds.length,
    windowCount,
    maxWindowSum,
    meanWindowSum,
    firstWindows,
    transcript,
  };
}

// 10. Adaptive sort_n buffer story
export interface AdaptiveSortResult {
  n: number;
  tiny: { bufSize: number; moves: number; comps: number; ms: number; isSorted: boolean };
  medium: { bufSize: number; moves: number; comps: number; ms: number; isSorted: boolean };
  fat: { bufSize: number; moves: number; comps: number; ms: number; isSorted: boolean };
  transcript: string;
}

export function runAdaptiveSortDemo(n = 1024): AdaptiveSortResult {
  const count = Math.max(64, Math.min(4096, Math.trunc(n)));
  const base = Array.from({ length: count }, (_, i) => i);
  const rng = makeRng(123);
  for (let i = base.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }

  const bench = (bufSize: number) => {
    const t0 = performance.now();
    const res = sortNAdaptiveInstrumented(base, bufSize);
    const t1 = performance.now();
    return { bufSize, moves: res.moves, comps: res.comps, ms: t1 - t0, isSorted: res.isSorted };
  };

  const tiny = bench(2);
  const medium = bench(Math.max(8, Math.floor(count / 16)));
  const fat = bench(Math.floor(count / 2));

  const transcript = [
    '== Adaptive sort_n — tiny vs large merge buffer ==',
    `n = ${count} shuffled ints via sort_n_adaptive`,
    '',
    `  n_buf=${String(tiny.bufSize).padEnd(4)} (tiny):    moves=${String(tiny.moves).padStart(7)}  comps=${String(tiny.comps).padStart(6)}  ok=${tiny.isSorted}`,
    `  n_buf=${String(medium.bufSize).padEnd(4)} (mid):     moves=${String(medium.moves).padStart(7)}  comps=${String(medium.comps).padStart(6)}  ok=${medium.isSorted}`,
    `  n_buf=${String(fat.bufSize).padEnd(4)} (n/2):     moves=${String(fat.moves).padStart(7)}  comps=${String(fat.comps).padStart(6)}  ok=${fat.isSorted}`,
  ].join('\n');

  return { n: count, tiny, medium, fat, transcript };
}

// 11. Quadtree range + Chebyshev-refined nearest
export interface QuadtreeDemoResult {
  extent: number;
  points: Point2D[];
  viewport: Rect2D;
  probe: Point2D;
  hits: Point2D[];
  bruteCount: number;
  countsMatch: boolean;
  subdivisions: Rect2D[];
  firstGuess: Point2D;
  refined: Point2D;
  bruteNearest: Point2D;
  refinedDistance: number;
  refinedMatchesBrute: boolean;
  transcript: string;
}

export function runQuadtreeDemo(
  viewport: Rect2D = { x0: 20, y0: 20, x1: 80, y1: 80 },
  probe: Point2D = { x: 200.5, y: 180.25 },
  pointCount = 600,
): QuadtreeDemoResult {
  const extent = 256;
  const rng = makeRng(2026);
  const points: Point2D[] = [];
  const clusterCount = Math.floor(pointCount * 0.25);
  const randomCount = pointCount - clusterCount;

  for (let i = 0; i < randomCount; i++) {
    points.push({ x: rng() * extent * 0.999, y: rng() * extent * 0.999 });
  }
  for (let i = 0; i < clusterCount; i++) {
    // Box-Muller cluster around (48, 48)
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const z1 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2);
    points.push({
      x: Math.max(0, Math.min(extent * 0.999, 48 + z0 * 10)),
      y: Math.max(0, Math.min(extent * 0.999, 48 + z1 * 10)),
    });
  }

  const tree = new Quadtree({ x0: 0, y0: 0, x1: extent, y1: extent }, 6, 8);
  for (const p of points) tree.insert(p);

  const hits = tree.query(viewport);
  let bruteCount = 0;
  for (const p of points) {
    if (rectContains(viewport, p)) bruteCount++;
  }

  const dist2 = (a: Point2D, b: Point2D) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const nearestOf = (pts: readonly Point2D[]): Point2D => {
    let best = pts[0];
    let bestD = dist2(probe, best);
    for (let i = 1; i < pts.length; i++) {
      const d = dist2(probe, pts[i]);
      if (d < bestD) {
        bestD = d;
        best = pts[i];
      }
    }
    return best;
  };

  let half = 2;
  let boxHits: Point2D[] = [];
  while (boxHits.length === 0 && half < extent * 2) {
    boxHits = tree.query({
      x0: probe.x - half,
      y0: probe.y - half,
      x1: probe.x + half,
      y1: probe.y + half,
    });
    if (boxHits.length === 0) half *= 2;
  }

  const firstGuess = nearestOf(boxHits);
  const firstD = Math.sqrt(dist2(probe, firstGuess));
  const refineR = firstD + 1e-6;
  const refinedHits = tree.query({
    x0: probe.x - refineR,
    y0: probe.y - refineR,
    x1: probe.x + refineR,
    y1: probe.y + refineR,
  });
  const refined = nearestOf(refinedHits);
  const bruteNearest = nearestOf(points);
  const refinedDistance = Math.sqrt(dist2(probe, refined));
  const refinedMatchesBrute = dist2(refined, bruteNearest) < 1e-12;

  const transcript = [
    '== Quadtree — range query vs brute scan, nearest with refine ==',
    `World [0,${extent})²  points=${points.length}  subdivisions=${tree.collectBounds().length}`,
    `Viewport [${viewport.x0.toFixed(0)}, ${viewport.y0.toFixed(0)}) – [${viewport.x1.toFixed(0)}, ${viewport.y1.toFixed(0)})`,
    `  quadtree.query: ${hits.length} hits   brute scan: ${bruteCount} hits   match? ${hits.length === bruteCount}`,
    '',
    `Probe (${probe.x.toFixed(1)}, ${probe.y.toFixed(1)}):`,
    `  refined nearest: (${refined.x.toFixed(2)}, ${refined.y.toFixed(2)})  d = ${refinedDistance.toFixed(2)}`,
    `  matches brute Euclidean? ${refinedMatchesBrute}`,
  ].join('\n');

  return {
    extent,
    points,
    viewport,
    probe,
    hits,
    bruteCount,
    countsMatch: hits.length === bruteCount,
    subdivisions: tree.collectBounds(),
    firstGuess,
    refined,
    bruteNearest,
    refinedDistance,
    refinedMatchesBrute,
    transcript,
  };
}

// 12. Dijkstra via dynamic_pqueue
export interface DijkstraResult {
  nodes: string[];
  edges: Array<{ from: number; to: number; weight: number }>;
  distances: number[];
  paths: string[][];
  pops: number;
  decreaseKeys: number;
  trace: string[];
  transcript: string;
}

export function runDijkstraDemo(gateToDockWeight = 1, hqToDockWeight = 10): DijkstraResult {
  const nodes = ['HQ', 'Gate', 'Dock', 'Yard'];
  const edges = [
    { from: 0, to: 2, weight: Math.max(1, hqToDockWeight) },
    { from: 0, to: 1, weight: 1 },
    { from: 1, to: 3, weight: 100 },
    { from: 1, to: 2, weight: Math.max(1, gateToDockWeight) },
    { from: 2, to: 3, weight: 1 },
  ];

  const n = nodes.length;
  const INF = 1_000_000;
  const dist = new Array<number>(n).fill(INF);
  const parent = new Array<number>(n).fill(-1);
  const pq = new DynamicPQueue<{ dist: number; vertex: number }>((a, b) =>
    a.dist !== b.dist ? a.dist - b.dist : a.vertex - b.vertex,
  );
  const handles: number[] = [];

  dist[0] = 0;
  for (let v = 0; v < n; v++) {
    handles.push(pq.push({ dist: dist[v], vertex: v }));
  }

  let pops = 0;
  let decreaseKeys = 0;
  const trace: string[] = [];

  while (!pq.empty()) {
    const u = pq.pop();
    pops++;
    trace.push(`pop(${nodes[u.vertex]}, dist=${u.dist})`);
    if (u.dist !== dist[u.vertex]) continue;
    for (const e of edges) {
      if (e.from !== u.vertex) continue;
      const cand = dist[u.vertex] + e.weight;
      if (cand < dist[e.to]) {
        const prev = dist[e.to];
        dist[e.to] = cand;
        parent[e.to] = u.vertex;
        pq.update(handles[e.to], { dist: cand, vertex: e.to });
        decreaseKeys++;
        trace.push(
          `  decrease-key(${nodes[e.to]}: ${prev >= INF ? '∞' : prev} → ${cand}) via ${nodes[u.vertex]}`,
        );
      }
    }
  }

  const paths: string[][] = nodes.map((_, v) => {
    const walk: string[] = [];
    let cur = v;
    while (cur !== -1) {
      walk.push(nodes[cur]);
      if (cur === 0) break;
      cur = parent[cur];
    }
    return walk.reverse();
  });

  const transcript = [
    '== Dijkstra — decrease-key on mt::dynamic_pqueue ==',
    ...nodes.map((name, v) => `  dist(${name.padEnd(4)}) = ${String(dist[v]).padEnd(3)}  path: ${paths[v].join(' → ')}`),
    '',
    `pops = ${pops}   decrease-key updates = ${decreaseKeys}`,
    '',
    'Execution trace:',
    ...trace.map((line) => `  ${line}`),
  ].join('\n');

  return { nodes, edges, distances: dist, paths, pops, decreaseKeys, trace, transcript };
}

// 13. Text pipeline
export const DEFAULT_TEXT_CORPUS = [
  '# Notes from EoP',
  '',
  'ERROR: power(a, 0) must not loop',
  'Counted copy_n rejects n <= 0.',
  '# Algebra',
  'fold is always left-associated.',
  'ERROR: parallel reduce needs an associative op',
  'reduce_balanced is the tree-shaped cousin.',
  'fold is the sequential walk.',
].join('\n');

export interface TextPipelineResult {
  lineCount: number;
  roundTripOk: boolean;
  headings: string[];
  errors: string[];
  bodyCount: number;
  totalWords: number;
  uniqueWords: number;
  frequencies: Array<{ word: string; count: number }>;
  previewUnwords: string;
  transcript: string;
}

export function runTextPipelineDemo(corpus = DEFAULT_TEXT_CORPUS): TextPipelineResult {
  const rows = lines(corpus);
  const headings: string[] = [];
  const errors: string[] = [];
  const body: string[] = [];

  for (const row of rows) {
    if (row.length === 0) continue;
    if (startsWith(row, '# ')) headings.push(row);
    else if (startsWith(row, 'ERROR')) errors.push(row);
    else body.push(row);
  }

  const roundTripOk = unlines(rows) === corpus;
  const rawTokens = words(unlines(body));
  const loweredSorted = rawTokens.map((t) => t.toLowerCase()).sort();
  const runs = groupBy(loweredSorted);
  const frequencies = runs
    .map((run) => ({ word: run[0], count: run.length }))
    .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.word.localeCompare(b.word)));
  const previewUnwords = unwords(rawTokens.slice(0, 8));

  const transcript = [
    '== Text pipeline — lines / starts_with / words / group_by ==',
    `Corpus: ${rows.length} lines   unlines(lines) == corpus? ${roundTripOk}`,
    `Headings: ${headings.length}   Errors: ${errors.length}   Body lines: ${body.length}`,
    '',
    'Top word frequencies (sort → group_by → sort by count):',
    ...frequencies.slice(0, 8).map((f) => `  ${f.word.padEnd(18)} ×${f.count}`),
    '',
    `unwords(first 8): ${previewUnwords}`,
  ].join('\n');

  return {
    lineCount: rows.length,
    roundTripOk,
    headings,
    errors,
    bodyCount: body.length,
    totalWords: rawTokens.length,
    uniqueWords: runs.length,
    frequencies,
    previewUnwords,
    transcript,
  };
}

// 14. Combinations vs Permutations
export interface CombinationsResult {
  people: string[];
  k: number;
  combinations: Array<{ selected: string[]; rest: string[] }>;
  restoredAfterCombos: boolean;
  permutations: string[][];
  restoredAfterPerms: boolean;
  transcript: string;
}

export function runCombinationsDemo(k = 3): CombinationsResult {
  const people = ['Ada', 'Bjorn', 'Cora', 'Drew', 'Eve', 'Fay'];
  const safeK = Math.max(1, Math.min(people.length - 1, Math.trunc(k)));
  const v = [...people];
  const combinations: Array<{ selected: string[]; rest: string[] }> = [];

  do {
    combinations.push({
      selected: v.slice(0, safeK),
      rest: v.slice(safeK),
    });
  } while (nextCombination(v, safeK));

  const restoredAfterCombos = v.every((item, idx) => item === people[idx]);

  const trio = ['Ada', 'Bjorn', 'Cora'];
  const permWork = [...trio];
  const permutations: string[][] = [];
  do {
    permutations.push([...permWork]);
  } while (nextPermutation(permWork));

  const restoredAfterPerms = permWork.every((item, idx) => item === trio[idx]);

  const transcript = [
    '== Combinations — next_combination vs next_permutation ==',
    `Choose ${safeK} of ${people.length}: C(${people.length},${safeK}) = ${combinations.length}  (restored? ${restoredAfterCombos})`,
    ...combinations.slice(0, 6).map((c) => `  { ${c.selected.join(', ')} }   rest: ${c.rest.join(' ')}`),
    combinations.length > 6 ? `  … (${combinations.length - 6} more)` : '',
    '',
    `Permutations of 3: P(3,3) = ${permutations.length}  (restored? ${restoredAfterPerms})`,
    ...permutations.map((p) => `  ${p.join(' → ')}`),
  ]
    .filter((l) => l !== '')
    .join('\n');

  return {
    people,
    k: safeK,
    combinations,
    restoredAfterCombos,
    permutations,
    restoredAfterPerms,
    transcript,
  };
}
