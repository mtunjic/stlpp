import { Comparator, defaultCompare, steinGcd } from './algorithms';
import { DisjointSet, DynamicPQueue } from './containers';

/* ============================================================================
 * 1. Monoid / Group / Idempotent Range Structures
 * ============================================================================ */

export class SegmentTree<T> {
  private readonly n: number;
  private readonly offset: number;
  private readonly tree: T[];
  private readonly op: (a: T, b: T) => T;
  private readonly identity: T;

  constructor(values: readonly T[], op: (a: T, b: T) => T, identity: T) {
    this.n = values.length;
    this.op = op;
    this.identity = identity;
    let off = 1;
    while (off < this.n) off <<= 1;
    this.offset = this.n === 0 ? 0 : off;
    this.tree = new Array<T>(this.offset * 2).fill(identity);
    for (let i = 0; i < this.n; i++) {
      this.tree[this.offset + i] = values[i];
    }
    for (let i = this.offset - 1; i >= 1; i--) {
      this.tree[i] = this.op(this.tree[i * 2], this.tree[i * 2 + 1]);
    }
  }

  size(): number {
    return this.n;
  }

  leafOffset(): number {
    return this.offset;
  }

  at(index: number): T {
    if (index < 0 || index >= this.n) {
      throw new RangeError(`SegmentTree index ${index} out of bounds`);
    }
    return this.tree[this.offset + index];
  }

  update(index: number, value: T): void {
    if (index < 0 || index >= this.n) {
      throw new RangeError(`SegmentTree index ${index} out of bounds`);
    }
    let pos = this.offset + index;
    this.tree[pos] = value;
    for (pos >>= 1; pos >= 1; pos >>= 1) {
      this.tree[pos] = this.op(this.tree[pos * 2], this.tree[pos * 2 + 1]);
    }
  }

  query(l: number, r: number): T {
    if (l < 0 || l > r || r > this.n) {
      throw new RangeError(`SegmentTree query [${l}, ${r}) out of bounds`);
    }
    if (l === r) return this.identity;
    let leftAcc = this.identity;
    let rightAcc = this.identity;
    let left = this.offset + l;
    let right = this.offset + r;
    while (left < right) {
      if ((left & 1) === 1) {
        leftAcc = this.op(leftAcc, this.tree[left++]);
      }
      if ((right & 1) === 1) {
        rightAcc = this.op(this.tree[--right], rightAcc);
      }
      left >>= 1;
      right >>= 1;
    }
    return this.op(leftAcc, rightAcc);
  }

  /** Returns active node indices visited during query [l, r) for SVG highlighting. */
  queryVisitedNodes(l: number, r: number): number[] {
    if (l < 0 || l >= r || r > this.n) return [];
    const visited: number[] = [];
    let left = this.offset + l;
    let right = this.offset + r;
    while (left < right) {
      if ((left & 1) === 1) visited.push(left++);
      if ((right & 1) === 1) visited.push(--right);
      left >>= 1;
      right >>= 1;
    }
    return visited;
  }

  nodes(): readonly T[] {
    return [...this.tree];
  }
}

export class FenwickTree {
  private readonly n: number;
  private readonly bit: number[];

  constructor(values: readonly number[]) {
    this.n = values.length;
    this.bit = new Array<number>(this.n + 1).fill(0);
    for (let i = 1; i <= this.n; i++) {
      this.bit[i] += values[i - 1];
      const parent = i + (i & -i);
      if (parent <= this.n) {
        this.bit[parent] += this.bit[i];
      }
    }
  }

  size(): number {
    return this.n;
  }

  add(index: number, delta: number): void {
    if (index < 0 || index >= this.n) {
      throw new RangeError(`FenwickTree index ${index} out of bounds`);
    }
    for (let i = index + 1; i <= this.n; i += i & -i) {
      this.bit[i] += delta;
    }
  }

  prefixQuery(count: number): number {
    if (count < 0 || count > this.n) {
      throw new RangeError(`FenwickTree prefix ${count} out of bounds`);
    }
    let acc = 0;
    for (let i = count; i > 0; i -= i & -i) {
      acc += this.bit[i];
    }
    return acc;
  }

  rangeQuery(l: number, r: number): number {
    if (l < 0 || l > r || r > this.n) {
      throw new RangeError(`FenwickTree range [${l}, ${r}) out of bounds`);
    }
    return this.prefixQuery(r) - this.prefixQuery(l);
  }

  tree(): readonly number[] {
    return [...this.bit];
  }
}

export class SparseTable<T> {
  private readonly n: number;
  private readonly table: T[][];
  private readonly op: (a: T, b: T) => T;

