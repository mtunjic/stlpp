import { useMemo, useState } from 'react';
import {
  GRAPH_PRESETS,
  GraphPreset,
  MonoidOpKind,
  SegmentTree,
  SparseTable,
  FenwickTree,
  bfsGraph,
  buildPresetGraph,
  dijkstraGraph,
  editDistance,
  gallopLowerBound,
  getMonoidConfig,
  kWayMerge,
  kruskalMst,
  quickselectN,
  radixSortWithPasses,
  setDifference,
  setSymmetricDifference,
  sieveOfEratosthenes,
  tarjanScc,
  topologicalSortGraph,
} from '../mt/modern';

/* ============================================================================
 * Demo 15 — Weighted & CSR Graph Algorithms
 * ============================================================================ */

type GraphAlgoTab = 'bfs' | 'topo' | 'dijkstra' | 'kruskal' | 'scc';

const SCC_COLORS = ['#123a6b', '#047857', '#b45309', '#7c3aed', '#be123c', '#0f766e'];

export function GraphOpsDemoPanel({
  presetId: controlledPresetId,
  onPresetChange,
}: {
  presetId?: GraphPreset['id'];
  onPresetChange?: (id: GraphPreset['id']) => void;
}) {
  const [internalPresetId, setInternalPresetId] = useState<GraphPreset['id']>('dag');
  const presetId = controlledPresetId ?? internalPresetId;
  const setPresetId = (id: GraphPreset['id']) => {
    setInternalPresetId(id);
    onPresetChange?.(id);
  };
  const [algoTab, setAlgoTab] = useState<GraphAlgoTab>('dijkstra');
  const [source, setSource] = useState(0);

  const preset = useMemo(
    () => GRAPH_PRESETS.find((p) => p.id === presetId) ?? GRAPH_PRESETS[0],
    [presetId],
  );
  const safeSource = Math.min(source, preset.nodes.length - 1);

  const { csr, bfs, topo, dijkstra, mst, scc, transcript } = useMemo(() => {
    const built = buildPresetGraph(preset);
    const bfsRes = bfsGraph(built.csr, safeSource);
    const topoRes = topologicalSortGraph(built.csr);
    const dijkstraRes = dijkstraGraph(built.csr, safeSource);
    const mstRes = kruskalMst(preset.nodes.length, preset.edges);
    const sccRes = tarjanScc(built.csr);

    const lines = [
      `== Weighted & CSR Graph Algorithms (${preset.title}) ==`,
      `CSR offsets[${built.csr.offsets.length}]: [${built.csr.offsets.join(', ')}]`,
      `CSR targets[${built.csr.targets.length}]: [${built.csr.targets.join(', ')}]`,
      '',
      `BFS from ${preset.nodes[safeSource].label}: order = [${bfsRes.visitOrder.map((v) => preset.nodes[v].label).join(' → ')}]`,
      topoRes.ok
        ? `topological_sort → ok: [${topoRes.order.map((v) => preset.nodes[v].label).join(' → ')}]`
        : `topological_sort → std::unexpected(graph_error::${topoRes.error}) (settled ${topoRes.visitedCount}/${preset.nodes.length})`,
      dijkstraRes.ok
        ? `dijkstra(${preset.nodes[safeSource].label}) → dist = [${dijkstraRes.distance
            .map((d) => (Number.isFinite(d) ? d : '∞'))
            .join(', ')}]`
        : `dijkstra → error(${dijkstraRes.error})`,
      `kruskal_mst → total_weight = ${mstRes.totalWeight}, edges = ${mstRes.edges.length}, connected = ${mstRes.connected}`,
      `tarjan_scc → ${sccRes.components.length} components: ${sccRes.components
        .map((c) => `{${c.map((v) => preset.nodes[v].label).join(',')}}`)
        .join(' ')}`,
    ];
    return {
      csr: built.csr,
      bfs: bfsRes,
      topo: topoRes,
      dijkstra: dijkstraRes,
      mst: mstRes,
      scc: sccRes,
      transcript: lines.join('\n'),
    };
  }, [preset, safeSource]);

  // Transcript is synchronized via controlled presetId in DemosView
  void transcript;

  const highlightedEdges = useMemo(() => {
    const set = new Set<string>();
    const addEdge = (u: number, v: number) => {
      set.add(`${u}-${v}`);
      if (!preset.directed) set.add(`${v}-${u}`);
    };
    if (algoTab === 'bfs') {
      bfs.parent.forEach((p, v) => {
        if (p !== -1) addEdge(p, v);
      });
    } else if (algoTab === 'dijkstra' && dijkstra.ok) {
      dijkstra.parent.forEach((p, v) => {
        if (p !== -1) addEdge(p, v);
      });
    } else if (algoTab === 'kruskal') {
      mst.edges.forEach((e) => {
        set.add(`${e.from}-${e.to}`);
        set.add(`${e.to}-${e.from}`);
      });
    }
    return set;
  }, [algoTab, bfs, dijkstra, mst, preset.directed]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Graph preset">
          {GRAPH_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPresetId(p.id);
                setSource(0);
              }}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                presetId === p.id
                  ? 'border-[#123a6b] bg-[#f3f7fc] text-[#123a6b]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <span>Source</span>
          <select
            aria-label="Graph source vertex"
            value={safeSource}
            onChange={(e) => setSource(Number(e.target.value))}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-900"
          >
            {preset.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id}: {n.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-1" role="tablist" aria-label="Graph algorithm">
        {(
          [
            ['bfs', 'BFS'],
            ['topo', 'Topological Sort'],
            ['dijkstra', 'Dijkstra'],
            ['kruskal', 'Kruskal MST'],
            ['scc', 'Tarjan SCC'],
          ] as Array<[GraphAlgoTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={algoTab === id}
            onClick={() => setAlgoTab(id)}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              algoTab === id ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
          <svg
            viewBox="0 0 540 230"
            className="w-full h-auto"
            role="img"
            aria-label={`${preset.title} graph visualization`}
          >
            <defs>
              <marker
                id="graph-arrow-slate"
                viewBox="0 0 10 10"
                refX="34"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
              </marker>
              <marker
                id="graph-arrow-navy"
                viewBox="0 0 10 10"
                refX="34"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#123a6b" />
              </marker>
            </defs>

            {preset.edges.map((e, idx) => {
              const u = preset.nodes[e.from];
              const v = preset.nodes[e.to];
              const isActive = highlightedEdges.has(`${e.from}-${e.to}`);
              const mx = (u.x + v.x) / 2;
              const my = (u.y + v.y) / 2 - 8;
              return (
                <g key={idx}>
                  <line
                    x1={u.x}
                    y1={u.y}
                    x2={v.x}
                    y2={v.y}
                    stroke={isActive ? '#123a6b' : '#cbd5e1'}
                    strokeWidth={isActive ? 2.5 : 1.5}
                    markerEnd={
                      preset.directed
                        ? isActive
                          ? 'url(#graph-arrow-navy)'
                          : 'url(#graph-arrow-slate)'
                        : undefined
                    }
                  />
                  <rect x={mx - 10} y={my - 9} width={20} height={15} rx={3} fill="#ffffff" stroke="#e2e8f0" />
                  <text
                    x={mx}
                    y={my + 2}
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fill={isActive ? '#123a6b' : '#475569'}
                    fontWeight={isActive ? 700 : 500}
                  >
                    {e.weight}
                  </text>
                </g>
              );
            })}

            {preset.nodes.map((node) => {
              let fill = '#ffffff';
              let stroke = '#123a6b';
              let textColor = '#0f172a';
              let subLabel = '';

              if (algoTab === 'scc') {
                const cid = scc.componentOf[node.id];
                const cColor = SCC_COLORS[cid % SCC_COLORS.length];
                fill = cColor;
                stroke = cColor;
                textColor = '#ffffff';
                subLabel = `C${cid}`;
              } else if (algoTab === 'bfs') {
                const d = bfs.distance[node.id];
                if (node.id === safeSource) {
                  fill = '#123a6b';
                  textColor = '#ffffff';
                } else if (d >= 0) {
                  fill = '#f3f7fc';
                }
                subLabel = d >= 0 ? `d=${d}` : '∞';
              } else if (algoTab === 'dijkstra' && dijkstra.ok) {
                const d = dijkstra.distance[node.id];
                if (node.id === safeSource) {
                  fill = '#123a6b';
                  textColor = '#ffffff';
                } else if (Number.isFinite(d)) {
                  fill = '#f3f7fc';
                }
                subLabel = Number.isFinite(d) ? `d=${d}` : '∞';
              } else if (algoTab === 'topo') {
                if (topo.ok) {
                  const rank = topo.order.indexOf(node.id);
                  subLabel = `#${rank + 1}`;
                  fill = '#f3f7fc';
                } else {
                  subLabel = 'cycle';
                  stroke = '#be123c';
                }
              } else if (algoTab === 'kruskal') {
                fill = '#f3f7fc';
                subLabel = `v${node.id}`;
              }

              const boxW = Math.max(54, node.label.length * 7.2 + 16);
              return (
                <g key={node.id}>
                  <rect
                    x={node.x - boxW / 2}
                    y={node.y - 18}
                    width={boxW}
                    height={36}
                    rx={18}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={2}
                  />
                  <text
                    x={node.x}
                    y={node.y - 1}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                    fill={textColor}
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 11}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fill={textColor === '#ffffff' ? '#cbd5e1' : '#64748b'}
                  >
                    {subLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Result & CSR Layout Inspector */}
        <div className="space-y-3 text-xs">
          {algoTab === 'topo' && !topo.ok && (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-rose-900">
              <div className="font-mono font-semibold">std::unexpected(cycle_detected)</div>
              <p className="mt-1 text-rose-800">
                Kahn&apos;s queue exhausted after {topo.visitedCount} of {preset.nodes.length} vertices — cycle proven in O(V+E).
              </p>
            </div>
          )}

          {algoTab === 'topo' && topo.ok && (
            <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-3">
              <div className="text-slate-500">Topological Order (std::expected ok)</div>
              <div className="mt-1 font-mono font-semibold text-[#123a6b]">
                {topo.order.map((v) => preset.nodes[v].label).join(' → ')}
              </div>
            </div>
          )}

          {algoTab === 'bfs' && (
            <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-3">
              <div className="text-slate-500">BFS Visit Order</div>
              <div className="mt-1 font-mono font-semibold text-[#123a6b]">
                {bfs.visitOrder.map((v) => preset.nodes[v].label).join(' → ')}
              </div>
            </div>
          )}

          {algoTab === 'dijkstra' && dijkstra.ok && (
            <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-3 space-y-1">
              <div className="text-slate-500">Shortest Distances from {preset.nodes[safeSource].label}</div>
              <div className="grid grid-cols-2 gap-1 font-mono tabular-nums text-slate-900">
                {preset.nodes.map((n) => (
                  <div key={n.id}>
                    {n.label}: <span className="font-semibold text-[#123a6b]">{Number.isFinite(dijkstra.distance[n.id]) ? dijkstra.distance[n.id] : '∞'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {algoTab === 'kruskal' && (
            <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-3 space-y-1">
              <div className="text-slate-500">Kruskal MST (mt::disjoint_set)</div>
              <div className="font-mono text-sm font-semibold text-[#123a6b] tabular-nums">
                Total Weight = {mst.totalWeight} ({mst.edges.length} edges)
              </div>
              <div className="font-mono text-[11px] text-slate-700">
                {mst.edges.map((e) => `${preset.nodes[e.from].label}-${preset.nodes[e.to].label}(${e.weight})`).join(', ')}
              </div>
            </div>
          )}

          {algoTab === 'scc' && (
            <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-3 space-y-1.5">
              <div className="text-slate-500">Tarjan SCCs ({scc.components.length} components)</div>
              {scc.components.map((comp, idx) => (
                <div key={idx} className="font-mono text-[11px] text-slate-800">
                  <span className="font-semibold" style={{ color: SCC_COLORS[idx % SCC_COLORS.length] }}>
                    C{idx}:
                  </span>{' '}
                  {'{'}
                  {comp.map((v) => preset.nodes[v].label).join(', ')}
                  {'}'}
                </div>
              ))}
            </div>
          )}

          <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2">
            <div className="font-semibold text-slate-900">Compressed Sparse Row (csr_graph)</div>
            <div className="font-mono text-[11px] text-slate-700 break-all tabular-nums">
              <span className="text-slate-500">offsets:</span> [{csr.offsets.join(', ')}]
            </div>
            <div className="font-mono text-[11px] text-slate-700 break-all tabular-nums">
              <span className="text-slate-500">targets:</span> [{csr.targets.join(', ')}]
            </div>
            <div className="font-mono text-[11px] text-slate-700 break-all tabular-nums">
              <span className="text-slate-500">weights:</span> [{csr.weights.join(', ')}]
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function getGraphOpsTranscript(presetId: GraphPreset['id'] = 'dag'): string {
  const preset = GRAPH_PRESETS.find((p) => p.id === presetId) ?? GRAPH_PRESETS[0];
  const { csr } = buildPresetGraph(preset);
  const topo = topologicalSortGraph(csr);
  const d = dijkstraGraph(csr, 0);
  const mst = kruskalMst(preset.nodes.length, preset.edges);
  const scc = tarjanScc(csr);
  return [
    `== Weighted & CSR Graph Algorithms (${preset.title}) ==`,
    `csr_graph: V=${csr.size()}, E=${csr.edgeCount()}`,
    `  offsets = [${csr.offsets.join(', ')}]`,
    `  targets = [${csr.targets.join(', ')}]`,
    topo.ok
      ? `topological_sort → ok: [${topo.order.map((v) => preset.nodes[v].label).join(' → ')}]`
      : `topological_sort → std::unexpected(graph_error::${topo.error})`,
    d.ok
      ? `dijkstra(0) → [${d.distance.map((x) => (Number.isFinite(x) ? x : '∞')).join(', ')}]`
      : `dijkstra(0) → error`,
    `kruskal_mst → weight=${mst.totalWeight}, edges=${mst.edges.length}`,
    `tarjan_scc → ${scc.components.length} components`,
  ].join('\n');
}

/* ============================================================================
 * Demo 16 — Monoid Range Structures
 * ============================================================================ */

export function MonoidRangeDemoPanel() {
  const [seqText, setSeqText] = useState('12, 4, 18, 6, 3, 24, 9, 15');
  const [opKind, setOpKind] = useState<MonoidOpKind>('sum');
  const [left, setLeft] = useState(1);
  const [right, setRight] = useState(6);

  const values = useMemo(() => {
    const parsed = seqText
      .split(/[\s,]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 16);
    return parsed.length > 0 ? parsed : [12, 4, 18, 6];
  }, [seqText]);

  const safeL = Math.max(0, Math.min(left, values.length - 1));
  const safeR = Math.max(safeL + 1, Math.min(right, values.length));
  const cfg = getMonoidConfig(opKind);

  const { segVal, visitedNodes, fenwickVal, sparseVal, sparseSpan } = useMemo(() => {
    const seg = new SegmentTree(values, cfg.op, cfg.identity);
    const sVal = seg.query(safeL, safeR);
    const visited = seg.queryVisitedNodes(safeL, safeR);
    const fVal = cfg.groupInvertible ? new FenwickTree(values).rangeQuery(safeL, safeR) : null;
    const sp = cfg.idempotent ? new SparseTable(values, cfg.op) : null;
    const spVal = sp ? sp.query(safeL, safeR) : null;
    const spSpan = sp ? sp.querySpans(safeL, safeR) : null;
    return {
      segVal: sVal,
      visitedNodes: visited,
      fenwickVal: fVal,
      sparseVal: spVal,
      sparseSpan: spSpan,
    };
  }, [values, cfg, safeL, safeR]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Array Values (up to 16 integers)
          <input
            type="text"
            value={seqText}
            onChange={(e) => setSeqText(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-slate-600">
          Algebraic Functor ({cfg.cppConcept})
          <select
            value={opKind}
            onChange={(e) => setOpKind(e.target.value as MonoidOpKind)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
          >
            <option value="sum">plus (+) — Group_operation</option>
            <option value="min">minimum — Idempotent_operation</option>
            <option value="max">maximum — Idempotent_operation</option>
            <option value="gcd">stein_gcd — Idempotent_operation</option>
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs text-slate-600">
            Range L ({safeL})
            <input
              type="range"
              min={0}
              max={Math.max(0, values.length - 1)}
              value={safeL}
              onChange={(e) => {
                const nextL = Number(e.target.value);
                setLeft(nextL);
                if (right <= nextL) setRight(nextL + 1);
              }}
              className="accent-[#123a6b]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-slate-600">
            Range R ({safeR})
            <input
              type="range"
              min={safeL + 1}
              max={values.length}
              value={safeR}
              onChange={(e) => setRight(Number(e.target.value))}
              className="accent-[#123a6b]"
            />
          </label>
        </div>
      </div>

      {/* Active Slice Visual Strip */}
      <div className="flex flex-wrap gap-1.5">
        {values.map((v, idx) => {
          const inRange = idx >= safeL && idx < safeR;
          return (
            <div
              key={idx}
              className={`flex min-w-12 flex-col items-center rounded border px-2 py-1.5 font-mono tabular-nums ${
                inRange
                  ? 'border-[#123a6b] bg-[#123a6b] text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <span className="text-sm font-semibold">{v}</span>
              <span className={`text-[10px] ${inRange ? 'text-slate-200' : 'text-slate-400'}`}>[{idx}]</span>
            </div>
          );
        })}
      </div>

      {/* 3-Structure Comparison Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-4">
          <div className="font-mono text-[11px] text-slate-500">mt::segment_tree · Monoid_operation</div>
          <div className="mt-1 font-mono text-xl font-bold text-[#123a6b] tabular-nums">{segVal}</div>
          <div className="mt-1 text-xs text-slate-600">
            O(log n) query · visited {visitedNodes.length} heap nodes: [{visitedNodes.join(', ')}]
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-4">
          <div className="font-mono text-[11px] text-slate-500">mt::fenwick_tree · Group_operation</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {fenwickVal !== null ? fenwickVal : 'Requires Inverse'}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {fenwickVal !== null
              ? 'O(log n) prefix(r) - prefix(l) matches segment_tree.'
              : 'C++23 constraint: range_query disabled when Op has no inverse.'}
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-4">
          <div className="font-mono text-[11px] text-slate-500">mt::sparse_table · Idempotent_operation</div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {sparseVal !== null ? sparseVal : 'Non-Idempotent'}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {sparseSpan
              ? `O(1) overlap: level k=${sparseSpan.k} (len ${sparseSpan.spanLen}) at [${sparseSpan.leftStart}] ⊕ [${sparseSpan.rightStart}]`
              : 'C++23 constraint: plus(+) is not idempotent (x+x ≠ x).'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * Demo 17 — O(n) LSD Radix Sort vs Comparison Sort
 * ============================================================================ */

export function RadixSortDemoPanel() {
  const [inputText, setInputText] = useState('42, -17, 0, 1024, -500, 7, -1, 255, -256, 42');
  const [activePass, setActivePass] = useState(0);

  const nums = useMemo(() => {
    const arr = inputText
      .split(/[\s,]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .map((n) => Math.trunc(n))
      .slice(0, 24);
    return arr.length > 0 ? arr : [42, -17, 0, 1024, -500];
  }, [inputText]);

  const { sorted, passes } = useMemo(() => radixSortWithPasses(nums), [nums]);
  const cmpSorted = useMemo(() => [...nums].sort((a, b) => a - b), [nums]);
  const matches = sorted.length === cmpSorted.length && sorted.every((v, i) => v === cmpSorted[i]);
  const shownPass = passes[Math.min(activePass, Math.max(0, passes.length - 1))];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex-1 min-w-[240px] flex flex-col gap-1 text-xs text-slate-600">
          Signed 32-bit Integers (including negatives &amp; duplicates)
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
          />
        </label>
        <div className="text-xs font-mono text-emerald-700 font-semibold">
          Matches std::sort? {matches ? 'Exact' : 'Diff'}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Radix byte pass">
        {[0, 1, 2, 3].map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={activePass === p}
            onClick={() => setActivePass(p)}
            className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
              activePass === p
                ? 'border-[#123a6b] bg-[#123a6b] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Pass {p} (bits {p * 8}..{p * 8 + 7}
            {p === 3 ? ' + sign flip' : ''})
          </button>
        ))}
      </div>

      {shownPass && (
        <div className="space-y-4">
          <div>
            <div className="text-xs text-slate-500">
              Array state after Pass {shownPass.pass} (stable 8-bit counting scatter)
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {shownPass.values.map((v, idx) => (
                <div
                  key={idx}
                  className="rounded border border-slate-200 bg-[#f3f7fc] px-2.5 py-1.5 font-mono text-xs font-semibold text-[#123a6b] tabular-nums"
                >
                  {v}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="text-xs text-slate-500">
              Active 8-bit Radix Buckets ({shownPass.nonEmptyBuckets.length} / 256 occupied)
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {shownPass.nonEmptyBuckets.map((b) => (
                <div
                  key={b.bucket}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-800 tabular-nums"
                >
                  <span className="font-semibold text-[#123a6b]">{b.hex}</span> ×{b.count}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * Demo 18 — EoP Set Algebra, Quickselect, Sieve & Edit Distance
 * ============================================================================ */

export function EopExtrasDemoPanel() {
  const [selectK, setSelectK] = useState(4);
  const [sieveLimit, setSieveLimit] = useState(100);
  const [wordA, setWordA] = useState('kitten');
  const [wordB, setWordB] = useState('sitting');

  const sampleNums = [42, 7, 19, 3, 28, 15, 31, 11, 24];
  const safeK = Math.max(0, Math.min(selectK, sampleNums.length - 1));
  const quick = useMemo(() => quickselectN(sampleNums, safeK), [safeK]);
  const primes = useMemo(() => sieveOfEratosthenes(sieveLimit), [sieveLimit]);
  const lev = useMemo(() => editDistance([...wordA], [...wordB]), [wordA, wordB]);

  const setA = [1, 3, 4, 6, 8, 11, 14];
  const setB = [2, 3, 6, 9, 11, 15];
  const diff = useMemo(() => setDifference(setA, setB), []);
  const sym = useMemo(() => setSymmetricDifference(setA, setB), []);
  const merged = useMemo(() => kWayMerge([[1, 7, 14], [2, 5, 11], [3, 4, 8, 12]]), []);
  const gallop = useMemo(() => gallopLowerBound(merged, 8), [merged]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Quickselect */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-mono text-xs font-semibold text-[#123a6b]">mt::quickselect_n (3-way Dutch)</div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            k={safeK}
            <input
              type="range"
              min={0}
              max={sampleNums.length - 1}
              value={safeK}
              onChange={(e) => setSelectK(Number(e.target.value))}
              className="w-24 accent-[#123a6b]"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-1">
          {quick.partitioned.map((v, i) => (
            <span
              key={i}
              className={`rounded border px-2 py-1 font-mono text-xs tabular-nums ${
                i === safeK
                  ? 'border-[#123a6b] bg-[#123a6b] text-white font-semibold'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              {v}
            </span>
          ))}
        </div>
        <div className="text-xs text-slate-600 font-mono">
          k={safeK} order statistic = <span className="font-semibold text-[#123a6b]">{quick.value}</span>
        </div>
      </div>

      {/* Sieve of Eratosthenes */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-mono text-xs font-semibold text-[#123a6b]">mt::sieve_of_eratosthenes</div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            N={sieveLimit}
            <input
              type="range"
              min={20}
              max={250}
              step={10}
              value={sieveLimit}
              onChange={(e) => setSieveLimit(Number(e.target.value))}
              className="w-24 accent-[#123a6b]"
            />
          </label>
        </div>
        <div className="font-mono text-xs text-slate-800 leading-relaxed max-h-20 overflow-y-auto tabular-nums">
          {primes.join(', ')}
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          π({sieveLimit}) = {primes.length} primes (odd-only bitset)
        </div>
      </div>

      {/* Set Algebra + k_way_merge + gallop */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-2 text-xs font-mono">
        <div className="font-semibold text-[#123a6b]">Set Algebra, k_way_merge &amp; gallop_lower_bound</div>
        <div className="text-slate-600">A = [{setA.join(', ')}] · B = [{setB.join(', ')}]</div>
        <div className="text-slate-900">set_difference(A, B) = [{diff.join(', ')}]</div>
        <div className="text-slate-900">set_symmetric_difference = [{sym.join(', ')}]</div>
        <div className="text-slate-900">k_way_merge(3 runs) = [{merged.join(', ')}]</div>
        <div className="text-slate-600">
          gallop_lower_bound(8) → idx {gallop.index} in {gallop.probes} probes
        </div>
      </div>

      {/* Generic Edit Distance */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
        <div className="font-mono text-xs font-semibold text-[#123a6b]">mt::edit_distance (O(min(m,n)) space)</div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            aria-label="First string for edit distance"
            value={wordA}
            onChange={(e) => setWordA(e.target.value.slice(0, 20))}
            className="rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
          <input
            type="text"
            aria-label="Second string for edit distance"
            value={wordB}
            onChange={(e) => setWordB(e.target.value.slice(0, 20))}
            className="rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900"
          />
        </div>
        <div className="font-mono text-xs text-slate-700 tabular-nums">
          Levenshtein distance(&quot;{wordA}&quot;, &quot;{wordB}&quot;) ={' '}
          <span className="font-semibold text-[#123a6b]">{lev}</span>
        </div>
      </div>
    </div>
  );
}
