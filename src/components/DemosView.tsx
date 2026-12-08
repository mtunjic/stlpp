import { RotateCcw, Terminal } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Card,
  DEFAULT_GENOME,
  DEFAULT_TEXT_CORPUS,
  DEMO_LIST,
  DemoKey,
  applyDeckStep,
  createShuffledDeck,
  runAdaptiveSortDemo,
  runBTreeDemo,
  runCombinationsDemo,
  runComponentsDemo,
  runDijkstraDemo,
  runFibPowerDemo,
  runHotspotsDemo,
  runLazyPipelineDemo,
  runOrbitDemo,
  runParallelDemo,
  runQuadtreeDemo,
  runRopeZipperDemo,
  runTextPipelineDemo,
} from '../mt/demos';
import {
  AdaptiveSortVisual,
  BTreeGrid,
  ComponentsGridSvg,
  DeckStrip,
  DijkstraSvg,
  FibTable,
  HotspotsVisual,
  OrbitSvg,
  QuadtreeSvg,
} from './DemoVisuals';
import { GraphPreset } from '../mt/modern';
import {
  EopExtrasDemoPanel,
  GraphOpsDemoPanel,
  MonoidRangeDemoPanel,
  RadixSortDemoPanel,
  getGraphOpsTranscript,
} from './ModernDemoVisuals';

type CategoryFilter = 'All' | 'Algorithms' | 'Containers' | 'Graphs' | 'Iterators' | 'Hybrid';

const CATEGORIES: readonly CategoryFilter[] = ['All', 'Algorithms', 'Containers', 'Graphs', 'Iterators', 'Hybrid'];