  constructor(values: readonly T[], op: (a: T, b: T) => T) {
    this.n = values.length;
    this.op = op;
    this.table = [];
    if (this.n === 0) return;

    const levels = Math.floor(Math.log2(this.n)) + 1;
    this.table.push([...values]);
    for (let k = 1; k < levels; k++) {
      const half = 1 << (k - 1);
      const span = 1 << k;
      const count = this.n - span + 1;
      const row = new Array<T>(count);
      const prev = this.table[k - 1];
      for (let i = 0; i < count; i++) {
        row[i] = this.op(prev[i], prev[i + half]);
      }
      this.table.push(row);
    }
  }

  size(): number {
    return this.n;
  }

  levels(): number {
    return this.table.length;
  }

  query(l: number, r: number): T {
    if (l < 0 || l >= r || r > this.n) {
      throw new RangeError(`SparseTable query [${l}, ${r}) requires 0 <= l < r <= n`);
    }
    const len = r - l;
    const k = Math.floor(Math.log2(len));
    return this.op(this.table[k][l], this.table[k][r - (1 << k)]);
  }

  querySpans(l: number, r: number): { k: number; leftStart: number; rightStart: number; spanLen: number } {
    const len = Math.max(1, r - l);
    const k = Math.floor(Math.log2(len));
    const spanLen = 1 << k;
    return { k, leftStart: l, rightStart: r - spanLen, spanLen };
  }

  rows(): readonly (readonly T[])[] {
    return this.table.map((row) => [...row]);
  }
}

export type MonoidOpKind = 'sum' | 'min' | 'max' | 'gcd';

export function getMonoidConfig(kind: MonoidOpKind): {
  label: string;
  cppConcept: string;
  identity: number;
  idempotent: boolean;
  groupInvertible: boolean;
  op: (a: number, b: number) => number;
} {
  switch (kind) {
    case 'sum':
      return {
        label: 'plus (+)',
        cppConcept: 'Group_operation',
        identity: 0,
        idempotent: false,
        groupInvertible: true,
        op: (a, b) => a + b,
      };
    case 'min':
      return {
        label: 'minimum',
        cppConcept: 'Idempotent_operation',
        identity: Number.POSITIVE_INFINITY,
        idempotent: true,
        groupInvertible: false,
        op: (a, b) => (a < b ? a : b),
      };
    case 'max':
      return {
        label: 'maximum',
        cppConcept: 'Idempotent_operation',
        identity: Number.NEGATIVE_INFINITY,
        idempotent: true,
        groupInvertible: false,
        op: (a, b) => (a > b ? a : b),
      };
    case 'gcd':
      return {
        label: 'stein_gcd',
        cppConcept: 'Idempotent_operation',
        identity: 0,
        idempotent: true,
        groupInvertible: false,
        op: (a, b) => (a === 0 ? Math.abs(b) : b === 0 ? Math.abs(a) : steinGcd(Math.abs(a), Math.abs(b))),
      };
  }
}

/* ============================================================================
 * 2. Weighted Graph, CSR Graph, and Generic Graph Algorithms
 * ============================================================================ */

export interface WeightedEdge {
  to: number;
  weight: number;
}

export interface EdgeTriple {
  from: number;
  to: number;
  weight: number;
}

export interface AdjacencyGraphLike {
  size(): number;
  neighbors(v: number): readonly number[];
  weightedNeighbors(v: number): readonly WeightedEdge[];
}

export class WeightedGraph implements AdjacencyGraphLike {
  private readonly adj: WeightedEdge[][];

  constructor(n: number) {
    this.adj = Array.from({ length: n }, () => []);
  }

  size(): number {
    return this.adj.length;
  }

  edgeCount(): number {
    return this.adj.reduce((acc, row) => acc + row.length, 0);
  }

  addEdge(from: number, to: number, weight = 1): void {
    this.adj[from].push({ to, weight });
  }

  addUndirectedEdge(u: number, v: number, weight = 1): void {
    this.addEdge(u, v, weight);
    this.addEdge(v, u, weight);
  }

  neighbors(v: number): readonly number[] {
    return this.adj[v].map((e) => e.to);
  }

  weightedNeighbors(v: number): readonly WeightedEdge[] {
    return this.adj[v];
  }

  allEdges(): EdgeTriple[] {
    const out: EdgeTriple[] = [];
    for (let u = 0; u < this.adj.length; u++) {
      for (const e of this.adj[u]) {
        out.push({ from: u, to: e.to, weight: e.weight });
      }
    }
    return out;
  }
}

export class CSRGraph implements AdjacencyGraphLike {
  readonly offsets: readonly number[];
  readonly targets: readonly number[];
  readonly weights: readonly number[];
  private readonly n: number;

