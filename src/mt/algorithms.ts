export type BinaryOp<T> = (a: T, b: T) => T;
export type Predicate<T> = (x: T) => boolean;
export type Comparator<T> = (a: T, b: T) => number;

export const defaultCompare = <T>(a: T, b: T): number => {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
};

/**
 * Stepanov's algebraic power (Elements of Programming, ch. 3).
 * Computes a^n under any associative binary operation in O(log n) steps.
 */
export function power<T>(base: T, exponent: number, op: BinaryOp<T>, identity?: T): T {
  if (!Number.isInteger(exponent) || exponent < 0) {
    throw new RangeError('power exponent must be a non-negative integer');
  }
  if (exponent === 0) {
    if (identity === undefined) {
      throw new RangeError('identity element is required when exponent is 0');
    }
    return identity;
  }

  let a = base;
  let n = exponent;
  while ((n & 1) === 0) {
    a = op(a, a);
    n = Math.floor(n / 2);
  }
  let result = a;
  n = Math.floor(n / 2);
  while (n > 0) {
    a = op(a, a);
    if ((n & 1) === 1) {
      result = op(result, a);
    }
    n = Math.floor(n / 2);
  }
  return result;
}

/**
 * Inclusive prefix scan: mt::scan(xs, op)
 */
export function scan<T>(xs: readonly T[], op: BinaryOp<T>): T[] {
  if (xs.length === 0) return [];
  const out: T[] = new Array(xs.length);
  out[0] = xs[0];
  for (let i = 1; i < xs.length; i++) {
    out[i] = op(out[i - 1], xs[i]);
  }
  return out;
}

/**
 * Exclusive prefix scan: mt::exclusive_scan(xs, init, op)
 */
export function exclusiveScan<T>(xs: readonly T[], init: T, op: BinaryOp<T>): T[] {
  const out: T[] = new Array(xs.length);
  let acc = init;
  for (let i = 0; i < xs.length; i++) {
    out[i] = acc;
    acc = op(acc, xs[i]);
  }
  return out;
}

/**
 * Left-associated sequential fold: mt::fold(xs, init, op)
 */
export function fold<T, U>(xs: readonly T[], init: U, op: (acc: U, item: T) => U): U {
  let acc = init;
  for (let i = 0; i < xs.length; i++) {
    acc = op(acc, xs[i]);
  }
  return acc;
}

/**
 * Stepanov's binary counter (From Mathematics to Generic Programming / EoP).
 * Combines occupied power-of-two slots under an associative binary op.
 */
export class BinaryCounter<T> {
  private readonly counter: Array<T | undefined> = [];
  private readonly op: BinaryOp<T>;
  private readonly zero: T;

  constructor(op: BinaryOp<T>, zero: T) {
    this.op = op;
    this.zero = zero;
  }

  add(value: T): void {
    let carry: T | undefined = value;
    for (let i = 0; i < this.counter.length; i++) {
      const slot = this.counter[i];
      if (slot === undefined) {
        this.counter[i] = carry;
        carry = undefined;
        break;
      }
      carry = this.op(slot, carry);
      this.counter[i] = undefined;
    }
    if (carry !== undefined) {
      this.counter.push(carry);
    }
  }

  reduce(): T {
    let result = this.zero;
    let hasResult = false;
    for (let i = 0; i < this.counter.length; i++) {
      const slot = this.counter[i];
      if (slot !== undefined) {
        result = hasResult ? this.op(slot, result) : slot;
        hasResult = true;
      }
    }
    return result;
  }

  slots(): ReadonlyArray<T | undefined> {
    return [...this.counter];
  }
}

/**
 * Tree-shaped balanced reduction using Stepanov's BinaryCounter.
 */
export function reduceBalanced<T>(xs: readonly T[], op: BinaryOp<T>, zero: T): T {
  const counter = new BinaryCounter<T>(op, zero);
  for (let i = 0; i < xs.length; i++) {
    counter.add(xs[i]);
  }
  return counter.reduce();
}

/**
 * Elements of Programming ch. 2 — Orbit structure algorithms (Floyd tortoise/hare).
 */
export function collisionPoint<T>(x: T, f: (v: T) => T, maxSteps = 100_000): T {
  let slow = x;
  let fast = f(x);
  let steps = 0;
  while (fast !== slow && steps < maxSteps) {
    slow = f(slow);
    fast = f(f(fast));
    steps++;
  }
  return fast;
}

export function convergentPoint<T>(x0: T, x1: T, f: (v: T) => T, maxSteps = 100_000): T {
  let a = x0;
  let b = x1;
  let steps = 0;
  while (a !== b && steps < maxSteps) {
    a = f(a);
    b = f(b);
    steps++;
  }
  return a;
}

