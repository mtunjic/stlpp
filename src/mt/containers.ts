import { Comparator, defaultCompare } from './algorithms';

/**
 * mt::tape<T> — Turing tape with movable head that grows default cells past either end.
 */
export class Tape<T> {
  private data: T[];
  private head: number;
  private readonly defaultFactory: () => T;

  constructor(initial: readonly T[], defaultFactory: () => T) {
    this.defaultFactory = defaultFactory;
    this.data = initial.length > 0 ? [...initial] : [defaultFactory()];
    this.head = 0;
  }

  read(): T {
    return this.data[this.head];
  }

  write(value: T): void {
    this.data[this.head] = value;
  }

  left(): T {
    if (this.head === 0) {
      this.data.unshift(this.defaultFactory());
    } else {
      this.head--;
    }
    return this.data[this.head];
  }

  right(): T {
    if (this.head + 1 >= this.data.length) {
      this.data.push(this.defaultFactory());
    }
    this.head++;
    return this.data[this.head];
  }

  headIndex(): number {
    return this.head;
  }

  size(): number {
    return this.data.length;
  }

  cells(): readonly T[] {
    return [...this.data];
  }
}

/**
 * mt::ring_buffer<T> — Fixed-capacity circular buffer. tryPush returns false when full (no overwrite).
 */
export class RingBuffer<T> {
  private readonly slots: Array<T | undefined>;
  private readonly cap: number;
  private readIdx = 0;
  private writeIdx = 0;
  private count = 0;

  constructor(capacity: number) {
    this.cap = Math.max(1, Math.trunc(capacity));
    this.slots = new Array<T | undefined>(this.cap).fill(undefined);
  }

  capacity(): number {
    return this.cap;
  }

  size(): number {
    return this.count;
  }

  isFull(): boolean {
    return this.count === this.cap;
  }

  isEmpty(): boolean {
    return this.count === 0;
  }

  tryPush(value: T): boolean {
    if (this.isFull()) return false;
    this.slots[this.writeIdx] = value;
    this.writeIdx = (this.writeIdx + 1) % this.cap;
    this.count++;
    return true;
  }

  tryPop(): T | undefined {
    if (this.isEmpty()) return undefined;
    const val = this.slots[this.readIdx];
    this.slots[this.readIdx] = undefined;
    this.readIdx = (this.readIdx + 1) % this.cap;
    this.count--;
    return val;
  }

  snapshot(): {
    slots: ReadonlyArray<T | undefined>;
    readIdx: number;
    writeIdx: number;
    size: number;
    capacity: number;
  } {
    return {
      slots: [...this.slots],
      readIdx: this.readIdx,
      writeIdx: this.writeIdx,
      size: this.count,
      capacity: this.cap,
    };
  }
}

/**
 * mt::zipper<T> — Huet list zipper with O(1) cursor move, local insert, edit, and delete.
 */
export class Zipper<T> {
  private leftStack: T[];
  private focusVal: T | undefined;
  private rightStack: T[]; // top of stack is immediate right neighbor

  constructor(items: readonly T[]) {
    this.leftStack = [];
    if (items.length === 0) {
      this.focusVal = undefined;
      this.rightStack = [];
    } else {
      this.focusVal = items[0];
      this.rightStack = items.slice(1).reverse();
    }
  }

  empty(): boolean {
    return this.focusVal === undefined;
  }

  focus(): T | undefined {
    return this.focusVal;
  }

  setFocus(value: T): boolean {
    if (this.focusVal === undefined) return false;
    this.focusVal = value;
    return true;
  }

  canMoveLeft(): boolean {
    return this.leftStack.length > 0;
  }

  canMoveRight(): boolean {
    return this.rightStack.length > 0;
  }

  moveLeft(): boolean {
    if (this.leftStack.length === 0 || this.focusVal === undefined) return false;
    this.rightStack.push(this.focusVal);
    this.focusVal = this.leftStack.pop();
    return true;
  }

  moveRight(): boolean {
    if (this.rightStack.length === 0 || this.focusVal === undefined) return false;
    this.leftStack.push(this.focusVal);
    this.focusVal = this.rightStack.pop();
    return true;
  }

  insertLeft(value: T): void {
    if (this.focusVal === undefined) {
      this.focusVal = value;
      return;
    }
    this.leftStack.push(value);
  }

  insertRight(value: T): void {
    if (this.focusVal === undefined) {
      this.focusVal = value;
      return;
    }
    this.rightStack.push(value);
  }