  constructor(vertexCount: number, edges: readonly EdgeTriple[]) {
    this.n = vertexCount;
    const counts = new Array<number>(vertexCount).fill(0);
    for (const e of edges) {
      counts[e.from]++;
    }
    const offs = new Array<number>(vertexCount + 1).fill(0);
    for (let v = 0; v < vertexCount; v++) {
      offs[v + 1] = offs[v] + counts[v];
    }
    const cursor = offs.slice(0, vertexCount);
    const tgts = new Array<number>(edges.length);
    const wts = new Array<number>(edges.length);
    for (const e of edges) {
      const idx = cursor[e.from]++;
      tgts[idx] = e.to;
      wts[idx] = e.weight;
    }
    this.offsets = offs;
    this.targets = tgts;
    this.weights = wts;
  }

  static fromWeighted(g: WeightedGraph): CSRGraph {
    return new CSRGraph(g.size(), g.allEdges());
  }

  size(): number {
    return this.n;
  }

  edgeCount(): number {
    return this.targets.length;
  }

  neighbors(v: number): readonly number[] {
    return this.targets.slice(this.offsets[v], this.offsets[v + 1]);
  }

  weightedNeighbors(v: number): readonly WeightedEdge[] {
    const start = this.offsets[v];
    const end = this.offsets[v + 1];
    const out: WeightedEdge[] = [];
    for (let i = start; i < end; i++) {
      out.push({ to: this.targets[i], weight: this.weights[i] });
    }
    return out;
  }
}

export interface BfsResult {
  distance: number[];
  parent: number[];
  visitOrder: number[];
}

export function bfsGraph(g: AdjacencyGraphLike, source: number): BfsResult {
  const n = g.size();
  const distance = new Array<number>(n).fill(-1);
  const parent = new Array<number>(n).fill(-1);
  const visitOrder: number[] = [];
  if (source < 0 || source >= n) return { distance, parent, visitOrder };

  const queue: number[] = [source];
  distance[source] = 0;
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    visitOrder.push(u);
    for (const v of g.neighbors(u)) {
      if (distance[v] === -1) {
        distance[v] = distance[u] + 1;
        parent[v] = u;
        queue.push(v);
      }
    }
  }
  return { distance, parent, visitOrder };
}

export type TopoSortResult =
  | { ok: true; order: number[] }
  | { ok: false; error: 'cycle_detected'; visitedCount: number };

export function topologicalSortGraph(g: AdjacencyGraphLike): TopoSortResult {
  const n = g.size();
  const indegree = new Array<number>(n).fill(0);
  for (let u = 0; u < n; u++) {
    for (const v of g.neighbors(u)) {
      indegree[v]++;
    }
  }
  const queue: number[] = [];
  for (let v = 0; v < n; v++) {
    if (indegree[v] === 0) queue.push(v);
  }
  const order: number[] = [];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    order.push(u);
    for (const v of g.neighbors(u)) {
      indegree[v]--;
      if (indegree[v] === 0) queue.push(v);
    }
  }
  if (order.length !== n) {
    return { ok: false, error: 'cycle_detected', visitedCount: order.length };
  }
  return { ok: true, order };
}

export type DijkstraResult =
  | { ok: true; distance: number[]; parent: number[]; settledOrder: number[] }
  | { ok: false; error: 'negative_edge_weight' | 'invalid_source_vertex' };

export function dijkstraGraph(g: AdjacencyGraphLike, source: number): DijkstraResult {
  const n = g.size();
  if (source < 0 || source >= n) {
    return { ok: false, error: 'invalid_source_vertex' };
  }
  const dist = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  const parent = new Array<number>(n).fill(-1);
  const settledOrder: number[] = [];
  const pq = new DynamicPQueue<{ dist: number; vertex: number }>((a, b) =>
    a.dist !== b.dist ? a.dist - b.dist : a.vertex - b.vertex,
  );
  const handles = new Array<number>(n).fill(-1);
  const settled = new Array<boolean>(n).fill(false);

  dist[source] = 0;
  handles[source] = pq.push({ dist: 0, vertex: source });

  while (!pq.empty()) {
    const { dist: d, vertex: u } = pq.pop();
    if (settled[u]) continue;
    settled[u] = true;
    settledOrder.push(u);

    for (const e of g.weightedNeighbors(u)) {
      if (e.weight < 0) {
        return { ok: false, error: 'negative_edge_weight' };
      }
      const nd = d + e.weight;
      if (nd < dist[e.to]) {
        dist[e.to] = nd;
        parent[e.to] = u;
        if (handles[e.to] === -1) {
          handles[e.to] = pq.push({ dist: nd, vertex: e.to });
        } else {
          pq.update(handles[e.to], { dist: nd, vertex: e.to });
        }
      }
    }
  }
  return { ok: true, distance: dist, parent, settledOrder };
}