export function connectionPoint<T>(x: T, f: (v: T) => T): T {
  const cp = collisionPoint(x, f);
  return convergentPoint(x, f(cp), f);
}

export function transformationDistance<T>(x: T, y: T, f: (v: T) => T, maxSteps = 100_000): number {
  let n = 0;
  let cur = x;
  while (cur !== y && n < maxSteps) {
    cur = f(cur);
    n++;
  }
  return n;
}

export function circular<T>(x: T, f: (v: T) => T): boolean {
  const cp = collisionPoint(x, f);
  return x === f(cp);
}

/**
 * Knuth-Morris-Pratt overlapping substring search: mt::matches(text, pattern)
 */
export function kmpMatches(text: string, pattern: string): number[] {
  if (pattern.length === 0 || text.length < pattern.length) {
    return [];
  }
  const lps = new Array<number>(pattern.length).fill(0);
  let len = 0;
  for (let i = 1; i < pattern.length; ) {
    if (pattern[i] === pattern[len]) {
      len++;
      lps[i] = len;
      i++;
    } else if (len !== 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0;
      i++;
    }
  }

  const hits: number[] = [];
  let i = 0;
  let j = 0;
  while (i < text.length) {
    if (text[i] === pattern[j]) {
      i++;
      j++;
      if (j === pattern.length) {
        hits.push(i - j);
        j = lps[j - 1];
      }
    } else if (j !== 0) {
      j = lps[j - 1];
    } else {
      i++;
    }
  }
  return hits;
}

/**
 * Stable partition: elements with pred(x) === true precede false elements, preserving relative order.
 * Returns the partition index (first false element).
 */
export function partitionStable<T>(arr: T[], pred: Predicate<T>): number {
  const trues: T[] = [];
  const falses: T[] = [];
  for (const item of arr) {
    if (pred(item)) trues.push(item);
    else falses.push(item);
  }
  for (let i = 0; i < trues.length; i++) arr[i] = trues[i];
  for (let i = 0; i < falses.length; i++) arr[trues.length + i] = falses[i];
  return trues.length;
}

/**
 * Sean Parent's gather: clusters all elements matching pred stably around pivotIdx.
 * Returns [lo, hi) half-open bounds of the gathered cluster.
 */
export function gather<T>(arr: T[], pivotIdx: number, pred: Predicate<T>): [number, number] {
  const p = Math.max(0, Math.min(arr.length, pivotIdx));
  const left = arr.slice(0, p);
  const right = arr.slice(p);

  const leftFalse = left.filter((x) => !pred(x));
  const leftTrue = left.filter((x) => pred(x));
  const rightTrue = right.filter((x) => pred(x));
  const rightFalse = right.filter((x) => !pred(x));

  const rebuilt = [...leftFalse, ...leftTrue, ...rightTrue, ...rightFalse];
  for (let i = 0; i < rebuilt.length; i++) arr[i] = rebuilt[i];

  const lo = leftFalse.length;
  const hi = lo + leftTrue.length + rightTrue.length;
  return [lo, hi];
}

/**
 * Sean Parent's slide: moves contiguous range [first, last) to position pos.
 * Returns new [lo, hi) half-open range of the moved elements.
 */
export function slide<T>(arr: T[], first: number, last: number, pos: number): [number, number] {
  const f = Math.max(0, Math.min(arr.length, first));
  const l = Math.max(f, Math.min(arr.length, last));
  const p = Math.max(0, Math.min(arr.length, pos));

  if (p < f) {
    const moved = arr.slice(f, l);
    const middle = arr.slice(p, f);
    for (let i = 0; i < moved.length; i++) arr[p + i] = moved[i];
    for (let i = 0; i < middle.length; i++) arr[p + moved.length + i] = middle[i];
    return [p, p + moved.length];
  }
  if (p > l) {
    const moved = arr.slice(f, l);
    const middle = arr.slice(l, p);
    for (let i = 0; i < middle.length; i++) arr[f + i] = middle[i];
    for (let i = 0; i < moved.length; i++) arr[f + middle.length + i] = moved[i];
    return [f + middle.length, f + middle.length + moved.length];
  }
  return [f, l];
}

function reverseRange<T>(arr: T[], lo: number, hi: number): void {
  let l = lo;
  let r = hi - 1;
  while (l < r) {
    const t = arr[l];
    arr[l] = arr[r];
    arr[r] = t;
    l++;
    r--;
  }
}

/**
 * Howard Hinnant's in-place next_combination on [0, k) | [k, n).
 * Direct port of algorithms/combination.h: both halves stay sorted, and
 * returns false while rotating back to sorted order on wrap.
 */