  deleteFocus(): boolean {
    if (this.focusVal === undefined) return false;
    if (this.rightStack.length > 0) {
      this.focusVal = this.rightStack.pop();
    } else if (this.leftStack.length > 0) {
      this.focusVal = this.leftStack.pop();
    } else {
      this.focusVal = undefined;
    }
    return true;
  }

  leftItems(): readonly T[] {
    return [...this.leftStack];
  }

  rightItems(): readonly T[] {
    return [...this.rightStack].reverse();
  }

  toArray(): T[] {
    if (this.focusVal === undefined) return [];
    return [...this.leftStack, this.focusVal, ...[...this.rightStack].reverse()];
  }
}

/**
 * mt::rope — Persistent AVL-balanced binary concatenation tree matching containers/rope.h.
 * Maintains |height(left) - height(right)| <= 1 on every concat via functional rotations.
 */
export interface RopeTreeSnapshot {
  id: string;
  kind: 'leaf' | 'branch';
  length: number;
  height: number;
  balanceFactor: number;
  weight?: number;
  text?: string;
  left?: RopeTreeSnapshot;
  right?: RopeTreeSnapshot;
}

export interface RopeLookupStep {
  nodeId: string;
  kind: 'leaf' | 'branch';
  localIndex: number;
  decision: string;
}

type RopeNode =
  | { kind: 'leaf'; text: string; length: number; height: number }
  | { kind: 'branch'; left: RopeNode; right: RopeNode; weight: number; length: number; height: number };

export class Rope {
  private readonly root: RopeNode | null;

  constructor(textOrNode?: string | RopeNode | null) {
    if (textOrNode === undefined || textOrNode === null) {
      this.root = null;
    } else if (typeof textOrNode === 'string') {
      this.root =
        textOrNode.length === 0
          ? null
          : { kind: 'leaf', text: textOrNode, length: textOrNode.length, height: 1 };
    } else {
      this.root = textOrNode;
    }
  }

  private static nodeHeight(node: RopeNode | null): number {
    return node ? node.height : 0;
  }

  private static makeBranch(left: RopeNode, right: RopeNode): RopeNode {
    return {
      kind: 'branch',
      left,
      right,
      weight: left.length,
      length: left.length + right.length,
      height: Math.max(left.height, right.height) + 1,
    };
  }

  private static rotateRight(node: Extract<RopeNode, { kind: 'branch' }>): RopeNode {
    if (node.left.kind !== 'branch') return node;
    const pivot = node.left;
    return Rope.makeBranch(pivot.left, Rope.makeBranch(pivot.right, node.right));
  }

  private static rotateLeft(node: Extract<RopeNode, { kind: 'branch' }>): RopeNode {
    if (node.right.kind !== 'branch') return node;
    const pivot = node.right;
    return Rope.makeBranch(Rope.makeBranch(node.left, pivot.left), pivot.right);
  }

  private static balance(left: RopeNode, right: RopeNode): RopeNode {
    const hl = left.height;
    const hr = right.height;
    if (hl > hr + 1 && left.kind === 'branch') {
      if (left.left.height >= left.right.height) {
        return Rope.makeBranch(left.left, Rope.balance(left.right, right));
      }
      const rotatedLeft = Rope.rotateLeft(left);
      if (rotatedLeft.kind === 'branch') {
        return Rope.makeBranch(rotatedLeft.left, Rope.balance(rotatedLeft.right, right));
      }
    }
    if (hr > hl + 1 && right.kind === 'branch') {
      if (right.right.height >= right.left.height) {
        return Rope.makeBranch(Rope.balance(left, right.left), right.right);
      }
      const rotatedRight = Rope.rotateRight(right);
      if (rotatedRight.kind === 'branch') {
        return Rope.makeBranch(Rope.balance(left, rotatedRight.left), rotatedRight.right);
      }
    }
    return Rope.makeBranch(left, right);
  }

  static concat(a: Rope, b: Rope): Rope {
    if (!a.root) return b;
    if (!b.root) return a;
    return new Rope(Rope.balance(a.root, b.root));
  }

  size(): number {
    return this.root ? this.root.length : 0;
  }

  depth(): number {
    return Rope.nodeHeight(this.root);
  }

  isBalanced(): boolean {
    const check = (node: RopeNode | null): boolean => {
      if (!node || node.kind === 'leaf') return true;
      const diff = Math.abs(node.left.height - node.right.height);
      return diff <= 1 && check(node.left) && check(node.right);
    };
    return check(this.root);
  }