export interface MstResult {
  edges: EdgeTriple[];
  totalWeight: number;
  connected: boolean;
}

export function kruskalMst(vertexCount: number, edges: readonly EdgeTriple[]): MstResult {
  const sorted = [...edges].sort((a, b) =>
    a.weight !== b.weight ? a.weight - b.weight : a.from !== b.from ? a.from - b.from : a.to - b.to,
  );
  const dsu = new DisjointSet(vertexCount);
  const chosen: EdgeTriple[] = [];
  let totalWeight = 0;

  for (const e of sorted) {
    if (dsu.unite(e.from, e.to)) {
      chosen.push(e);
      totalWeight += e.weight;
      if (chosen.length + 1 === vertexCount) break;
    }
  }
  return {
    edges: chosen,
    totalWeight,
    connected: vertexCount <= 1 || dsu.components() === 1,
  };
}

export interface SccResult {
  componentOf: number[];
  components: number[][];
}

export function tarjanScc(g: AdjacencyGraphLike): SccResult {
  const n = g.size();
  const disc = new Array<number>(n).fill(-1);
  const low = new Array<number>(n).fill(0);
  const onStack = new Array<boolean>(n).fill(false);
  const stack: number[] = [];
  const componentOf = new Array<number>(n).fill(-1);
  const components: number[][] = [];
  let timer = 0;

  const dfs = (u: number): void => {
    disc[u] = low[u] = timer++;
    stack.push(u);
    onStack[u] = true;

    for (const v of g.neighbors(u)) {
      if (disc[v] === -1) {
        dfs(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (onStack[v]) {
        low[u] = Math.min(low[u], disc[v]);
      }
    }

    if (low[u] === disc[u]) {
      const compId = components.length;
      const comp: number[] = [];
      for (;;) {
        const w = stack.pop()!;
        onStack[w] = false;
        componentOf[w] = compId;
        comp.push(w);
        if (w === u) break;
      }
      components.push(comp);
    }
  };

  for (let v = 0; v < n; v++) {
    if (disc[v] === -1) dfs(v);
  }
  return { componentOf, components };
}

export interface GraphPreset {
  id: 'dag' | 'cyclic' | 'network' | 'scc';
  title: string;
  summary: string;
  directed: boolean;
  nodes: Array<{ id: number; label: string; x: number; y: number }>;
  edges: EdgeTriple[];
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'dag',
    title: 'Build Dependency DAG',
    summary: 'Acyclic weighted pipeline — valid topological order and shortest critical path.',
    directed: true,
    nodes: [
      { id: 0, label: 'concepts', x: 64, y: 110 },
      { id: 1, label: 'functors', x: 185, y: 45 },
      { id: 2, label: 'graph', x: 185, y: 175 },
      { id: 3, label: 'radix', x: 330, y: 45 },
      { id: 4, label: 'graph_ops', x: 330, y: 175 },
      { id: 5, label: 'stlpp.h', x: 460, y: 110 },
    ],
    edges: [
      { from: 0, to: 1, weight: 2 },
      { from: 0, to: 2, weight: 1 },
      { from: 2, to: 1, weight: 1 },
      { from: 1, to: 3, weight: 3 },
      { from: 1, to: 4, weight: 4 },
      { from: 2, to: 4, weight: 2 },
      { from: 3, to: 5, weight: 2 },
      { from: 4, to: 5, weight: 1 },
    ],
  },
  {
    id: 'cyclic',
    title: 'Cyclic Feedback Graph',
    summary: 'Contains back-edge 4->1 — triggers std::unexpected(graph_error::cycle_detected).',
    directed: true,
    nodes: [
      { id: 0, label: 'V0', x: 64, y: 110 },
      { id: 1, label: 'V1', x: 185, y: 48 },
      { id: 2, label: 'V2', x: 325, y: 48 },
      { id: 3, label: 'V3', x: 450, y: 110 },
      { id: 4, label: 'V4', x: 255, y: 176 },
    ],
    edges: [
      { from: 0, to: 1, weight: 2 },
      { from: 1, to: 2, weight: 3 },
      { from: 2, to: 3, weight: 2 },
      { from: 2, to: 4, weight: 1 },
      { from: 4, to: 1, weight: 2 },
      { from: 0, to: 4, weight: 5 },
    ],
  },
  {
    id: 'network',
    title: 'Weighted Backbone Network',
    summary: 'Undirected weighted mesh ideal for Dijkstra shortest paths and Kruskal MST.',
    directed: false,
    nodes: [
      { id: 0, label: 'SFO', x: 65, y: 110 },
      { id: 1, label: 'DEN', x: 190, y: 45 },
      { id: 2, label: 'DFW', x: 190, y: 175 },
      { id: 3, label: 'ORD', x: 330, y: 45 },
      { id: 4, label: 'ATL', x: 330, y: 175 },
      { id: 5, label: 'NYC', x: 460, y: 110 },
    ],
    edges: [
      { from: 0, to: 1, weight: 4 },
      { from: 0, to: 2, weight: 2 },
      { from: 1, to: 2, weight: 1 },
      { from: 1, to: 3, weight: 5 },
      { from: 2, to: 4, weight: 6 },
      { from: 1, to: 4, weight: 3 },
      { from: 3, to: 4, weight: 2 },
      { from: 3, to: 5, weight: 3 },
      { from: 4, to: 5, weight: 4 },
    ],
  },
  {
    id: 'scc',
    title: 'Multi-Component Tarjan SCC',
    summary: 'Three distinct strongly connected clusters linked by condensation bridges.',
    directed: true,
    nodes: [
      { id: 0, label: 'A0', x: 75, y: 55 },
      { id: 1, label: 'A1', x: 155, y: 165 },
      { id: 2, label: 'B0', x: 255, y: 55 },
      { id: 3, label: 'B1', x: 345, y: 55 },
      { id: 4, label: 'B2', x: 300, y: 165 },
      { id: 5, label: 'C0', x: 450, y: 110 },
    ],
    edges: [
      { from: 0, to: 1, weight: 1 },
      { from: 1, to: 0, weight: 1 },
      { from: 1, to: 2, weight: 2 },
      { from: 2, to: 3, weight: 1 },
      { from: 3, to: 4, weight: 1 },
      { from: 4, to: 2, weight: 1 },
      { from: 3, to: 5, weight: 3 },
      { from: 4, to: 5, weight: 2 },
    ],
  },
];

export function buildPresetGraph(preset: GraphPreset): { weighted: WeightedGraph; csr: CSRGraph } {
  const wg = new WeightedGraph(preset.nodes.length);
  for (const e of preset.edges) {
    if (preset.directed) {
      wg.addEdge(e.from, e.to, e.weight);
    } else {
      wg.addUndirectedEdge(e.from, e.to, e.weight);
    }
  }
  return { weighted: wg, csr: CSRGraph.fromWeighted(wg) };
}

/* ============================================================================
 * 3. O(n) LSD Radix Sort & Missing EoP / Set / Selection Algorithms
 * ============================================================================ */

export interface RadixPassSnapshot {
  pass: number;
  shiftBits: number;
  values: number[];
  nonEmptyBuckets: Array<{ bucket: number; hex: string; count: number }>;
}

/**
 * 8-bit LSD Radix Sort over signed 32-bit integers (flips sign bit `0x80000000`
 * to map two's-complement order monotonically onto unsigned uint32 order).
 */
export function radixSortWithPasses(input: readonly number[]): {
  sorted: number[];
  passes: RadixPassSnapshot[];
} {
  if (input.length <= 1) {
    return { sorted: [...input], passes: [] };
  }
  const n = input.length;
  let cur = input.map((v) => Math.trunc(v) | 0);
  let buf = new Array<number>(n);
  const passes: RadixPassSnapshot[] = [];

  for (let pass = 0; pass < 4; pass++) {
    const shift = pass * 8;
    const count = new Int32Array(256);
    for (let i = 0; i < n; i++) {
      const key = ((cur[i] ^ 0x80000000) >>> 0);
      count[(key >>> shift) & 0xff]++;
    }
    const nonEmptyBuckets: Array<{ bucket: number; hex: string; count: number }> = [];
    for (let b = 0; b < 256; b++) {
      if (count[b] > 0) {
        nonEmptyBuckets.push({
          bucket: b,
          hex: `0x${b.toString(16).toUpperCase().padStart(2, '0')}`,
          count: count[b],
        });
      }
    }
    let sum = 0;
    const offsets = new Int32Array(256);
    for (let b = 0; b < 256; b++) {
      offsets[b] = sum;
      sum += count[b];
    }
    for (let i = 0; i < n; i++) {
      const key = ((cur[i] ^ 0x80000000) >>> 0);
      const bucket = (key >>> shift) & 0xff;
      buf[offsets[bucket]++] = cur[i];
    }
    const tmp = cur;
    cur = buf;
    buf = tmp;
    passes.push({
      pass,
      shiftBits: shift,
      values: [...cur],
      nonEmptyBuckets,
    });
  }
  return { sorted: cur, passes };
}

export function radixSort(input: readonly number[]): number[] {
  return radixSortWithPasses(input).sorted;
}

export function setDifference<T>(
  a: readonly T[],
  b: readonly T[],
  cmp: Comparator<T> = defaultCompare,
): T[] {
  const out: T[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const c = cmp(a[i], b[j]);
    if (c < 0) {
      out.push(a[i++]);
    } else if (c > 0) {
      j++;
    } else {
      i++;
      j++;
    }
  }
  while (i < a.length) out.push(a[i++]);
  return out;
}

export function setSymmetricDifference<T>(
  a: readonly T[],
  b: readonly T[],
  cmp: Comparator<T> = defaultCompare,
): T[] {
  const out: T[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const c = cmp(a[i], b[j]);
    if (c < 0) {
      out.push(a[i++]);
    } else if (c > 0) {
      out.push(b[j++]);
    } else {
      i++;
      j++;
    }
  }
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}

export function kWayMerge<T>(
  runs: readonly (readonly T[])[],
  cmp: Comparator<T> = defaultCompare,
): T[] {
  const pq = new DynamicPQueue<{ value: T; runIdx: number; elemIdx: number }>((a, b) => {
    const c = cmp(a.value, b.value);
    return c !== 0 ? c : a.runIdx - b.runIdx;
  });
  for (let r = 0; r < runs.length; r++) {
    if (runs[r].length > 0) {
      pq.push({ value: runs[r][0], runIdx: r, elemIdx: 0 });
    }
  }
  const out: T[] = [];
  while (!pq.empty()) {
    const top = pq.pop();
    out.push(top.value);
    const nextIdx = top.elemIdx + 1;
    if (nextIdx < runs[top.runIdx].length) {
      pq.push({ value: runs[top.runIdx][nextIdx], runIdx: top.runIdx, elemIdx: nextIdx });
    }
  }
  return out;
}

export function quickselectN<T>(
  input: readonly T[],
  k: number,
  cmp: Comparator<T> = defaultCompare,
): { value: T; partitioned: T[] } {
  if (input.length === 0 || k < 0 || k >= input.length) {
    throw new RangeError(`quickselectN index ${k} out of bounds [0, ${input.length})`);
  }
  const arr = [...input];
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    // Median-of-3 pivot selection
    if (cmp(arr[mid], arr[lo]) < 0) [arr[lo], arr[mid]] = [arr[mid], arr[lo]];
    if (cmp(arr[hi], arr[lo]) < 0) [arr[lo], arr[hi]] = [arr[hi], arr[lo]];
    if (cmp(arr[hi], arr[mid]) < 0) [arr[mid], arr[hi]] = [arr[hi], arr[mid]];
    const pivot = arr[mid];

    let lt = lo;
    let i = lo;
    let gt = hi;
    while (i <= gt) {
      const c = cmp(arr[i], pivot);
      if (c < 0) {
        [arr[lt], arr[i]] = [arr[i], arr[lt]];
        lt++;
        i++;
      } else if (c > 0) {
        [arr[i], arr[gt]] = [arr[gt], arr[i]];
        gt--;
      } else {
        i++;
      }
    }
    if (k < lt) {
      hi = lt - 1;
    } else if (k > gt) {
      lo = gt + 1;
    } else {
      break;
    }
  }
  return { value: arr[k], partitioned: arr };
}