export function nextCombination<T>(arr: T[], k: number, cmp: Comparator<T> = defaultCompare): boolean {
  let first1 = 0;
  const last1 = k;
  let first2 = k;
  const last2 = arr.length;

  if (first1 === last1 || first2 === last2) {
    return false;
  }

  let m1 = last1;
  let m2 = last2 - 1;
  while (--m1 !== first1 && !(cmp(arr[m1], arr[m2]) < 0)) {
    // scan backward for rightmost element smaller than last element of rest
  }
  const wrapped = m1 === first1 && !(cmp(arr[first1], arr[m2]) < 0);

  if (!wrapped) {
    while (first2 !== m2 && !(cmp(arr[m1], arr[first2]) < 0)) {
      first2++;
    }
    first1 = m1;
    const tmp = arr[first1];
    arr[first1] = arr[first2];
    arr[first2] = tmp;
    first1++;
    first2++;
  }

  if (first1 !== last1 && first2 !== last2) {
    m1 = last1;
    m2 = first2;
    while (m1 !== first1 && m2 !== last2) {
      m1--;
      const tmp = arr[m1];
      arr[m1] = arr[m2];
      arr[m2] = tmp;
      m2++;
    }
    reverseRange(arr, first1, m1);
    reverseRange(arr, first1, last1);
    reverseRange(arr, m2, last2);
    reverseRange(arr, first2, last2);
  }

  return !wrapped;
}

/**
 * Standard in-place lexicographical next_permutation.
 * Returns false and wraps back to ascending order when exhausted.
 */
export function nextPermutation<T>(arr: T[], cmp: Comparator<T> = defaultCompare): boolean {
  const n = arr.length;
  if (n < 2) return false;
  let i = n - 2;
  while (i >= 0 && cmp(arr[i], arr[i + 1]) >= 0) {
    i--;
  }
  if (i < 0) {
    arr.reverse();
    return false;
  }
  let j = n - 1;
  while (cmp(arr[i], arr[j]) >= 0) {
    j--;
  }
  [arr[i], arr[j]] = [arr[j], arr[i]];
  let l = i + 1;
  let r = n - 1;
  while (l < r) {
    [arr[l], arr[r]] = [arr[r], arr[l]];
    l++;
    r--;
  }
  return true;
}

/**
 * Stein's binary GCD algorithm: mt::stein_gcd
 */
export function steinGcd(aIn: number, bIn: number): number {
  let a = Math.abs(Math.trunc(aIn));
  let b = Math.abs(Math.trunc(bIn));
  if (a === 0) return b;
  if (b === 0) return a;
  let shift = 0;
  while (((a | b) & 1) === 0) {
    a >>= 1;
    b >>= 1;
    shift++;
  }
  while ((a & 1) === 0) a >>= 1;
  do {
    while ((b & 1) === 0) b >>= 1;
    if (a > b) {
      const t = a;
      a = b;
      b = t;
    }
    b -= a;
  } while (b !== 0);
  return a << shift;
}

/**
 * Extended Euclidean GCD returning { g, x, y } such that a*x + b*y === g.
 */