  at(index: number): string {
    return this.atWithPath(index).char;
  }

  atWithPath(index: number): { char: string; pathIds: string[]; steps: RopeLookupStep[] } {
    if (!this.root || index < 0 || index >= this.root.length) {
      throw new RangeError(`Rope index ${index} out of bounds [0, ${this.size()})`);
    }
    let cur: RopeNode = this.root;
    let idx = index;
    let pathId = 'R';
    const pathIds: string[] = [pathId];
    const steps: RopeLookupStep[] = [];

    while (cur.kind === 'branch') {
      if (idx < cur.weight) {
        steps.push({
          nodeId: pathId,
          kind: 'branch',
          localIndex: idx,
          decision: `${idx} < weight(${cur.weight}) -> go left`,
        });
        cur = cur.left;
        pathId = `${pathId}L`;
      } else {
        const nextIdx = idx - cur.weight;
        steps.push({
          nodeId: pathId,
          kind: 'branch',
          localIndex: idx,
          decision: `${idx} >= weight(${cur.weight}) -> go right (${nextIdx})`,
        });
        idx = nextIdx;
        cur = cur.right;
        pathId = `${pathId}R`;
      }
      pathIds.push(pathId);
    }

    const ch = cur.text[idx];
    steps.push({
      nodeId: pathId,
      kind: 'leaf',
      localIndex: idx,
      decision: `leaf["${cur.text}"][${idx}] = '${ch}'`,
    });
    return { char: ch, pathIds, steps };
  }

  inspectTree(): RopeTreeSnapshot | null {
    if (!this.root) return null;
    const walk = (node: RopeNode, id: string): RopeTreeSnapshot => {
      if (node.kind === 'leaf') {
        return {
          id,
          kind: 'leaf',
          length: node.length,
          height: node.height,
          balanceFactor: 0,
          text: node.text,
        };
      }
      return {
        id,
        kind: 'branch',
        length: node.length,
        height: node.height,
        balanceFactor: node.left.height - node.right.height,
        weight: node.weight,
        left: walk(node.left, `${id}L`),
        right: walk(node.right, `${id}R`),
      };
    };
    return walk(this.root, 'R');
  }

  toString(): string {
    if (!this.root) return '';
    const chunks: string[] = [];
    const stack: RopeNode[] = [this.root];
    while (stack.length > 0) {
      const node = stack.pop()!;
      if (node.kind === 'leaf') {
        chunks.push(node.text);
      } else {
        stack.push(node.right);
        stack.push(node.left);
      }
    }
    return chunks.join('');
  }
}

/**
 * mt::htable<K, V> — Open-addressing linear-probing hash table matching containers/htable.h.
 * Uses power-of-two capacity with bitmask indexing (`hash & (cap - 1)`), explicit tombstones,
 * and tombstone-purging rehash.
 */
export type HTableSlotState = 'empty' | 'filled' | 'tomb';

export interface HTableSlot<V> {
  index: number;
  state: HTableSlotState;
  key?: string;
  value?: V;
  hash?: number;
  homeSlot?: number;
}

export interface HTableProbeResult<V> {
  found: boolean;
  key: string;
  hash: number;
  homeSlot: number;
  slotIndex: number;
  value?: V;
  probes: number[];
  action: 'insert' | 'update' | 'find' | 'erase' | 'miss';
}

export class HTable<V> {
  private states: HTableSlotState[];
  private keys: Array<string | undefined>;
  private vals: Array<V | undefined>;
  private hashes: Array<number | undefined>;
  private cap: number;
  private sizeCount = 0;
  private usedCount = 0; // filled + tombstones
  private readonly maxLoadFactor: number;

  constructor(initialCapacity = 8, maxLoadFactor = 0.7) {
    this.cap = HTable.nextPow2(Math.max(8, Math.trunc(initialCapacity)));
    this.maxLoadFactor = maxLoadFactor;
    this.states = new Array<HTableSlotState>(this.cap).fill('empty');
    this.keys = new Array<string | undefined>(this.cap).fill(undefined);
    this.vals = new Array<V | undefined>(this.cap).fill(undefined);
    this.hashes = new Array<number | undefined>(this.cap).fill(undefined);
  }

  private static nextPow2(n: number): number {
    let p = 1;
    while (p < n) p <<= 1;
    return p;
  }