export function sieveOfEratosthenes(limit: number): number[] {
  const n = Math.trunc(limit);
  if (n < 2) return [];
  const primes: number[] = [2];
  const half = (n - 1) >> 1;
  const composite = new Uint8Array(half);
  for (let i = 0; i < half; i++) {
    if (composite[i]) continue;
    const p = 2 * i + 3;
    primes.push(p);
    const start = (p * p - 3) >> 1;
    if (start >= half) continue;
    for (let j = start; j < half; j += p) {
      composite[j] = 1;
    }
  }
  return primes;
}

export function gallopLowerBound<T>(
  sorted: readonly T[],
  value: T,
  cmp: Comparator<T> = defaultCompare,
): { index: number; probes: number } {
  const n = sorted.length;
  let probes = 0;
  if (n === 0) return { index: 0, probes };
  probes++;
  if (cmp(sorted[0], value) >= 0) return { index: 0, probes };

  let bound = 1;
  while (bound < n) {
    probes++;
    if (cmp(sorted[bound], value) < 0) {
      bound <<= 1;
    } else {
      break;
    }
  }
  let lo = bound >> 1;
  let hi = Math.min(bound, n);
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    probes++;
    if (cmp(sorted[mid], value) < 0) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return { index: lo, probes };
}

export function reservoirSample<T>(items: readonly T[], k: number, seed = 42): T[] {
  if (k <= 0 || items.length === 0) return [];
  let state = (seed >>> 0) || 1;
  const nextRand = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
  const out: T[] = [];
  for (let i = 0; i < items.length; i++) {
    if (out.length < k) {
      out.push(items[i]);
    } else {
      const j = nextRand() % (i + 1);
      if (j < k) {
        out[j] = items[i];
      }
    }
  }
  return out;
}