export function DemosView() {
  const [selectedKey, setSelectedKey] = useState<DemoKey>('orbit');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [showTranscript, setShowTranscript] = useState(true);

  // Per-demo interactive parameters
  const [orbitStart, setOrbitStart] = useState(0);
  const [orbitMode, setOrbitMode] = useState<'eop' | 'modular'>('eop');
  const [orbitMod, setOrbitMod] = useState(17);

  const [fibN, setFibN] = useState(1_000_000);

  const [motif, setMotif] = useState('ACAC');
  const [windowSize, setWindowSize] = useState(16);

  const [btreeOffset, setBtreeOffset] = useState(0);

  const [ropeChunks, setRopeChunks] = useState(250);
  const [parallelN, setParallelN] = useState(50_000);

  const [deck, setDeck] = useState<Card[]>(() => createShuffledDeck(7));
  const [deckHighlight, setDeckHighlight] = useState<[number, number] | null>(null);
  const [deckLog, setDeckLog] = useState<string[]>([
    'Initialized 52-card deck (seed=7). Pick gather, slide, or partition_stable.',
  ]);

  const [compSeed, setCompSeed] = useState(99);
  const [compProb, setCompProb] = useState(0.55);
  const [compBridges, setCompBridges] = useState(6);

  const [pipeN, setPipeN] = useState(200);
  const [pipeK, setPipeK] = useState(5);

  const [adaptiveN, setAdaptiveN] = useState(1024);

  const [qtViewX, setQtViewX] = useState(20);
  const [qtViewY, setQtViewY] = useState(20);
  const [qtProbeX, setQtProbeX] = useState(200);
  const [qtProbeY, setQtProbeY] = useState(180);

  const [gateDockW, setGateDockW] = useState(1);
  const [hqDockW, setHqDockW] = useState(10);

  const [textCorpus, setTextCorpus] = useState(DEFAULT_TEXT_CORPUS);
  const [comboK, setComboK] = useState(3);
  const [graphPresetId, setGraphPresetId] = useState<GraphPreset['id']>('dag');

  const filteredDemos = useMemo(
    () => (category === 'All' ? DEMO_LIST : DEMO_LIST.filter((d) => d.category === category)),
    [category],
  );

  const currentMeta = DEMO_LIST.find((d) => d.key === selectedKey) ?? DEMO_LIST[0];

  const orbitData = useMemo(() => runOrbitDemo(orbitStart, orbitMode, orbitMod), [orbitStart, orbitMode, orbitMod]);
  const fibData = useMemo(() => runFibPowerDemo(fibN), [fibN]);
  const hotspotData = useMemo(() => runHotspotsDemo(DEFAULT_GENOME, motif, windowSize), [motif, windowSize]);
  const btreeData = useMemo(() => runBTreeDemo(btreeOffset), [btreeOffset]);
  const ropeData = useMemo(() => runRopeZipperDemo(ropeChunks, 16), [ropeChunks]);
  const parallelData = useMemo(() => runParallelDemo(parallelN), [parallelN]);
  const compData = useMemo(() => runComponentsDemo(compSeed, compProb, compBridges), [compSeed, compProb, compBridges]);
  const pipeData = useMemo(() => runLazyPipelineDemo(pipeN, pipeK), [pipeN, pipeK]);
  const adaptiveData = useMemo(() => runAdaptiveSortDemo(adaptiveN), [adaptiveN]);
  const qtData = useMemo(
    () =>
      runQuadtreeDemo(
        { x0: qtViewX, y0: qtViewY, x1: qtViewX + 60, y1: qtViewY + 60 },
        { x: qtProbeX, y: qtProbeY },
        600,
      ),
    [qtViewX, qtViewY, qtProbeX, qtProbeY],
  );
  const dijkstraData = useMemo(() => runDijkstraDemo(gateDockW, hqDockW), [gateDockW, hqDockW]);
  const textData = useMemo(() => runTextPipelineDemo(textCorpus), [textCorpus]);
  const comboData = useMemo(() => runCombinationsDemo(comboK), [comboK]);

  const activeTranscript = useMemo(() => {
    switch (selectedKey) {
      case 'orbit':
        return orbitData.transcript;
      case 'fibpower':
        return fibData.transcript;
      case 'hotspots':
        return hotspotData.transcript;
      case 'btree':
        return btreeData.transcript;
      case 'rope':
        return ropeData.transcript;
      case 'parallel':
        return parallelData.transcript;
      case 'cards':
        return ['== Deck choreography — gather + slide + partition_stable ==', ...deckLog].join('\n');
      case 'components':
        return compData.transcript;
      case 'pipeline':
        return pipeData.transcript;
      case 'adaptive':
        return adaptiveData.transcript;
      case 'quadtree':
        return qtData.transcript;
      case 'dijkstra':
        return dijkstraData.transcript;
      case 'text':
        return textData.transcript;
      case 'combo':
        return comboData.transcript;
      case 'graph_ops':
        return getGraphOpsTranscript(graphPresetId);
      case 'monoid_range':
        return [
          '== Monoid Range Structures (C++23 concepts) ==',
          'segment_tree<T, Op>  requires Monoid_operation<Op, T>  (O(log n) update & query)',
          'fenwick_tree<T, Op>  requires Group_operation<Op, Inv, T>  (O(log n) range query)',
          'sparse_table<T, Op>  requires Idempotent_operation<Op, T>  (O(1) overlap query)',
        ].join('\n');
      case 'radix_sort':
        return [
          '== O(n) LSD Radix Sort (algorithms/radix_sort.h) ==',
          'Constrained on C++23 Radix_key<K> (signed/unsigned ints, IEEE-754 floats, projections).',
          'Flips sign bit (0x80000000) for monotonic uint32 ordering across 4 stable 8-bit passes.',
        ].join('\n');
      case 'eop_extras':
        return [
          '== EoP Set Algebra, Selection, Sieve & Edit Distance (algorithms/eop_extras.h) ==',
          'Includes set_difference, set_symmetric_difference, k_way_merge, quickselect_n,',
          'sieve_of_eratosthenes, gallop_lower_bound, reservoir_sample, and edit_distance.',
        ].join('\n');
    }
  }, [
    selectedKey,
    orbitData,
    fibData,
    hotspotData,
    btreeData,
    ropeData,
    parallelData,
    deckLog,
    compData,
    pipeData,
    adaptiveData,
    qtData,
    dijkstraData,
    textData,
    comboData,
    graphPresetId,
  ]);

  const handleDeckAction = (action: 'shuffle' | 'gather-red' | 'slide-5' | 'partition-black') => {
    if (action === 'shuffle') {
      const nextSeed = Math.floor(Date.now() % 10000);
      setDeck(createShuffledDeck(nextSeed));
      setDeckHighlight(null);
      setDeckLog((prev) => [...prev.slice(-5), `Reshuffled 52-card deck (seed=${nextSeed})`]);
      return;
    }
    const res = applyDeckStep(deck, action);
    setDeck(res.deck);
    setDeckHighlight(res.highlightRange);
    setDeckLog((prev) => [...prev.slice(-5), res.description]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[304px_minmax(0,1fr)]">
      {/* Mobile compact demo picker (keeps active demo above the fold) */}
      <div className="rounded-md border border-slate-200 bg-white p-4 lg:hidden">
        <label htmlFor="mobile-demo-select" className="block text-xs font-medium text-slate-600">
          Select STL++ Demo (18 interactive C++23 examples)
        </label>
        <select
          id="mobile-demo-select"
          value={selectedKey}
          onChange={(e) => setSelectedKey(e.target.value as DemoKey)}
          className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#123a6b] focus:outline-none"
        >
          {DEMO_LIST.map((demo) => (
            <option key={demo.key} value={demo.key}>
              {String(demo.index).padStart(2, '0')}. {demo.title} ({demo.category})
            </option>
          ))}
        </select>
      </div>

      {/* Desktop Left Demo Index */}
      <aside className="hidden lg:flex flex-col border border-slate-200 bg-white rounded-md overflow-hidden lg:self-start">
        <div className="border-b border-slate-200 p-4">
          <h2 className="text-sm font-semibold text-slate-900">Example Runner</h2>
          <p className="mt-1 text-xs text-slate-500">
            18 interactive demos spanning C++23 <code className="text-slate-700">namespace mt</code>
          </p>
          <div
            className="mt-3 flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1"
            role="tablist"
            aria-label="Filter demos"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                onClick={() => setCategory(cat)}
                className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  category === cat
                    ? 'bg-white text-[#123a6b] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
          {filteredDemos.map((demo) => {
            const isSelected = demo.key === selectedKey;
            return (
              <button
                key={demo.key}
                type="button"
                onClick={() => setSelectedKey(demo.key)}
                className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                  isSelected ? 'bg-[#f3f7fc] text-[#123a6b]' : 'bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                  {String(demo.index).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-medium ${isSelected ? 'text-[#123a6b]' : 'text-slate-900'}`}>
                    {demo.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {demo.category} · <span className="font-mono">{demo.key}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Demo Workspace */}
      <section className="space-y-6 min-w-0">
        <div className="rounded-md border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Demo {String(currentMeta.index).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{currentMeta.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-700">{currentMeta.headers.join(', ')}</span>
              </div>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {currentMeta.title}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">{currentMeta.blurb}</p>
            </div>

            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Terminal className="h-3.5 w-3.5" />
              {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
            </button>
          </div>

          {/* Interactive Demo Controls + Visualization */}
          <div className="mt-5 space-y-5">
            {selectedKey === 'orbit' && (
              <>
                <div className="flex flex-wrap items-end gap-4">
                  <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOrbitMode('eop');
                        setOrbitStart(0);
                      }}
                      className={`rounded px-3 py-1.5 text-xs font-medium ${
                        orbitMode === 'eop' ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      EoP ρ-Map (0..15)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrbitMode('modular');
                        setOrbitStart(2);
                      }}
                      className={`rounded px-3 py-1.5 text-xs font-medium ${
                        orbitMode === 'modular' ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Modular (x²+1) mod m
                    </button>
                  </div>
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Start node x₀
                    <input
                      type="number"
                      min={0}
                      max={orbitMode === 'eop' ? 15 : orbitMod - 1}
                      value={orbitStart}
                      onChange={(e) => setOrbitStart(Number(e.target.value) || 0)}
                      className="w-24 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </label>
                  {orbitMode === 'modular' && (
                    <label className="flex flex-col gap-1 text-xs text-slate-600">
                      Modulus m
                      <input
                        type="number"
                        min={5}
                        max={47}
                        value={orbitMod}
                        onChange={(e) => setOrbitMod(Math.max(5, Math.min(47, Number(e.target.value) || 17)))}
                        className="w-24 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm text-slate-900"
                      />
                    </label>
                  )}
                </div>
                <OrbitSvg data={orbitData} />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <div className="text-slate-500">collision_point</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {orbitData.collision}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">connection_point</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-[#123a6b] tabular-nums">
                      {orbitData.connection}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Stem length μ</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {orbitData.stemLength}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Cycle length λ</div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {orbitData.cycleLength}
                    </div>
                  </div>
                </div>
              </>
            )}

            {selectedKey === 'fibpower' && (
              <>
                <div className="flex flex-wrap items-end gap-4">
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Exponent n (0 to 10,000,000)
                    <input
                      type="number"
                      min={0}
                      max={10_000_000}
                      value={fibN}
                      onChange={(e) => setFibN(Math.max(0, Number(e.target.value) || 0))}
                      className="w-40 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[10, 40, 1000, 1_000_000, 10_000_000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFibN(preset)}
                        className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                          fibN === preset
                            ? 'border-[#123a6b] bg-[#f3f7fc] text-[#123a6b]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        n={preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
                <FibTable data={fibData} />
              </>
            )}

            {selectedKey === 'hotspots' && (
              <>
                <div className="flex flex-wrap items-end gap-4">
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    KMP Motif
                    <input
                      type="text"
                      value={motif}
                      onChange={(e) => setMotif(e.target.value.toUpperCase().slice(0, 12))}
                      className="w-32 rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-sm text-slate-900"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Window width ({windowSize} bases)
                    <input
                      type="range"
                      min={6}
                      max={32}
                      value={windowSize}
                      onChange={(e) => setWindowSize(Number(e.target.value))}
                      className="w-44 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <HotspotsVisual data={hotspotData} />
              </>
            )}

            {selectedKey === 'btree' && (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-3 text-xs text-slate-600">
                    <span>Leftmost leaf offset ({2 + btreeOffset})</span>
                    <input
                      type="range"
                      min={-2}
                      max={8}
                      value={btreeOffset}
                      onChange={(e) => setBtreeOffset(Number(e.target.value))}
                      className="w-40 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <BTreeGrid data={btreeData} />
              </>
            )}

            {selectedKey === 'rope' && (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-3 text-xs text-slate-600">
                    <span>Chunks concatenated ({ropeChunks} × 16 B)</span>
                    <input
                      type="range"
                      min={20}
                      max={1000}
                      step={20}
                      value={ropeChunks}
                      onChange={(e) => setRopeChunks(Number(e.target.value))}
                      className="w-48 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">Document size</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {ropeData.totalBytes.toLocaleString()} bytes
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Rope tree depth</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-[#123a6b] tabular-nums">
                      {ropeData.ropeDepth}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Exact match vs flat string</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-emerald-700">
                      {String(ropeData.ropeMatch)}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Zipper O(1) focus edit on 32-char prefix</div>
                  <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900">
                    {ropeData.zipperEdited}
                  </div>
                </div>
              </>
            )}

            {selectedKey === 'parallel' && (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-3 text-xs text-slate-600">
                    <span>Corpus size n ({parallelN.toLocaleString()} doubles)</span>
                    <input
                      type="range"
                      min={5000}
                      max={200000}
                      step={5000}
                      value={parallelN}
                      onChange={(e) => setParallelN(Number(e.target.value))}
                      className="w-48 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-xs text-slate-500">Left fold (+)</div>
                    <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {parallelData.foldMs.toFixed(2)} ms
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      sum={parallelData.foldSum.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-xs text-slate-500">Balanced reduce</div>
                    <div className="mt-1 font-mono text-base font-semibold text-[#123a6b] tabular-nums">
                      {parallelData.reduceMs.toFixed(2)} ms
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      sum={parallelData.reduceSum.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-xs text-slate-500">Binary counter slots</div>
                    <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                      {parallelData.binaryCounterSlots}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">⌈log₂ n⌉ tree depth</div>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="text-xs text-slate-500">sin²+cos² Checksum</div>
                    <div className="mt-1 font-mono text-base font-semibold text-emerald-700">
                      {parallelData.checksumMatch ? 'Verified' : 'Drift'}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      {parallelData.mapChecksum.toFixed(1)}
                    </div>
                  </div>
                </div>
              </>
            )}

            {selectedKey === 'cards' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeckAction('gather-red')}
                    className="rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749] whitespace-nowrap"
                  >
                    Gather Reds to Mid
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeckAction('slide-5')}
                    className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Slide First 5 → 39
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeckAction('partition-black')}
                    className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Stable Partition (Black | Red)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeckAction('shuffle')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reshuffle
                  </button>
                </div>
                <DeckStrip deck={deck} highlightRange={deckHighlight} />
              </>
            )}

            {selectedKey === 'components' && (
              <>
                <div className="flex flex-wrap items-end gap-5">
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Edge probability ({compProb.toFixed(2)})
                    <input
                      type="range"
                      min={0.2}
                      max={0.85}
                      step={0.05}
                      value={compProb}
                      onChange={(e) => setCompProb(Number(e.target.value))}
                      className="w-36 accent-[#123a6b]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Random bridges ({compBridges})
                    <input
                      type="range"
                      min={0}
                      max={16}
                      value={compBridges}
                      onChange={(e) => setCompBridges(Number(e.target.value))}
                      className="w-32 accent-[#123a6b]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setCompSeed((s) => s + 1)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    New Seed ({compSeed})
                  </button>
                </div>
                <ComponentsGridSvg data={compData} />
              </>
            )}

            {selectedKey === 'pipeline' && (
              <>
                <div className="flex flex-wrap items-end gap-5">
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Upper bound N ({pipeN})
                    <input
                      type="range"
                      min={20}
                      max={1000}
                      step={20}
                      value={pipeN}
                      onChange={(e) => setPipeN(Number(e.target.value))}
                      className="w-40 accent-[#123a6b]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Window size k ({pipeK})
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={pipeK}
                      onChange={(e) => setPipeK(Number(e.target.value))}
                      className="w-32 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs text-slate-500">Odds kept</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {pipeData.oddsCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Sliding windows</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {pipeData.windowCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Max window sum</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-[#123a6b] tabular-nums">
                      {pipeData.maxWindowSum}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Mean window sum</div>
                    <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {pipeData.meanWindowSum.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-500">First 5 lazy windows of size {pipeData.windowK}</div>
                  <div className="flex flex-wrap gap-2">
                    {pipeData.firstWindows.map((win, idx) => (
                      <div
                        key={idx}
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-800 tabular-nums"
                      >
                        [{win.join(', ')}] → {win.reduce((a, b) => a + b, 0)}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {selectedKey === 'adaptive' && (
              <>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-3 text-xs text-slate-600">
                    <span>Input length n ({adaptiveN})</span>
                    <input
                      type="range"
                      min={128}
                      max={2048}
                      step={128}
                      value={adaptiveN}
                      onChange={(e) => setAdaptiveN(Number(e.target.value))}
                      className="w-44 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <AdaptiveSortVisual data={adaptiveData} />
              </>
            )}

            {selectedKey === 'quadtree' && (
              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
                <QuadtreeSvg data={qtData} />
                <div className="space-y-4 text-xs">
                  <div className="space-y-2 border-b border-slate-200 pb-4">
                    <div className="font-semibold text-slate-900">Viewport Window (60×60)</div>
                    <label className="block text-slate-600">
                      Viewport X ({qtViewX})
                      <input
                        type="range"
                        min={0}
                        max={196}
                        value={qtViewX}
                        onChange={(e) => setQtViewX(Number(e.target.value))}
                        className="mt-1 w-full accent-[#123a6b]"
                      />
                    </label>
                    <label className="block text-slate-600">
                      Viewport Y ({qtViewY})
                      <input
                        type="range"
                        min={0}
                        max={196}
                        value={qtViewY}
                        onChange={(e) => setQtViewY(Number(e.target.value))}
                        className="mt-1 w-full accent-[#123a6b]"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="font-semibold text-slate-900">Nearest Probe</div>
                    <label className="block text-slate-600">
                      Probe X ({qtProbeX})
                      <input
                        type="range"
                        min={10}
                        max={246}
                        value={qtProbeX}
                        onChange={(e) => setQtProbeX(Number(e.target.value))}
                        className="mt-1 w-full accent-[#123a6b]"
                      />
                    </label>
                    <label className="block text-slate-600">
                      Probe Y ({qtProbeY})
                      <input
                        type="range"
                        min={10}
                        max={246}
                        value={qtProbeY}
                        onChange={(e) => setQtProbeY(Number(e.target.value))}
                        className="mt-1 w-full accent-[#123a6b]"
                      />
                    </label>
                  </div>

                  <div className="border-t border-slate-200 pt-3 font-mono text-slate-700 tabular-nums">
                    <div>Query vs brute: {qtData.countsMatch ? 'Exact match' : 'Mismatch'}</div>
                    <div className="mt-1">Chebyshev refine: {qtData.refinedMatchesBrute ? 'Exact match' : 'Mismatch'}</div>
                  </div>
                </div>
              </div>
            )}

            {selectedKey === 'dijkstra' && (
              <>
                <div className="flex flex-wrap items-end gap-5">
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Weight HQ → Dock ({hqDockW})
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={hqDockW}
                      onChange={(e) => setHqDockW(Number(e.target.value))}
                      className="w-36 accent-[#123a6b]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-600">
                    Weight Gate → Dock ({gateDockW})
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={gateDockW}
                      onChange={(e) => setGateDockW(Number(e.target.value))}
                      className="w-36 accent-[#123a6b]"
                    />
                  </label>
                </div>
                <DijkstraSvg data={dijkstraData} />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 border-t border-slate-100 pt-3 text-xs font-mono tabular-nums">
                  {dijkstraData.nodes.map((node, idx) => (
                    <div key={node}>
                      <div className="text-slate-500">dist({node})</div>
                      <div className="mt-0.5 text-sm font-semibold text-[#123a6b]">{dijkstraData.distances[idx]}</div>
                      <div className="text-[11px] text-slate-500">{dijkstraData.paths[idx].join(' → ')}</div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedKey === 'text' && (
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="text-corpus-input" className="block text-xs font-medium text-slate-700">
                    Editable Corpus (lines → starts_with → words → group_by)
                  </label>
                  <textarea
                    id="text-corpus-input"
                    rows={9}
                    value={textCorpus}
                    onChange={(e) => setTextCorpus(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 focus:border-[#123a6b] focus:outline-none"
                  />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Token Frequencies ({textData.uniqueWords} unique / {textData.totalWords} total)</span>
                    <span>Round-trip: {textData.roundTripOk ? 'Exact' : 'Diff'}</span>
                  </div>
                  <div className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-white">
                    {textData.frequencies.slice(0, 8).map((f) => (
                      <div key={f.word} className="flex items-center justify-between px-3 py-1.5 text-xs font-mono">
                        <span className="text-slate-800">{f.word}</span>
                        <span className="font-semibold text-[#123a6b] tabular-nums">×{f.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedKey === 'combo' && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-slate-600">Select k of 6:</span>
                  {[1, 2, 3, 4, 5].map((kVal) => (
                    <button
                      key={kVal}
                      type="button"
                      onClick={() => setComboK(kVal)}
                      className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
                        comboK === kVal
                          ? 'border-[#123a6b] bg-[#123a6b] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      k={kVal}
                    </button>
                  ))}
                  <span className="text-xs text-slate-500 font-mono tabular-nums">
                    C(6,{comboData.k}) = {comboData.combinations.length} combinations
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                  {comboData.combinations.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded border border-slate-200 bg-slate-50/70 px-2.5 py-2 font-mono text-xs"
                    >
                      <span className="font-semibold text-[#123a6b]">{c.selected.join(', ')}</span>
                      <span className="text-slate-400"> | {c.rest.join(', ')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedKey === 'graph_ops' && (
              <GraphOpsDemoPanel presetId={graphPresetId} onPresetChange={setGraphPresetId} />
            )}
            {selectedKey === 'monoid_range' && <MonoidRangeDemoPanel />}
            {selectedKey === 'radix_sort' && <RadixSortDemoPanel />}
            {selectedKey === 'eop_extras' && <EopExtrasDemoPanel />}
          </div>
        </div>

        {/* Faithful Console Output Transcript */}
        {showTranscript && (
          <div className="rounded-md border border-slate-200 bg-slate-900 p-4 text-slate-100">
            <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2 text-xs text-slate-400">
              <span>Demo Transcript</span>
              <span className="font-mono">stlpp_examples --demo {currentMeta.key}</span>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">
              {activeTranscript}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