  static hashKey(key: string): number {
    // Deterministic FNV-1a 32-bit hash for reproducible bucket layout & bitmask visualization
    let h = 0x811c9dc5;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  size(): number {
    return this.sizeCount;
  }

  used(): number {
    return this.usedCount;
  }

  tombstones(): number {
    return this.usedCount - this.sizeCount;
  }

  capacity(): number {
    return this.cap;
  }

  loadFactor(): number {
    return this.sizeCount / this.cap;
  }

  usedFactor(): number {
    return this.usedCount / this.cap;
  }

  insertOrAssign(key: string, value: V): HTableProbeResult<V> {
    if ((this.usedCount + 1) / this.cap > this.maxLoadFactor) {
      const nextCap = this.sizeCount * 2 >= this.cap ? this.cap * 2 : this.cap;
      this.rehash(nextCap);
    }
    const mask = this.cap - 1;
    const h = HTable.hashKey(key);
    const home = h & mask;
    let firstTomb = -1;
    const probes: number[] = [];

    for (let step = 0; step < this.cap; step++) {
      const idx = (home + step) & mask;
      probes.push(idx);
      const st = this.states[idx];
      if (st === 'filled' && this.keys[idx] === key) {
        this.vals[idx] = value;
        return {
          found: true,
          key,
          hash: h,
          homeSlot: home,
          slotIndex: idx,
          value,
          probes,
          action: 'update',
        };
      }
      if (st === 'tomb' && firstTomb < 0) {
        firstTomb = idx;
      } else if (st === 'empty') {
        const target = firstTomb >= 0 ? firstTomb : idx;
        if (firstTomb < 0) {
          this.usedCount++;
        }
        this.states[target] = 'filled';
        this.keys[target] = key;
        this.vals[target] = value;
        this.hashes[target] = h;
        this.sizeCount++;
        return {
          found: false,
          key,
          hash: h,
          homeSlot: home,
          slotIndex: target,
          value,
          probes,
          action: 'insert',
        };
      }
    }

    // Should not happen due to load factor check, fallback rehash
    this.rehash(this.cap * 2);
    return this.insertOrAssign(key, value);
  }

  findWithProbe(key: string): HTableProbeResult<V> {
    const mask = this.cap - 1;
    const h = HTable.hashKey(key);
    const home = h & mask;
    const probes: number[] = [];

    for (let step = 0; step < this.cap; step++) {
      const idx = (home + step) & mask;
      probes.push(idx);
      const st = this.states[idx];
      if (st === 'empty') {
        return {
          found: false,
          key,
          hash: h,
          homeSlot: home,
          slotIndex: idx,
          probes,
          action: 'miss',
        };
      }
      if (st === 'filled' && this.keys[idx] === key) {
        return {
          found: true,
          key,
          hash: h,
          homeSlot: home,
          slotIndex: idx,
          value: this.vals[idx],
          probes,
          action: 'find',
        };
      }
    }
    return {
      found: false,
      key,
      hash: h,
      homeSlot: home,
      slotIndex: -1,
      probes,
      action: 'miss',
    };
  }

  find(key: string): V | undefined {
    const res = this.findWithProbe(key);
    return res.found ? res.value : undefined;
  }

  eraseWithProbe(key: string): HTableProbeResult<V> {
    const res = this.findWithProbe(key);
    if (!res.found) {
      return res;
    }
    this.states[res.slotIndex] = 'tomb';
    this.keys[res.slotIndex] = undefined;
    this.vals[res.slotIndex] = undefined;
    this.hashes[res.slotIndex] = undefined;
    this.sizeCount--;
    return {
      ...res,
      action: 'erase',
    };
  }

  rehash(newCapacity = this.cap): void {
    const targetCap = HTable.nextPow2(Math.max(8, Math.max(newCapacity, this.sizeCount * 2)));
    const oldStates = this.states;
    const oldKeys = this.keys;
    const oldVals = this.vals;

    this.cap = targetCap;
    this.states = new Array<HTableSlotState>(targetCap).fill('empty');
    this.keys = new Array<string | undefined>(targetCap).fill(undefined);
    this.vals = new Array<V | undefined>(targetCap).fill(undefined);
    this.hashes = new Array<number | undefined>(targetCap).fill(undefined);
    this.sizeCount = 0;
    this.usedCount = 0;

    for (let i = 0; i < oldStates.length; i++) {
      if (oldStates[i] === 'filled' && oldKeys[i] !== undefined) {
        this.insertOrAssign(oldKeys[i]!, oldVals[i]!);
      }
    }
  }

  snapshot(): HTableSlot<V>[] {
    const mask = this.cap - 1;
    const out: HTableSlot<V>[] = [];
    for (let i = 0; i < this.cap; i++) {
      const h = this.hashes[i];
      out.push({
        index: i,
        state: this.states[i],
        key: this.keys[i],
        value: this.vals[i],
        hash: h,
        homeSlot: h !== undefined ? h & mask : undefined,
      });
    }
    return out;
  }
}

/**
 * mt::disjoint_set — Union-find with path compression and union by size.
 */
export class DisjointSet {
  private readonly parent: number[];
  private readonly compSize: number[];
  private compCount: number;

  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.compSize = new Array<number>(n).fill(1);
    this.compCount = n;
  }