export function editDistance<T>(a: readonly T[], b: readonly T[]): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let cur = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = cur;
    cur = tmp;
  }
  return prev[n];
}

/* ============================================================================
 * 4. Prefix, Probabilistic & Cache Structures (Radix Trie, Bloom Filter, LRU)
 * ============================================================================ */

export interface RadixTrieNodeSnapshot<V> {
  label: string;
  hasValue: boolean;
  value?: V;
  children: RadixTrieNodeSnapshot<V>[];
}

interface RadixNode<V> {
  hasValue: boolean;
  value?: V;
  children: Array<{ label: string; child: RadixNode<V> }>;
}

export class RadixTrie<V = number> {
  private root: RadixNode<V> = { hasValue: false, children: [] };
  private count = 0;

  private static lcp(a: string, b: string): number {
    const len = Math.min(a.length, b.length);
    let i = 0;
    while (i < len && a[i] === b[i]) i++;
    return i;
  }

  size(): number {
    return this.count;
  }

  insert(key: string, value: V): boolean {
    let cur = this.root;
    let rem = key;
    while (rem.length > 0) {
      let matched = false;
      for (const edge of cur.children) {
        const lcp = RadixTrie.lcp(edge.label, rem);
        if (lcp === 0) continue;
        matched = true;
        if (lcp === edge.label.length) {
          cur = edge.child;
          rem = rem.slice(lcp);
          break;
        }
        // Split edge
        const splitNode: RadixNode<V> = {
          hasValue: false,
          children: [{ label: edge.label.slice(lcp), child: edge.child }],
        };
        edge.label = edge.label.slice(0, lcp);
        edge.child = splitNode;
        cur = splitNode;
        rem = rem.slice(lcp);
        break;
      }
      if (!matched) {
        cur.children.push({
          label: rem,
          child: { hasValue: true, value, children: [] },
        });
        cur.children.sort((x, y) => x.label.localeCompare(y.label));
        this.count++;
        return true;
      }
    }
    const isNew = !cur.hasValue;
    cur.hasValue = true;
    cur.value = value;
    if (isNew) this.count++;
    return isNew;
  }

