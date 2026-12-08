import { Plus, RefreshCw, RotateCcw, Search, Trash2 } from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import { HTable, HTableProbeResult, Rope, RopeTreeSnapshot } from '../mt/containers';
import {
  BloomFilter,
  FenwickTree,
  LRUCache,
  MonoidOpKind,
  RadixTrie,
  RadixTrieNodeSnapshot,
  SegmentTree,
  SparseTable,
  getMonoidConfig,
} from '../mt/modern';

/* ============================================================================
 * 1. AVL-Balanced Rope Tree Visualizer
 * ============================================================================ */

interface LayoutNode {
  snap: RopeTreeSnapshot;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
}

function layoutRopeTree(root: RopeTreeSnapshot | null): { nodes: LayoutNode[]; width: number; height: number } {
  if (!root) return { nodes: [], width: 520, height: 180 };
  const nodes: LayoutNode[] = [];
  let leafX = 0;

  const assign = (
    node: RopeTreeSnapshot,
    depth: number,
  ): { x: number; y: number; entry: LayoutNode } => {
    const y = 32 + depth * 58;
    if (node.kind === 'leaf') {
      const x = 52 + leafX * 92;
      leafX++;
      const entry: LayoutNode = { snap: node, x, y };
      nodes.push(entry);
      return { x, y, entry };
    }
    const leftRes = assign(node.left!, depth + 1);
    const rightRes = assign(node.right!, depth + 1);
    const x = (leftRes.x + rightRes.x) / 2;
    leftRes.entry.parentX = x;
    leftRes.entry.parentY = y;
    rightRes.entry.parentX = x;
    rightRes.entry.parentY = y;
    const entry: LayoutNode = { snap: node, x, y };
    nodes.push(entry);
    return { x, y, entry };
  };

  assign(root, 0);
  const maxX = Math.max(...nodes.map((n) => n.x), 420) + 64;
  const maxY = Math.max(...nodes.map((n) => n.y), 140) + 46;
  return { nodes, width: maxX, height: maxY };
}

const DEFAULT_ROPE_CHUNKS = ['STL++ ', 'AVL ', 'Rope ', 'keeps ', 'O(log n) ', 'depth'];

function buildRopeFromChunks(chunks: readonly string[]): Rope {
  let r = new Rope();
  for (const c of chunks) {
    if (c.length > 0) r = Rope.concat(r, new Rope(c));
  }
  return r;
}