  find(x: number): number {
    let root = x;
    while (this.parent[root] !== root) {
      root = this.parent[root];
    }
    let cur = x;
    while (this.parent[cur] !== root) {
      const next = this.parent[cur];
      this.parent[cur] = root;
      cur = next;
    }
    return root;
  }

  unite(a: number, b: number): boolean {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) return false;
    if (this.compSize[ra] < this.compSize[rb]) {
      [ra, rb] = [rb, ra];
    }
    this.parent[rb] = ra;
    this.compSize[ra] += this.compSize[rb];
    this.compCount--;
    return true;
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b);
  }

  components(): number {
    return this.compCount;
  }

  componentSize(x: number): number {
    return this.compSize[this.find(x)];
  }
}

/**
 * mt::quadtree — 2D point quadtree with range query and Chebyshev-refined nearest search.
 */
export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function rectContains(r: Rect2D, p: Point2D): boolean {
  return p.x >= r.x0 && p.x < r.x1 && p.y >= r.y0 && p.y < r.y1;
}

export function rectIntersects(a: Rect2D, b: Rect2D): boolean {
  return !(b.x0 >= a.x1 || b.x1 <= a.x0 || b.y0 >= a.y1 || b.y1 <= a.y0);
}

export class Quadtree {
  readonly bounds: Rect2D;
  private readonly capacity: number;
  private points: Point2D[] = [];
  private divided = false;
  private children: [Quadtree, Quadtree, Quadtree, Quadtree] | null = null;
  private readonly maxDepth: number;
  private readonly depth: number;

  constructor(bounds: Rect2D, capacity = 8, maxDepth = 12, depth = 0) {
    this.bounds = bounds;
    this.capacity = capacity;
    this.maxDepth = maxDepth;
    this.depth = depth;
  }

  insert(p: Point2D): boolean {
    if (!rectContains(this.bounds, p)) return false;
    if (!this.divided && (this.points.length < this.capacity || this.depth >= this.maxDepth)) {
      this.points.push(p);
      return true;
    }
    if (!this.divided) {
      this.subdivide();
    }
    for (const child of this.children!) {
      if (child.insert(p)) return true;
    }
    return false;
  }

  private subdivide(): void {
    const { x0, y0, x1, y1 } = this.bounds;
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    const nextDepth = this.depth + 1;
    this.children = [
      new Quadtree({ x0, y0, x1: mx, y1: my }, this.capacity, this.maxDepth, nextDepth),
      new Quadtree({ x0: mx, y0, x1, y1: my }, this.capacity, this.maxDepth, nextDepth),
      new Quadtree({ x0, y0: my, x1: mx, y1 }, this.capacity, this.maxDepth, nextDepth),
      new Quadtree({ x0: mx, y0: my, x1, y1 }, this.capacity, this.maxDepth, nextDepth),
    ];
    this.divided = true;
    const existing = this.points;
    this.points = [];
    for (const p of existing) {
      for (const child of this.children) {
        if (child.insert(p)) break;
      }
    }
  }

  query(range: Rect2D, out: Point2D[] = []): Point2D[] {
    if (!rectIntersects(this.bounds, range)) return out;
    for (const p of this.points) {
      if (rectContains(range, p)) {
        out.push(p);
      }
    }
    if (this.divided && this.children) {
      for (const child of this.children) {
        child.query(range, out);
      }
    }
    return out;
  }

  collectBounds(out: Rect2D[] = []): Rect2D[] {
    out.push(this.bounds);
    if (this.divided && this.children) {
      for (const child of this.children) {
        child.collectBounds(out);
      }
    }
    return out;
  }
}