  find(key: string): V | undefined {
    let cur = this.root;
    let rem = key;
    while (rem.length > 0) {
      let matched = false;
      for (const edge of cur.children) {
        const lcp = RadixTrie.lcp(edge.label, rem);
        if (lcp === 0) continue;
        if (lcp < edge.label.length) return undefined;
        cur = edge.child;
        rem = rem.slice(lcp);
        matched = true;
        break;
      }
      if (!matched) return undefined;
    }
    return cur.hasValue ? cur.value : undefined;
  }

  contains(key: string): boolean {
    return this.find(key) !== undefined;
  }

  erase(key: string): boolean {
    let removed = false;
    const rec = (node: RadixNode<V>, rem: string): boolean => {
      if (rem.length === 0) {
        if (!node.hasValue) return false;
        node.hasValue = false;
        node.value = undefined;
        removed = true;
        return node.children.length === 0;
      }
      for (let i = 0; i < node.children.length; i++) {
        const edge = node.children[i];
        const lcp = RadixTrie.lcp(edge.label, rem);
        if (lcp === 0) continue;
        if (lcp < edge.label.length) return false;
        const prune = rec(edge.child, rem.slice(lcp));
        if (!removed) return false;
        if (prune) {
          node.children.splice(i, 1);
        } else if (!edge.child.hasValue && edge.child.children.length === 1) {
          const grand = edge.child.children[0];
          edge.label += grand.label;
          edge.child = grand.child;
        }
        return !node.hasValue && node.children.length === 0;
      }
      return false;
    };
    rec(this.root, key);
    if (removed) this.count--;
    return removed;
  }

  startsWithPrefix(prefix: string, limit = 32): Array<{ key: string; value: V }> {
    const out: Array<{ key: string; value: V }> = [];
    let cur = this.root;
    let rem = prefix;
    let matchedPrefix = '';
    while (rem.length > 0) {
      let found = false;
      for (const edge of cur.children) {
        const lcp = RadixTrie.lcp(edge.label, rem);
        if (lcp === 0) continue;
        if (lcp === rem.length) {
          matchedPrefix += edge.label;
          cur = edge.child;
          rem = '';
          found = true;
          break;
        }
        if (lcp === edge.label.length) {
          matchedPrefix += edge.label;
          cur = edge.child;
          rem = rem.slice(lcp);
          found = true;
          break;
        }
        return out;
      }
      if (!found) return out;
    }

    const collect = (node: RadixNode<V>, acc: string): void => {
      if (out.length >= limit) return;
      if (node.hasValue) {
        out.push({ key: acc, value: node.value! });
        if (out.length >= limit) return;
      }
      for (const edge of node.children) {
        collect(edge.child, acc + edge.label);
        if (out.length >= limit) return;
      }
    };
    collect(cur, matchedPrefix);
    return out;
  }