export function AvlRopePanel() {
  const [chunks, setChunks] = useState<string[]>(DEFAULT_ROPE_CHUNKS);
  const [newChunk, setNewChunk] = useState(' C++23');
  const [queryIdx, setQueryIdx] = useState(11);

  const rope = useMemo(() => buildRopeFromChunks(chunks), [chunks]);
  const treeSnap = useMemo(() => rope.inspectTree(), [rope]);
  const safeIdx = rope.size() > 0 ? Math.max(0, Math.min(queryIdx, rope.size() - 1)) : 0;
  const lookup = useMemo(
    () => (rope.size() > 0 ? rope.atWithPath(safeIdx) : null),
    [rope, safeIdx],
  );
  const pathSet = useMemo(() => new Set(lookup?.pathIds ?? []), [lookup]);
  const layout = useMemo(() => layoutRopeTree(treeSnap), [treeSnap]);

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Persistent AVL concatenation tree (<code className="text-slate-800">|hl - hr| ≤ 1</code>) — appending chunks
          rebalances via functional rotations without mutating prior roots.
        </p>
        <div className="font-mono text-xs text-slate-600 tabular-nums">
          size={rope.size()} · height={rope.depth()} · balanced={String(rope.isBalanced())}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Chunk to concat
          <input
            type="text"
            maxLength={14}
            value={newChunk}
            onChange={(e) => setNewChunk(e.target.value)}
            className="w-36 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            if (!newChunk) return;
            setChunks((prev) => [...prev.slice(-11), newChunk]);
          }}
          className="inline-flex items-center gap-1 rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
        >
          <Plus className="h-3.5 w-3.5" />
          Append Chunk
        </button>

        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Trace at({safeIdx}) = &apos;{lookup?.char ?? ''}&apos;
          <input
            type="range"
            min={0}
            max={Math.max(0, rope.size() - 1)}
            value={safeIdx}
            onChange={(e) => setQueryIdx(Number(e.target.value))}
            className="w-44 accent-[#123a6b]"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            setChunks(DEFAULT_ROPE_CHUNKS);
            setQueryIdx(11);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* AVL Rope SVG */}
      <div className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50/70 p-3">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="min-w-[460px] w-full max-h-[280px]"
          role="img"
          aria-label="AVL balanced rope tree diagram"
        >
          {layout.nodes.map((n) =>
            n.parentX !== undefined && n.parentY !== undefined ? (
              <line
                key={`e-${n.snap.id}`}
                x1={n.parentX}
                y1={n.parentY}
                x2={n.x}
                y2={n.y}
                stroke={pathSet.has(n.snap.id) ? '#123a6b' : '#cbd5e1'}
                strokeWidth={pathSet.has(n.snap.id) ? 2.5 : 1.5}
              />
            ) : null,
          )}
          {layout.nodes.map((n) => {
            const onPath = pathSet.has(n.snap.id);
            const isLeaf = n.snap.kind === 'leaf';
            return (
              <g key={n.snap.id}>
                {isLeaf ? (
                  <>
                    <rect
                      x={n.x - 38}
                      y={n.y - 16}
                      width={76}
                      height={32}
                      rx={5}
                      fill={onPath ? '#123a6b' : '#ffffff'}
                      stroke={onPath ? '#123a6b' : '#94a3b8'}
                      strokeWidth={onPath ? 2 : 1.25}
                    />
                    <text
                      x={n.x}
                      y={n.y - 1}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={600}
                      fill={onPath ? '#ffffff' : '#0f172a'}
                    >
                      &quot;{n.snap.text}&quot;
                    </text>
                    <text
                      x={n.x}
                      y={n.y + 11}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill={onPath ? '#cbd5e1' : '#64748b'}
                    >
                      len:{n.snap.length} h:{n.snap.height}
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={n.x - 34}
                      y={n.y - 16}
                      width={68}
                      height={32}
                      rx={16}
                      fill={onPath ? '#123a6b' : '#f3f7fc'}
                      stroke="#123a6b"
                      strokeWidth={onPath ? 2 : 1.25}
                    />
                    <text
                      x={n.x}
                      y={n.y - 1}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={700}
                      fill={onPath ? '#ffffff' : '#123a6b'}
                    >
                      w:{n.snap.weight} len:{n.snap.length}
                    </text>
                    <text
                      x={n.x}
                      y={n.y + 11}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="JetBrains Mono, monospace"
                      fill={onPath ? '#cbd5e1' : '#475569'}
                    >
                      h:{n.snap.height} bf:{n.snap.balanceFactor >= 0 ? `+${n.snap.balanceFactor}` : n.snap.balanceFactor}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Lookup Decision Trace */}
      {lookup && (
        <div className="rounded-md border border-slate-200 bg-white p-3.5 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">
              at({safeIdx}) Descent Trace ({lookup.steps.length} hops)
            </span>
            <span className="font-mono text-slate-600">Full text: &quot;{rope.toString()}&quot;</span>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-[11px] text-slate-700">
            {lookup.steps.map((s, idx) => (
              <span key={idx} className="rounded border border-slate-200 bg-slate-50 px-2 py-1">
                {s.nodeId}: {s.decision}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. Open-Addressing HTable Bucket & Tombstone Inspector
 * ============================================================================ */

function seedHTable(): HTable<number> {
  const ht = new HTable<number>(8);
  ht.insertOrAssign('power', 1024);
  ht.insertOrAssign('scan', 10);
  ht.insertOrAssign('rope', 34);
  ht.insertOrAssign('radix', 256);
  ht.eraseWithProbe('scan');
  return ht;
}

export function HTablePanel() {
  const [table, setTable] = useState<HTable<number>>(() => seedHTable());
  const [version, setVersion] = useState(0);
  const [keyInput, setKeyInput] = useState('fenwick');
  const [valInput, setValInput] = useState('42');
  const [lastProbe, setLastProbe] = useState<HTableProbeResult<number> | null>(null);

  void version;
  const slots = table.snapshot();
  const probeSet = new Set(lastProbe?.probes ?? []);

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Power-of-two linear probing (<code className="text-slate-800">hash &amp; (cap - 1)</code>) with explicit{' '}
          <code className="text-slate-800">tomb</code> markers. Tombstones keep probe chains intact until{' '}
          <code className="text-slate-800">rehash()</code> purges them.
        </p>
        <div className="font-mono text-xs text-slate-600 tabular-nums">
          size={table.size()} · tombstones={table.tombstones()} · cap={table.capacity()} · load=
          {(table.loadFactor() * 100).toFixed(0)}%
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2.5">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Key
          <input
            type="text"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            className="w-32 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Value
          <input
            type="number"
            value={valInput}
            onChange={(e) => setValInput(e.target.value)}
            className="w-20 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            const k = keyInput.trim();
            if (!k) return;
            const res = table.insertOrAssign(k, Number(valInput) || 0);
            setLastProbe(res);
            setVersion((v) => v + 1);
          }}
          className="inline-flex items-center gap-1 rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
        >
          <Plus className="h-3.5 w-3.5" />
          Insert / Assign
        </button>
        <button
          type="button"
          onClick={() => {
            const k = keyInput.trim();
            if (!k) return;
            setLastProbe(table.findWithProbe(k));
          }}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <Search className="h-3.5 w-3.5" />
          Find
        </button>
        <button
          type="button"
          onClick={() => {
            const k = keyInput.trim();
            if (!k) return;
            setLastProbe(table.eraseWithProbe(k));
            setVersion((v) => v + 1);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Erase (Tombstone)
        </button>
        <button
          type="button"
          onClick={() => {
            table.rehash(table.capacity());
            setLastProbe(null);
            setVersion((v) => v + 1);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Force Rehash
        </button>
        <button
          type="button"
          onClick={() => {
            setTable(seedHTable());
            setLastProbe(null);
            setVersion((v) => v + 1);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Bucket Array Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {slots.map((slot) => {
          const isProbed = probeSet.has(slot.index);
          const isLanding = lastProbe?.slotIndex === slot.index;
          return (
            <div
              key={slot.index}
              className={`rounded-md border p-2.5 font-mono text-xs transition-colors ${
                isLanding
                  ? 'border-[#123a6b] bg-[#123a6b] text-white'
                  : isProbed
                    ? 'border-[#123a6b] bg-[#f3f7fc] text-[#123a6b]'
                    : slot.state === 'tomb'
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : slot.state === 'filled'
                        ? 'border-slate-300 bg-white text-slate-900'
                        : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between text-[10px]">
                <span>[{slot.index}]</span>
                <span className="uppercase">{slot.state}</span>
              </div>
              <div className="mt-1.5 truncate font-semibold">
                {slot.state === 'filled' ? `${slot.key}: ${slot.value}` : slot.state === 'tomb' ? 'TOMB' : '—'}
              </div>
              <div className={`mt-1 text-[10px] ${isLanding ? 'text-slate-200' : 'text-slate-500'}`}>
                {slot.homeSlot !== undefined ? `home:${slot.homeSlot}` : 'open'}
              </div>
            </div>
          );
        })}
      </div>

      {lastProbe && (
        <div role="status" className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800">
          action={lastProbe.action} · key=&quot;{lastProbe.key}&quot; · hash=0x
          {lastProbe.hash.toString(16).padStart(8, '0')} · home={lastProbe.homeSlot} · probe chain=[
          {lastProbe.probes.join(' → ')}]
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. Monoid Range Trees Interactive Inspector (Segment / Fenwick / Sparse)
 * ============================================================================ */

export function MonoidTreesPanel() {
  const [arr, setArr] = useState<number[]>([6, 12, 4, 18, 9, 3, 15, 21]);
  const [opKind, setOpKind] = useState<MonoidOpKind>('sum');
  const [editIdx, setEditIdx] = useState(2);
  const [editVal, setEditVal] = useState('14');
  const [qL, setQL] = useState(1);
  const [qR, setQR] = useState(6);

  const cfg = getMonoidConfig(opKind);
  const seg = useMemo(() => new SegmentTree(arr, cfg.op, cfg.identity), [arr, cfg]);
  const bit = useMemo(() => new FenwickTree(arr), [arr]);
  const sparse = useMemo(() => (cfg.idempotent ? new SparseTable(arr, cfg.op) : null), [arr, cfg]);
  const visited = useMemo(() => new Set(seg.queryVisitedNodes(qL, qR)), [seg, qL, qR]);
  const nodes = seg.nodes();
  const offset = seg.leafOffset();

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Monoid Operation
          <select
            value={opKind}
            onChange={(e) => setOpKind(e.target.value as MonoidOpKind)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="sum">plus (+) · Group</option>
            <option value="min">minimum · Idempotent</option>
            <option value="max">maximum · Idempotent</option>
            <option value="gcd">stein_gcd · Idempotent</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Leaf Index
          <select
            value={editIdx}
            onChange={(e) => {
              const i = Number(e.target.value);
              setEditIdx(i);
              setEditVal(String(arr[i]));
            }}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
          >
            {arr.map((_, i) => (
              <option key={i} value={i}>
                [{i}] (cur {arr[i]})
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-600">
          New Value
          <input
            type="number"
            value={editVal}
            onChange={(e) => setEditVal(e.target.value)}
            className="w-20 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>

        <button
          type="button"
          onClick={() => {
            const v = Number(editVal);
            if (!Number.isFinite(v)) return;
            setArr((prev) => prev.map((x, idx) => (idx === editIdx ? Math.trunc(v) : x)));
          }}
          className="rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
        >
          Point Update
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <label className="flex items-center gap-1.5">
            L={qL}
            <input
              type="range"
              min={0}
              max={arr.length - 1}
              value={qL}
              onChange={(e) => {
                const nl = Number(e.target.value);
                setQL(nl);
                if (qR <= nl) setQR(nl + 1);
              }}
              className="w-20 accent-[#123a6b]"
            />
          </label>
          <label className="flex items-center gap-1.5">
            R={qR}
            <input
              type="range"
              min={qL + 1}
              max={arr.length}
              value={qR}
              onChange={(e) => setQR(Number(e.target.value))}
              className="w-20 accent-[#123a6b]"
            />
          </label>
        </div>
      </div>

      {/* Segment Tree 1-indexed Heap Layers */}
      <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 overflow-x-auto">
        <div className="text-xs font-medium text-slate-700">
          Bottom-up Segment Tree Heap (1-indexed; navy nodes combined for query[{qL}, {qR}) = {seg.query(qL, qR)})
        </div>
        {[1, 2, 4, 8].map((startIdx) => {
          if (startIdx >= offset * 2) return null;
          const endIdx = Math.min(startIdx * 2, offset * 2);
          return (
            <div key={startIdx} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${endIdx - startIdx}, minmax(36px, 1fr))` }}>
              {Array.from({ length: endIdx - startIdx }, (_, k) => {
                const nodeIdx = startIdx + k;
                const active = visited.has(nodeIdx);
                const val = nodes[nodeIdx];
                return (
                  <div
                    key={nodeIdx}
                    className={`rounded border py-1.5 text-center font-mono text-xs tabular-nums ${
                      active
                        ? 'border-[#123a6b] bg-[#123a6b] text-white font-semibold'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <div className={`text-[9px] ${active ? 'text-slate-200' : 'text-slate-400'}`}>#{nodeIdx}</div>
                    <div>{Number.isFinite(val) ? val : 'id'}</div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Synchronized Fenwick & Sparse Table Readout */}
      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <div className="rounded-md border border-slate-200 bg-white p-3.5 space-y-1.5">
          <div className="font-mono font-semibold text-slate-900">Fenwick Tree (BIT 1..{arr.length})</div>
          <div className="font-mono text-slate-700 tabular-nums">
            bit[] = [{bit.tree().slice(1).join(', ')}]
          </div>
          <div className="font-mono text-[#123a6b] tabular-nums">
            range_query({qL}, {qR}) = {bit.rangeQuery(qL, qR)} (additive group)
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-3.5 space-y-1.5">
          <div className="font-mono font-semibold text-slate-900">Sparse Table (O(1) Idempotent RMQ/GCD)</div>
          {sparse ? (
            <>
              <div className="font-mono text-slate-700 tabular-nums">
                levels={sparse.levels()} · query({qL}, {qR}) ={' '}
                <span className="font-semibold text-[#123a6b]">{sparse.query(qL, qR)}</span>
              </div>
              <div className="text-slate-500">
                1-operation overlap at k={sparse.querySpans(qL, qR).k} (span {sparse.querySpans(qL, qR).spanLen})
              </div>
            </>
          ) : (
            <div className="text-slate-500">Switch functor to minimum, maximum, or stein_gcd to inspect O(1) Sparse Table.</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Prefix, Probabilistic & Cache Sandbox (Radix Trie, Bloom Filter, LRU)
 * ============================================================================ */

function renderTrieNode(node: RadixTrieNodeSnapshot<number>, depth = 0): ReactNode {
  return (
    <div key={`${depth}-${node.label}`} className={depth > 0 ? 'ml-4 border-l border-slate-200 pl-3 mt-1.5' : ''}>
      <div className="inline-flex items-center gap-2 rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs">
        <span className="font-semibold text-[#123a6b]">{node.label}</span>
        {node.hasValue && <span className="text-emerald-700">val={node.value}</span>}
      </div>
      {node.children.map((ch) => renderTrieNode(ch, depth + 1))}
    </div>
  );
}

export function PrefixCachePanel() {
  const [subTab, setSubTab] = useState<'trie' | 'bloom' | 'lru'>('trie');

  // Radix Trie state
  const [trie] = useState(() => {
    const t = new RadixTrie<number>();
    ['radix', 'range', 'random', 'rope', 'ring_buffer', 'reduce'].forEach((w, i) => t.insert(w, i + 1));
    return t;
  });
  const [trieVer, setTrieVer] = useState(0);
  const [trieWord, setTrieWord] = useState('rotate');
  const [triePrefix, setTriePrefix] = useState('ra');

  // Bloom Filter state
  const [bloom] = useState(() => {
    const bf = new BloomFilter(64, 3);
    ['segment', 'fenwick', 'sparse', 'kruskal', 'tarjan'].forEach((w) => bf.insert(w));
    return bf;
  });
  const [bloomVer, setBloomVer] = useState(0);
  const [bloomKey, setBloomKey] = useState('dijkstra');
  const [bloomProbe, setBloomProbe] = useState<{ key: string; result: boolean; indices: number[] } | null>(null);

  // LRU Cache state
  const [lru] = useState(() => {
    const c = new LRUCache<string, string>(4);
    c.put('rope.h', 'AVL tree');
    c.put('htable.h', 'Open addr');
    c.put('graph.h', 'CSR + Adj');
    return c;
  });
  const [lruVer, setLruVer] = useState(0);
  const [lruKey, setLruKey] = useState('radix_trie.h');
  const [lruVal, setLruVal] = useState('Patricia');
  const [lruNote, setLruNote] = useState('Capacity 4. get() promotes to MRU; put() evicts LRU tail.');

  void trieVer;
  void bloomVer;
  void lruVer;

  const trieMatches = trie.startsWithPrefix(triePrefix);
  const bloomBits = bloom.snapshot();
  const bloomHighlight = new Set(bloomProbe?.indices ?? []);

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-1 w-fit" role="tablist" aria-label="Prefix and cache structures">
        {(
          [
            ['trie', 'Radix Trie'],
            ['bloom', 'Bloom Filter'],
            ['lru', 'LRU Cache'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={subTab === id}
            onClick={() => setSubTab(id)}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              subTab === id ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'trie' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Key
              <input
                type="text"
                value={trieWord}
                onChange={(e) => setTrieWord(e.target.value)}
                className="w-36 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const k = trieWord.trim();
                if (!k) return;
                trie.insert(k, trie.size() + 1);
                setTrieVer((v) => v + 1);
              }}
              className="rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
            >
              Insert
            </button>
            <button
              type="button"
              onClick={() => {
                const k = trieWord.trim();
                if (!k) return;
                trie.erase(k);
                setTrieVer((v) => v + 1);
              }}
              className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              Erase
            </button>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Prefix Autocomplete
              <input
                type="text"
                value={triePrefix}
                onChange={(e) => setTriePrefix(e.target.value)}
                className="w-32 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 overflow-x-auto">
              <div className="mb-2 text-xs font-medium text-slate-700">
                Compressed Patricia Edges ({trie.size()} keys)
              </div>
              {renderTrieNode(trie.snapshot())}
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-3.5 space-y-2">
              <div className="text-xs font-medium text-slate-700">
                starts_with_prefix(&quot;{triePrefix}&quot;) → {trieMatches.length} matches
              </div>
              <div className="divide-y divide-slate-100 font-mono text-xs">
                {trieMatches.length === 0 ? (
                  <div className="py-4 text-slate-500">No keys match this prefix.</div>
                ) : (
                  trieMatches.map((m) => (
                    <div key={m.key} className="flex justify-between py-1.5">
                      <span className="text-slate-900">{m.key}</span>
                      <span className="text-[#123a6b]">#{m.value}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'bloom' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Token
              <input
                type="text"
                value={bloomKey}
                onChange={(e) => setBloomKey(e.target.value)}
                className="w-36 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const k = bloomKey.trim();
                if (!k) return;
                const indices = bloom.insert(k);
                setBloomProbe({ key: k, result: true, indices });
                setBloomVer((v) => v + 1);
              }}
              className="rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
            >
              Insert Key
            </button>
            <button
              type="button"
              onClick={() => {
                const k = bloomKey.trim();
                if (!k) return;
                const res = bloom.possiblyContains(k);
                setBloomProbe({ key: k, ...res });
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              possibly_contains()
            </button>
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              bits={bloom.setBitsCount()}/{bloom.bitCount()} · k={bloom.hashCount()} · est FP=
              {(bloom.estimatedFalsePositiveRate() * 100).toFixed(2)}%
            </div>
          </div>

          <div className="grid grid-cols-8 sm:grid-cols-16 gap-1">
            {bloomBits.map((bit, idx) => {
              const probed = bloomHighlight.has(idx);
              return (
                <div
                  key={idx}
                  className={`rounded border py-1 text-center font-mono text-[10px] tabular-nums ${
                    probed
                      ? 'border-[#123a6b] bg-[#123a6b] text-white font-bold'
                      : bit === 1
                        ? 'border-[#123a6b]/40 bg-[#f3f7fc] text-[#123a6b] font-semibold'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {idx}
                </div>
              );
            })}
          </div>

          {bloomProbe && (
            <div role="status" className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-800">
              key=&quot;{bloomProbe.key}&quot; · bit probes=[{bloomProbe.indices.join(', ')}] →{' '}
              {bloomProbe.result ? 'possibly present (all k bits set)' : 'definitely absent (0-bit found)'}
            </div>
          )}
        </div>
      )}

      {subTab === 'lru' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Key
              <input
                type="text"
                value={lruKey}
                onChange={(e) => setLruKey(e.target.value)}
                className="w-36 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-600">
              Value
              <input
                type="text"
                value={lruVal}
                onChange={(e) => setLruVal(e.target.value)}
                className="w-32 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const k = lruKey.trim();
                if (!k) return;
                const { evicted } = lru.put(k, lruVal.trim() || 'v');
                setLruNote(
                  evicted
                    ? `put("${k}") promoted to MRU · evicted LRU "${evicted[0]}"`
                    : `put("${k}") placed at MRU head`,
                );
                setLruVer((v) => v + 1);
              }}
              className="rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
            >
              put()
            </button>
            <button
              type="button"
              onClick={() => {
                const k = lruKey.trim();
                if (!k) return;
                const hit = lru.get(k);
                setLruNote(hit !== undefined ? `get("${k}") → HIT ("${hit}"), promoted to MRU` : `get("${k}") → MISS`);
                setLruVer((v) => v + 1);
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              get()
            </button>
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              size={lru.size()}/{lru.capacity()} · hits={lru.hits()} · misses={lru.misses()} · evictions=
              {lru.evictions()}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-4">
            {lru.entriesMRU().map(([k, v], idx) => (
              <div
                key={k}
                className={`rounded-md border p-3 font-mono text-xs ${
                  idx === 0 ? 'border-[#123a6b] bg-[#f3f7fc] text-[#123a6b]' : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <div className="text-[10px] text-slate-500">
                  {idx === 0 ? 'MRU (Head)' : idx === lru.size() - 1 ? 'LRU (Next Evict)' : `Rank #${idx + 1}`}
                </div>
                <div className="mt-1 font-semibold truncate">{k}</div>
                <div className="mt-0.5 text-[11px] text-slate-600 truncate">{v}</div>
              </div>
            ))}
          </div>

          <div role="status" className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-800">
            {lruNote}
          </div>
        </div>
      )}
    </div>
  );
}