/**
 * mt::dynamic_pqueue<T> — Handle-stable priority queue supporting O(log n) decrease/increase-key update().
 */
export class DynamicPQueue<T> {
  private readonly heap: number[] = []; // stores handles
  private readonly values: Array<T | undefined> = [];
  private readonly pos: number[] = []; // handle -> heap index (-1 if popped)
  private readonly cmp: Comparator<T>;

  constructor(cmp: Comparator<T> = defaultCompare) {
    this.cmp = cmp;
  }

  empty(): boolean {
    return this.heap.length === 0;
  }

  size(): number {
    return this.heap.length;
  }

  push(value: T): number {
    const handle = this.values.length;
    this.values.push(value);
    const idx = this.heap.length;
    this.heap.push(handle);
    this.pos.push(idx);
    this.siftUp(idx);
    return handle;
  }

  top(): T {
    if (this.heap.length === 0) {
      throw new RangeError('DynamicPQueue is empty');
    }
    return this.values[this.heap[0]]!;
  }

  pop(): T {
    if (this.heap.length === 0) {
      throw new RangeError('DynamicPQueue is empty');
    }
    const topHandle = this.heap[0];
    const topVal = this.values[topHandle]!;
    const lastHandle = this.heap.pop()!;
    this.pos[topHandle] = -1;
    if (this.heap.length > 0) {
      this.heap[0] = lastHandle;
      this.pos[lastHandle] = 0;
      this.siftDown(0);
    }
    return topVal;
  }

  update(handle: number, newValue: T): boolean {
    const idx = this.pos[handle];
    if (idx === undefined || idx < 0) return false;
    this.values[handle] = newValue;
    this.siftUp(idx);
    this.siftDown(this.pos[handle]);
    return true;
  }

  private swap(i: number, j: number): void {
    const hi = this.heap[i];
    const hj = this.heap[j];
    this.heap[i] = hj;
    this.heap[j] = hi;
    this.pos[hj] = i;
    this.pos[hi] = j;
  }

  private siftUp(idx: number): void {
    let i = idx;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.cmp(this.values[this.heap[i]]!, this.values[this.heap[parent]]!) < 0) {
        this.swap(i, parent);
        i = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(idx: number): void {
    let i = idx;
    const n = this.heap.length;
    for (;;) {
      const left = (i << 1) + 1;
      const right = left + 1;
      let best = i;
      if (left < n && this.cmp(this.values[this.heap[left]]!, this.values[this.heap[best]]!) < 0) {
        best = left;
      }
      if (right < n && this.cmp(this.values[this.heap[right]]!, this.values[this.heap[best]]!) < 0) {
        best = right;
      }
      if (best === i) break;
      this.swap(i, best);
      i = best;
    }
  }
}

/**
 * mt::btree + Elements of Programming ch. 7 bifurcate coordinate algorithms.
 */
export interface BTreeNode<T> {
  value: T;
  left: BTreeNode<T> | null;
  right: BTreeNode<T> | null;
}

export type VisitOrder = 'pre' | 'in' | 'post';

export function traverseNonempty<T>(
  root: BTreeNode<T>,
  visitor: (visit: VisitOrder, node: BTreeNode<T>) => void,
): void {
  visitor('pre', root);
  if (root.left) traverseNonempty(root.left, visitor);
  visitor('in', root);
  if (root.right) traverseNonempty(root.right, visitor);
  visitor('post', root);
}

export function btreeWeight<T>(root: BTreeNode<T> | null): number {
  if (!root) return 0;
  return 1 + btreeWeight(root.left) + btreeWeight(root.right);
}

export function btreeHeight<T>(root: BTreeNode<T> | null): number {
  if (!root) return 0;
  return 1 + Math.max(btreeHeight(root.left), btreeHeight(root.right));
}

export function bifurcateIsomorphic<T, U>(a: BTreeNode<T> | null, b: BTreeNode<U> | null): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return bifurcateIsomorphic(a.left, b.left) && bifurcateIsomorphic(a.right, b.right);
}

export function bifurcateEqual<T>(
  a: BTreeNode<T> | null,
  b: BTreeNode<T> | null,
  eq: (x: T, y: T) => boolean = (x, y) => x === y,
): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return eq(a.value, b.value) && bifurcateEqual(a.left, b.left, eq) && bifurcateEqual(a.right, b.right, eq);
}