  snapshot(): RadixTrieNodeSnapshot<V> {
    const walk = (node: RadixNode<V>, label: string): RadixTrieNodeSnapshot<V> => ({
      label,
      hasValue: node.hasValue,
      value: node.value,
      children: node.children.map((e) => walk(e.child, e.label)),
    });
    return walk(this.root, 'root');
  }
}

export class BloomFilter {
  private readonly bits: Uint8Array;
  private readonly m: number;
  private readonly k: number;
  private inserted = 0;

  constructor(bitCount = 64, hashCount = 3) {
    this.m = Math.max(16, Math.trunc(bitCount));
    this.k = Math.max(1, Math.trunc(hashCount));
    this.bits = new Uint8Array(this.m);
  }

  private hashPair(key: string): [number, number] {
    // Double hashing (FNV-1a + DJB2 mix) for Kirsch-Mitzenmacher bit probes
    let h1 = 0x811c9dc5;
    let h2 = 5381;
    for (let i = 0; i < key.length; i++) {
      const c = key.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 = ((h2 << 5) + h2) ^ c;
    }
    return [h1 >>> 0, (h2 >>> 0) | 1];
  }

  bitIndices(key: string): number[] {
    const [h1, h2] = this.hashPair(key);
    const out: number[] = [];
    for (let i = 0; i < this.k; i++) {
      out.push((h1 + Math.imul(i, h2)) % this.m);
    }
    return out;
  }

  insert(key: string): number[] {
    const idxs = this.bitIndices(key);
    for (const idx of idxs) {
      this.bits[idx] = 1;
    }
    this.inserted++;
    return idxs;
  }

  possiblyContains(key: string): { result: boolean; indices: number[] } {
    const indices = this.bitIndices(key);
    for (const idx of indices) {
      if (this.bits[idx] === 0) {
        return { result: false, indices };
      }
    }
    return { result: true, indices };
  }

  bitCount(): number {
    return this.m;
  }

  hashCount(): number {
    return this.k;
  }

  insertedCount(): number {
    return this.inserted;
  }

  setBitsCount(): number {
    let s = 0;
    for (let i = 0; i < this.m; i++) s += this.bits[i];
    return s;
  }

  estimatedFalsePositiveRate(): number {
    if (this.inserted === 0) return 0;
    return Math.pow(1 - Math.exp((-this.k * this.inserted) / this.m), this.k);
  }

  snapshot(): readonly number[] {
    return Array.from(this.bits);
  }
}

export class LRUCache<K, V> {
  private readonly cap: number;
  private readonly map = new Map<K, V>(); // JS Map preserves insertion order; tail = MRU, head = LRU
  private hitCount = 0;
  private missCount = 0;
  private evictionCount = 0;

  constructor(capacity: number) {
    this.cap = Math.max(1, Math.trunc(capacity));
  }

  capacity(): number {
    return this.cap;
  }

  size(): number {
    return this.map.size;
  }

  hits(): number {
    return this.hitCount;
  }

  misses(): number {
    return this.missCount;
  }

  evictions(): number {
    return this.evictionCount;
  }

  contains(key: K): boolean {
    return this.map.has(key);
  }

  get(key: K): V | undefined {
    if (!this.map.has(key)) {
      this.missCount++;
      return undefined;
    }
    const val = this.map.get(key)!;
    this.map.delete(key);
    this.map.set(key, val);
    this.hitCount++;
    return val;
  }

  put(key: K, value: V): { evicted?: [K, V] } {
    if (this.map.has(key)) {
      this.map.delete(key);
      this.map.set(key, value);
      return {};
    }
    let evicted: [K, V] | undefined;
    if (this.map.size >= this.cap) {
      const first = this.map.entries().next().value as [K, V] | undefined;
      if (first) {
        this.map.delete(first[0]);
        evicted = first;
        this.evictionCount++;
      }
    }
    this.map.set(key, value);
    return { evicted };
  }

  erase(key: K): boolean {
    return this.map.delete(key);
  }

  /** Ordered from Most-Recently-Used (index 0) to Least-Recently-Used (last). */
  entriesMRU(): Array<[K, V]> {
    return Array.from(this.map.entries()).reverse();
  }
}
