import { BTreeNode } from '../mt/containers';
import {
  AdaptiveSortResult,
  BTreeDemoResult,
  Card,
  ComponentsResult,
  DijkstraResult,
  ExprVal,
  FibPowerResult,
  HotspotsResult,
  OrbitResult,
  QuadtreeDemoResult,
  RANK_LABELS,
  SUIT_SYMBOLS,
} from '../mt/demos';

const COMP_COLORS = [
  '#123a6b',
  '#0f766e',
  '#b45309',
  '#6d28d9',
  '#be123c',
  '#1d4ed8',
  '#15803d',
  '#9a3412',
  '#4338ca',
  '#0369a1',
];

export function OrbitSvg({ data }: { data: OrbitResult }) {
  const stem = data.stemNodes;
  const cycle = data.cycleNodes;
  const width = 640;
  const height = 220;
  const stemStep = stem.length > 0 ? Math.min(72, 220 / Math.max(1, stem.length)) : 0;
  const cx = stem.length > 0 ? 445 : 320;
  const cy = 110;
  const radius = Math.min(72, Math.max(42, cycle.length * 10));

  const stemPoints = stem.map((val, idx) => ({
    val,
    x: cx - radius - (stem.length - idx) * stemStep,
    y: cy,
  }));

  const cyclePoints = cycle.map((val, idx) => {
    const angle = Math.PI + (2 * Math.PI * idx) / Math.max(1, cycle.length);
    return {
      val,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });

  return (
    <div className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50/60 p-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto h-52 w-full max-w-[640px]"
        role="img"
        aria-label={`Orbit graph with stem length ${data.stemLength} and cycle length ${data.cycleLength}`}
      >
        <defs>
          <marker id="orbit-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
          </marker>
          <marker id="orbit-arrow-navy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#123a6b" />
          </marker>
        </defs>

        {/* Stem edges */}
        {stemPoints.map((pt, idx) => {
          const next = idx + 1 < stemPoints.length ? stemPoints[idx + 1] : cyclePoints[0];
          if (!next) return null;
          return (
            <line
              key={`stem-edge-${idx}`}
              x1={pt.x + 16}
              y1={pt.y}
              x2={next.x - 18}
              y2={next.y}
              stroke="#64748b"
              strokeWidth="1.75"
              markerEnd="url(#orbit-arrow)"
            />
          );
        })}

        {/* Cycle edges */}
        {cyclePoints.map((pt, idx) => {
          const next = cyclePoints[(idx + 1) % cyclePoints.length];
          if (!next) return null;
          if (cyclePoints.length === 1) {
            return (
              <path
                key="self-loop"
                d={`M ${pt.x + 14} ${pt.y - 8} C ${pt.x + 56} ${pt.y - 44}, ${pt.x + 56} ${pt.y + 44}, ${pt.x + 14} ${pt.y + 8}`}
                fill="none"
                stroke="#123a6b"
                strokeWidth="2"
                markerEnd="url(#orbit-arrow-navy)"
              />
            );
          }
          const dx = next.x - pt.x;
          const dy = next.y - pt.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          return (
            <line
              key={`cycle-edge-${idx}`}
              x1={pt.x + ux * 16}
              y1={pt.y + uy * 16}
              x2={next.x - ux * 19}
              y2={next.y - uy * 19}
              stroke="#123a6b"
              strokeWidth="2"
              markerEnd="url(#orbit-arrow-navy)"
            />
          );
        })}

        {/* Stem nodes */}
        {stemPoints.map((pt, idx) => (
          <g key={`stem-${idx}`}>
            <circle cx={pt.x} cy={pt.y} r="15" fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
            <text
              x={pt.x}
              y={pt.y + 4}
              textAnchor="middle"
              className="fill-slate-800 font-mono text-xs font-medium"
            >
              {pt.val}
            </text>
            {idx === 0 && (
              <text x={pt.x} y={pt.y - 24} textAnchor="middle" className="fill-slate-500 text-[11px]">
                start
              </text>
            )}
          </g>
        ))}

        {/* Cycle nodes */}
        {cyclePoints.map((pt, idx) => {
          const isEntry = idx === 0;
          const isCollide = pt.val === data.collision;
          return (
            <g key={`cycle-${idx}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="16"
                fill={isEntry ? '#123a6b' : '#e7eff8'}
                stroke="#123a6b"
                strokeWidth={isCollide ? '2.5' : '1.5'}
              />
              <text
                x={pt.x}
                y={pt.y + 4}
                textAnchor="middle"
                className={`font-mono text-xs font-semibold ${isEntry ? 'fill-white' : 'fill-[#123a6b]'}`}
              >
                {pt.val}
              </text>
              {isEntry && (
                <text x={pt.x} y={pt.y - 24} textAnchor="middle" className="fill-[#123a6b] text-[11px] font-medium">
                  entry
                </text>
              )}
              {isCollide && (
                <text x={pt.x} y={pt.y + 30} textAnchor="middle" className="fill-slate-600 text-[10px]">
                  collision
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function QuadtreeSvg({ data }: { data: QuadtreeDemoResult }) {
  const size = 300;
  const scale = size / data.extent;
  const toSvgX = (x: number) => x * scale;
  const toSvgY = (y: number) => size - y * scale;

  return (
    <div className="flex flex-col items-center rounded-md border border-slate-200 bg-white p-4">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-72 w-72 border border-slate-200 bg-slate-50"
        role="img"
        aria-label={`Quadtree spatial partition showing ${data.points.length} points and ${data.hits.length} range hits`}
      >
        {/* Subdivision grid */}
        {data.subdivisions.map((r, i) => (
          <rect
            key={i}
            x={toSvgX(r.x0)}
            y={toSvgY(r.y1)}
            width={(r.x1 - r.x0) * scale}
            height={(r.y1 - r.y0) * scale}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="0.6"
          />
        ))}

        {/* Query viewport */}
        <rect
          x={toSvgX(data.viewport.x0)}
          y={toSvgY(data.viewport.y1)}
          width={(data.viewport.x1 - data.viewport.x0) * scale}
          height={(data.viewport.y1 - data.viewport.y0) * scale}
          fill="#123a6b"
          fillOpacity="0.1"
          stroke="#123a6b"
          strokeWidth="1.5"
        />

        {/* Cloud points */}
        {data.points.map((p, idx) => (
          <circle key={idx} cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="1.4" fill="#64748b" fillOpacity="0.6" />
        ))}

        {/* Highlighted range hits */}
        {data.hits.map((p, idx) => (
          <circle key={`h-${idx}`} cx={toSvgX(p.x)} cy={toSvgY(p.y)} r="2.1" fill="#123a6b" />
        ))}

        {/* Nearest neighbor line & probe */}
        <line
          x1={toSvgX(data.probe.x)}
          y1={toSvgY(data.probe.y)}
          x2={toSvgX(data.refined.x)}
          y2={toSvgY(data.refined.y)}
          stroke="#d97706"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <circle cx={toSvgX(data.refined.x)} cy={toSvgY(data.refined.y)} r="4" fill="#16a34a" stroke="#ffffff" strokeWidth="1" />
        <circle cx={toSvgX(data.probe.x)} cy={toSvgY(data.probe.y)} r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.2" />
      </svg>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600">
        <span>Navy box: range query ({data.hits.length} hits)</span>
        <span aria-hidden="true">·</span>
        <span>Amber dot: probe ({data.probe.x.toFixed(0)}, {data.probe.y.toFixed(0)})</span>
        <span aria-hidden="true">·</span>
        <span>Green dot: exact nearest (d={data.refinedDistance.toFixed(2)})</span>
      </div>
    </div>
  );
}

export function DijkstraSvg({ data }: { data: DijkstraResult }) {
  const coords = [
    { x: 75, y: 110 }, // HQ
    { x: 245, y: 48 }, // Gate
    { x: 245, y: 172 }, // Dock
    { x: 430, y: 110 }, // Yard
  ];

  const shortestEdges = new Set<string>();
  const yardPath = data.paths[3];
  for (let i = 0; i + 1 < yardPath.length; i++) {
    shortestEdges.add(`${yardPath[i]}->${yardPath[i + 1]}`);
  }

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/60 p-4">
      <svg
        viewBox="0 0 510 220"
        className="mx-auto h-52 w-full max-w-[510px]"
        role="img"
        aria-label="Directed weighted graph showing Dijkstra shortest path from HQ to Yard"
      >
        <defs>
          <marker id="dij-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
          </marker>
          <marker id="dij-arrow-best" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#123a6b" />
          </marker>
        </defs>

        {data.edges.map((e, idx) => {
          const p1 = coords[e.from];
          const p2 = coords[e.to];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          const isBest = shortestEdges.has(`${data.nodes[e.from]}->${data.nodes[e.to]}`);
          const mx = (p1.x + p2.x) / 2 - uy * 14;
          const my = (p1.y + p2.y) / 2 + ux * 14;

          return (
            <g key={idx}>
              <line
                x1={p1.x + ux * 24}
                y1={p1.y + uy * 24}
                x2={p2.x - ux * 28}
                y2={p2.y - uy * 28}
                stroke={isBest ? '#123a6b' : '#94a3b8'}
                strokeWidth={isBest ? '2.5' : '1.5'}
                markerEnd={isBest ? 'url(#dij-arrow-best)' : 'url(#dij-arrow)'}
              />
              <text
                x={mx}
                y={my}
                textAnchor="middle"
                className={`font-mono text-xs ${isBest ? 'fill-[#123a6b] font-semibold' : 'fill-slate-500'}`}
              >
                {e.weight}
              </text>
            </g>
          );
        })}

        {data.nodes.map((name, i) => {
          const p = coords[i];
          return (
            <g key={name}>
              <circle
                cx={p.x}
                cy={p.y}
                r="23"
                fill={i === 0 || i === 3 ? '#123a6b' : '#ffffff'}
                stroke="#123a6b"
                strokeWidth="2"
              />
              <text
                x={p.x}
                y={p.y + 1}
                textAnchor="middle"
                className={`text-xs font-semibold ${i === 0 || i === 3 ? 'fill-white' : 'fill-slate-900'}`}
              >
                {name}
              </text>
              <text
                x={p.x}
                y={p.y + 13}
                textAnchor="middle"
                className={`font-mono text-[10px] ${i === 0 || i === 3 ? 'fill-slate-200' : 'fill-slate-500'}`}
              >
                d={data.distances[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function MiniTreeSvg({ root, label }: { root: BTreeNode<ExprVal>; label: string }) {
  interface LaidOut {
    x: number;
    y: number;
    text: string;
    isOp: boolean;
    parentX?: number;
    parentY?: number;
  }
  const nodes: LaidOut[] = [];
  const walk = (n: BTreeNode<ExprVal> | null, x: number, y: number, spread: number, px?: number, py?: number) => {
    if (!n) return;
    nodes.push({
      x,
      y,
      text: n.value.tag === 'Num' ? String(n.value.value) : n.value.tag,
      isOp: n.value.tag !== 'Num',
      parentX: px,
      parentY: py,
    });
    walk(n.left, x - spread, y + 46, spread * 0.52, x, y);
    walk(n.right, x + spread, y + 46, spread * 0.52, x, y);
  };
  walk(root, 110, 24, 52);

  return (
    <svg viewBox="0 0 220 185" className="h-44 w-full" role="img" aria-label={label}>
      {nodes.map((n, i) =>
        n.parentX !== undefined && n.parentY !== undefined ? (
          <line key={`l-${i}`} x1={n.parentX} y1={n.parentY} x2={n.x} y2={n.y} stroke="#94a3b8" strokeWidth="1.4" />
        ) : null,
      )}
      {nodes.map((n, i) => (
        <g key={`n-${i}`}>
          <circle
            cx={n.x}
            cy={n.y}
            r="14"
            fill={n.isOp ? '#123a6b' : '#ffffff'}
            stroke="#123a6b"
            strokeWidth="1.5"
          />
          <text
            x={n.x}
            y={n.y + 4}
            textAnchor="middle"
            className={`font-mono text-xs font-semibold ${n.isOp ? 'fill-white' : 'fill-slate-800'}`}
          >
            {n.text}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function BTreeGrid({ data }: { data: BTreeDemoResult }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        {data.trees.map((t) => (
          <div key={t.id} className="rounded-md border border-slate-200 bg-white p-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2">
              <span className="text-sm font-semibold text-slate-900">{t.label}</span>
              <span className="font-mono text-sm font-semibold text-[#123a6b] tabular-nums">= {t.result}</span>
            </div>
            <MiniTreeSvg root={t.root} label={`${t.label} ${t.infix}`} />
            <div className="mt-1 flex items-center justify-between text-xs text-slate-500 font-mono">
              <span>{t.infix}</span>
              <span>w={t.weight} h={t.height}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-3 text-xs sm:grid-cols-4">
        <div>
          <div className="text-slate-500">isomorphic(A, B)</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-700">{String(data.isoAB)}</div>
        </div>
        <div>
          <div className="text-slate-500">equal(A, B)</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-amber-700">{String(data.eqAB)}</div>
        </div>
        <div>
          <div className="text-slate-500">isomorphic(A, C)</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-slate-700">{String(data.isoAC)}</div>
        </div>
        <div>
          <div className="text-slate-500">equal(A, C)</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-slate-700">{String(data.eqAC)}</div>
        </div>
      </div>
    </div>
  );
}

export function ComponentsGridSvg({ data }: { data: ComponentsResult }) {
  const cell = 34;
  const pad = 20;
  const width = data.width * cell + pad * 2;
  const height = data.height * cell + pad * 2;
  const rootColor = new Map<number, string>();
  data.distinctComponents.forEach((c, idx) => {
    rootColor.set(c.root, COMP_COLORS[idx % COMP_COLORS.length]);
  });

  const posOf = (node: number) => ({
    x: pad + (node % data.width) * cell + cell / 2,
    y: pad + Math.floor(node / data.width) * cell + cell / 2,
  });

  return (
    <div className="flex flex-col items-center rounded-md border border-slate-200 bg-white p-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-72 w-72"
        role="img"
        aria-label={`8 by 8 connected components grid with ${data.componentCount} components`}
      >
        {data.edges.map(([a, b], i) => {
          const pa = posOf(a);
          const pb = posOf(b);
          return <line key={`e-${i}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#94a3b8" strokeWidth="2" />;
        })}
        {data.bridges.map(([a, b], i) => {
          const pa = posOf(a);
          const pb = posOf(b);
          return (
            <line
              key={`b-${i}`}
              x1={pa.x}
              y1={pa.y}
              x2={pb.x}
              y2={pb.y}
              stroke="#d97706"
              strokeWidth="1.4"
              strokeDasharray="4 3"
              opacity="0.75"
            />
          );
        })}
        {data.roots.map((root, nodeIdx) => {
          const p = posOf(nodeIdx);
          const fill = rootColor.get(root) ?? '#123a6b';
          const label = String.fromCharCode(65 + (root % 26));
          return (
            <g key={nodeIdx}>
              <circle cx={p.x} cy={p.y} r="10" fill={fill} />
              <text x={p.x} y={p.y + 3.5} textAnchor="middle" className="fill-white font-mono text-[10px] font-semibold">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 tabular-nums">
        <span>Components: {data.componentCount}</span>
        <span aria-hidden="true">·</span>
        <span>Corners connected: {data.cornersConnected ? 'Yes' : 'No'}</span>
        <span aria-hidden="true">·</span>
        <span>Dashed amber lines: random bridges</span>
      </div>
    </div>
  );
}

export function DeckStrip({
  deck,
  highlightRange,
}: {
  deck: readonly Card[];
  highlightRange: [number, number] | null;
}) {
  return (
    <div className="grid grid-cols-4 gap-1 rounded-md border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-7 lg:grid-cols-13">
      {deck.map((card, idx) => {
        const isRed = card.suit < 2;
        const highlighted = highlightRange !== null && idx >= highlightRange[0] && idx < highlightRange[1];
        return (
          <div
            key={`${card.suit}-${card.rank}`}
            title={`Index ${idx}: ${RANK_LABELS[card.rank]}${SUIT_SYMBOLS[card.suit]}`}
            className={`flex h-9 items-center justify-center rounded border font-mono text-[11px] font-semibold tabular-nums transition-colors ${
              highlighted
                ? 'border-[#123a6b] bg-[#e7eff8] text-[#123a6b]'
                : 'border-slate-200 bg-white text-slate-800'
            }`}
          >
            <span className={isRed ? 'text-rose-700' : 'text-slate-900'}>
              {RANK_LABELS[card.rank]}
              {SUIT_SYMBOLS[card.suit]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function HotspotsVisual({ data }: { data: HotspotsResult }) {
  const top = data.topWindows[0];
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-slate-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
          <span>Sequence with top {data.windowSize}-base hotspot window highlighted</span>
          <span className="font-mono tabular-nums">{data.hits.length} overlapping KMP hits</span>
        </div>
        <div className="break-all font-mono text-xs leading-relaxed text-slate-700">
          {top ? (
            <>
              <span>{data.genome.slice(0, top.start)}</span>
              <mark className="rounded-sm bg-[#e7eff8] px-0.5 font-semibold text-[#123a6b]">
                {data.genome.slice(top.start, top.start + data.windowSize)}
              </mark>
              <span>{data.genome.slice(top.start + data.windowSize)}</span>
            </>
          ) : (
            data.genome
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3 font-medium">Rank</th>
              <th className="py-2 pr-3 font-medium">Start</th>
              <th className="py-2 pr-3 font-medium text-right">Motif Hits</th>
              <th className="py-2 font-medium">Window Snippet</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
            {data.topWindows.map((w, idx) => (
              <tr key={`${w.start}-${idx}`} className="hover:bg-slate-50">
                <td className="py-2 pr-3 text-slate-500">#{idx + 1}</td>
                <td className="py-2 pr-3 text-slate-900">{w.start}</td>
                <td className="py-2 pr-3 text-right font-semibold text-[#123a6b]">{w.count}</td>
                <td className="py-2 text-slate-700">{w.snippet}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdaptiveSortVisual({ data }: { data: AdaptiveSortResult }) {
  const rows = [
    { label: 'Tiny scratch', ...data.tiny },
    { label: 'Medium scratch', ...data.medium },
    { label: 'Large scratch (n/2)', ...data.fat },
  ];
  const maxMoves = Math.max(...rows.map((r) => r.moves), 1);

  return (
    <div className="space-y-3 rounded-md border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Element moves across scratch buffer budgets (n = {data.n})</span>
        <span>Lower moves = less in-place rotation fallback</span>
      </div>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-slate-800">
                {row.label} <span className="font-mono text-slate-500">(n_buf={row.bufSize})</span>
              </span>
              <span className="font-mono text-slate-700 tabular-nums">
                {row.moves.toLocaleString()} moves · {row.comps.toLocaleString()} comps
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-sm bg-slate-100">
              <div
                className="h-full bg-[#123a6b] transition-all duration-200"
                style={{ width: `${Math.max(4, (row.moves / maxMoves) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FibTable({ data }: { data: FibPowerResult }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 border-b border-slate-200 pb-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-500">Target F_n (mod 10⁹+7)</div>
          <div className="mt-1 font-mono text-xl font-semibold text-[#123a6b] tabular-nums">{data.valueMod}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">2×2 Matrix Multiplies</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">{data.matrixOps}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Naive Recurrence Steps Saved</div>
          <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {Math.max(0, data.n - data.matrixOps).toLocaleString()}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-4 font-medium">n</th>
              <th className="py-2 pr-4 font-medium text-right">Exact F_n</th>
              <th className="py-2 font-medium text-right">mt::power mod M</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
            {data.samples.map((s) => (
              <tr key={s.n}>
                <td className="py-1.5 pr-4 text-slate-700">F_{s.n}</td>
                <td className="py-1.5 pr-4 text-right text-slate-900">{s.exact}</td>
                <td className="py-1.5 text-right text-[#123a6b]">{s.mod}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