export function extendedGcd(a: number, b: number): { g: number; x: number; y: number } {
  let oldR = Math.trunc(a);
  let r = Math.trunc(b);
  let oldS = 1;
  let s = 0;
  let oldT = 0;
  let t = 1;
  while (r !== 0) {
    const q = Math.trunc(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  if (oldR < 0) {
    return { g: -oldR, x: -oldS, y: -oldT };
  }
  return { g: oldR, x: oldS, y: oldT };
}

/**
 * Text & string extension algorithms (algorithms/text.h & extensions/string_ext.h)
 */
export function lines(text: string): string[] {
  if (text.length === 0) return [];
  return text.split('\n');
}

export function unlines(rows: readonly string[]): string {
  return rows.join('\n');
}

export function words(text: string): string[] {
  const trimmed = text.trim();
  if (trimmed.length === 0) return [];
  return trimmed.split(/\s+/);
}

export function unwords(tokens: readonly string[]): string {
  return tokens.join(' ');
}

export function groupBy<T>(xs: readonly T[], eq: (a: T, b: T) => boolean = (a, b) => a === b): T[][] {
  if (xs.length === 0) return [];
  const groups: T[][] = [[xs[0]]];
  for (let i = 1; i < xs.length; i++) {
    const lastGroup = groups[groups.length - 1];
    if (eq(lastGroup[lastGroup.length - 1], xs[i])) {
      lastGroup.push(xs[i]);
    } else {
      groups.push([xs[i]]);
    }
  }
  return groups;
}

export function startsWith(text: string, prefix: string): boolean {
  return text.startsWith(prefix);
}

export function sanitize(text: string): string {
  return text.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

export function isPalindrome(text: string): boolean {
  let l = 0;
  let r = text.length - 1;
  while (l < r) {
    if (text[l] !== text[r]) return false;
    l++;
    r--;
  }
  return true;
}

/**
 * Instrumented adaptive merge sort modeling mt::sort_n_adaptive with a scratch buffer budget.
 */
export function sortNAdaptiveInstrumented(
  input: readonly number[],
  bufferCapacity: number,
): { sorted: number[]; moves: number; comps: number; isSorted: boolean } {
  const arr = [...input];
  const bufCap = Math.max(1, Math.trunc(bufferCapacity));
  let moves = 0;
  let comps = 0;

  const cmp = (a: number, b: number): boolean => {
    comps++;
    return a < b;
  };

  const insertionSort = (lo: number, hi: number): void => {
    for (let i = lo + 1; i < hi; i++) {
      const key = arr[i];
      moves++;
      let j = i - 1;
      while (j >= lo && cmp(key, arr[j])) {
        arr[j + 1] = arr[j];
        moves++;
        j--;
      }
      arr[j + 1] = key;
      moves++;
    }
  };

  const reverseRange = (lo: number, hi: number): void => {
    let l = lo;
    let r = hi - 1;
    while (l < r) {
      const t = arr[l];
      arr[l] = arr[r];
      arr[r] = t;
      moves += 3;
      l++;
      r--;
    }
  };

  const rotateRange = (lo: number, mid: number, hi: number): void => {
    if (lo >= mid || mid >= hi) return;
    reverseRange(lo, mid);
    reverseRange(mid, hi);
    reverseRange(lo, hi);
  };

  const lowerBound = (lo: number, hi: number, val: number): number => {
    let l = lo;
    let r = hi;
    while (l < r) {
      const m = l + ((r - l) >> 1);
      if (cmp(arr[m], val)) l = m + 1;
      else r = m;
    }
    return l;
  };

  const upperBound = (lo: number, hi: number, val: number): number => {
    let l = lo;
    let r = hi;
    while (l < r) {
      const m = l + ((r - l) >> 1);
      if (!cmp(val, arr[m])) l = m + 1;
      else r = m;
    }
    return l;
  };

  const mergeWithBuffer = (lo: number, mid: number, hi: number): void => {
    const leftLen = mid - lo;
    const buf = new Array<number>(leftLen);
    for (let i = 0; i < leftLen; i++) {
      buf[i] = arr[lo + i];
      moves++;
    }
    let i = 0;
    let j = mid;
    let out = lo;
    while (i < leftLen && j < hi) {
      if (cmp(arr[j], buf[i])) {
        arr[out++] = arr[j++];
        moves++;
      } else {
        arr[out++] = buf[i++];
        moves++;
      }
    }
    while (i < leftLen) {
      arr[out++] = buf[i++];
      moves++;
    }
  };

  const mergeAdaptive = (lo: number, mid: number, hi: number): void => {
    const leftLen = mid - lo;
    const rightLen = hi - mid;
    if (leftLen === 0 || rightLen === 0) return;
    if (!cmp(arr[mid], arr[mid - 1])) return;
    if (leftLen <= bufCap) {
      mergeWithBuffer(lo, mid, hi);
      return;
    }
    if (leftLen + rightLen <= 16) {
      insertionSort(lo, hi);
      return;
    }
    let firstCut: number;
    let secondCut: number;
    if (leftLen >= rightLen) {
      firstCut = lo + (leftLen >> 1);
      secondCut = lowerBound(mid, hi, arr[firstCut]);
    } else {
      secondCut = mid + (rightLen >> 1);
      firstCut = upperBound(lo, mid, arr[secondCut]);
    }
    rotateRange(firstCut, mid, secondCut);
    const newMid = firstCut + (secondCut - mid);
    mergeAdaptive(lo, firstCut, newMid);
    mergeAdaptive(newMid, secondCut, hi);
  };

  const sortRange = (lo: number, hi: number): void => {
    const len = hi - lo;
    if (len <= 16) {
      insertionSort(lo, hi);
      return;
    }
    const mid = lo + (len >> 1);
    sortRange(lo, mid);
    sortRange(mid, hi);
    mergeAdaptive(lo, mid, hi);
  };

  sortRange(0, arr.length);

  let isSorted = true;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] < arr[i - 1]) {
      isSorted = false;
      break;
    }
  }
  return { sorted: arr, moves, comps, isSorted };
}
