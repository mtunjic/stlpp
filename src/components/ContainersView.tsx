import { ArrowLeft, ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DisjointSet, RingBuffer, Tape, Zipper } from '../mt/containers';
import {
  AvlRopePanel,
  HTablePanel,
  MonoidTreesPanel,
  PrefixCachePanel,
} from './ModernContainerPanels';

type ContainerTab =
  | 'tape'
  | 'zipper'
  | 'ring_buffer'
  | 'disjoint_set'
  | 'rope'
  | 'htable'
  | 'monoid_trees'
  | 'prefix_cache';

const TABS: ReadonlyArray<{ id: ContainerTab; label: string; header: string }> = [
  { id: 'tape', label: 'Turing Tape', header: 'containers/tape.h' },
  { id: 'zipper', label: 'Huet Zipper', header: 'containers/zipper.h' },
  { id: 'ring_buffer', label: 'Ring Buffer', header: 'containers/ring_buffer.h' },
  { id: 'disjoint_set', label: 'Disjoint Set', header: 'containers/disjoint_set.h' },
  { id: 'rope', label: 'AVL Rope', header: 'containers/rope.h' },
  { id: 'htable', label: 'Open-Addr HTable', header: 'containers/htable.h' },
  { id: 'monoid_trees', label: 'Monoid Trees', header: 'containers/segment_tree.h · fenwick_tree.h · sparse_table.h' },
  { id: 'prefix_cache', label: 'Trie / Bloom / LRU', header: 'containers/radix_trie.h · bloom_filter.h · lru_cache.h' },
];

export function ContainersView() {
  const [active, setActive] = useState<ContainerTab>('tape');

  // 1. Tape state
  const [tape, setTape] = useState(() => new Tape<number>([1, 2, 3, 4], () => 0));
  const [tapeVersion, setTapeVersion] = useState(0);
  const [tapeInput, setTapeInput] = useState('9');

  // 2. Zipper state
  const [zipper, setZipper] = useState(() => new Zipper<string>(['A', 'B', 'C', 'D']));
  const [zipVersion, setZipVersion] = useState(0);
  const [zipValue, setZipValue] = useState('X');

  // 3. Ring Buffer state
  const [ring, setRing] = useState(() => {
    const rb = new RingBuffer<number>(5);
    rb.tryPush(10);
    rb.tryPush(20);
    return rb;
  });
  const [ringVersion, setRingVersion] = useState(0);
  const [ringNextVal, setRingNextVal] = useState(30);
  const [ringMessage, setRingMessage] = useState('Fixed capacity 5. try_push refuses when full (no overwrite).');

  // 4. Disjoint Set 5x5 interactive grid
  const GRID_N = 5;
  const [dsu, setDsu] = useState(() => new DisjointSet(GRID_N * GRID_N));
  const [dsuVersion, setDsuVersion] = useState(0);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [dsuStatus, setDsuStatus] = useState('Click any two cells to unite their components.');

  // Force re-reads after mutating stateful container instances
  void tapeVersion;
  void zipVersion;
  void ringVersion;
  void dsuVersion;

  const tapeCells = tape.cells();
  const tapeHead = tape.headIndex();
  const ringSnap = ring.snapshot();

  const handleTapeWrite = () => {
    const num = Number(tapeInput);
    if (Number.isNaN(num)) return;
    tape.write(num);
    setTapeVersion((v) => v + 1);
  };

  const handleRingPush = () => {
    const ok = ring.tryPush(ringNextVal);
    if (ok) {
      setRingMessage(`try_push(${ringNextVal}) → true (size ${ring.size()}/${ring.capacity()})`);
      setRingNextVal((n) => n + 10);
    } else {
      setRingMessage(`try_push(${ringNextVal}) → false (buffer full — refused without overwriting)`);
    }
    setRingVersion((v) => v + 1);
  };

  const handleRingPop = () => {
    const val = ring.tryPop();
    if (val === undefined) {
      setRingMessage('try_pop() → std::nullopt (buffer empty)');
    } else {
      setRingMessage(`try_pop() → ${val} (size ${ring.size()}/${ring.capacity()})`);
    }
    setRingVersion((v) => v + 1);
  };

  const handleDsuClick = (cellIdx: number) => {
    if (selectedCell === null) {
      setSelectedCell(cellIdx);
      setDsuStatus(`Selected cell ${cellIdx} (root ${dsu.find(cellIdx)}). Click another cell to unite.`);
      return;
    }
    if (selectedCell === cellIdx) {
      setSelectedCell(null);
      setDsuStatus('Selection cleared.');
      return;
    }
    const merged = dsu.unite(selectedCell, cellIdx);
    setDsuStatus(
      merged
        ? `unite(${selectedCell}, ${cellIdx}) → merged into root ${dsu.find(cellIdx)} (components: ${dsu.components()})`
        : `unite(${selectedCell}, ${cellIdx}) → already connected (root ${dsu.find(cellIdx)})`,
    );
    setSelectedCell(null);
    setDsuVersion((v) => v + 1);
  };

  const currentTabMeta = TABS.find((t) => t.id === active) ?? TABS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Container Sandboxes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Hands-on state inspection for STL++ containers that were never in <code className="text-slate-800">std</code>.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-md bg-slate-200/70 p-1" role="tablist" aria-label="Containers">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => setActive(t.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active === t.id ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <div className="font-mono text-xs text-slate-500">{currentTabMeta.header}</div>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{currentTabMeta.label}</h2>
          </div>
          {active === 'tape' && (
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              head={tapeHead} · read()={tape.read()} · size={tape.size()}
            </div>
          )}
          {active === 'zipper' && (
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              focus={zipper.focus() ?? '∅'} · left={zipper.leftItems().length} · right={zipper.rightItems().length}
            </div>
          )}
          {active === 'ring_buffer' && (
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              size={ringSnap.size}/{ringSnap.capacity} · readIdx={ringSnap.readIdx} · writeIdx={ringSnap.writeIdx}
            </div>
          )}
          {active === 'disjoint_set' && (
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              elements={GRID_N * GRID_N} · components={dsu.components()}
            </div>
          )}
        </div>

        {/* TURING TAPE */}
        {active === 'tape' && (
          <div className="mt-6 space-y-6">
            <p className="text-sm text-slate-600">
              Stepping <code className="text-slate-800">left()</code> or <code className="text-slate-800">right()</code>{' '}
              past the boundary grows a new default cell (<code className="text-slate-800">0</code>) automatically.
            </p>

            <div className="flex flex-wrap items-center gap-2 overflow-x-auto py-2">
              {tapeCells.map((val, idx) => {
                const isHead = idx === tapeHead;
                return (
                  <div key={idx} className="flex flex-col items-center">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-md border font-mono text-base font-semibold tabular-nums transition-colors ${
                        isHead
                          ? 'border-[#123a6b] bg-[#123a6b] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {val}
                    </div>
                    <span className="mt-1 font-mono text-[11px] text-slate-500">
                      {isHead ? 'HEAD' : idx}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  tape.left();
                  setTapeVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Step Left
              </button>
              <button
                type="button"
                onClick={() => {
                  tape.right();
                  setTapeVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                Step Right
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-2">
                <label htmlFor="tape-write-input" className="sr-only">
                  Value to write at head
                </label>
                <input
                  id="tape-write-input"
                  type="number"
                  value={tapeInput}
                  onChange={(e) => setTapeInput(e.target.value)}
                  className="w-20 rounded-md border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleTapeWrite}
                  className="rounded-md bg-[#123a6b] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
                >
                  Write Cell
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTape(new Tape<number>([1, 2, 3, 4], () => 0));
                  setTapeVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}

        {/* HUET ZIPPER */}
        {active === 'zipper' && (
          <div className="mt-6 space-y-6">
            <p className="text-sm text-slate-600">
              Huet zipper splits the sequence into <code className="text-slate-800">[left stack | focus | right stack]</code>{' '}
              for O(1) local cursor edits without copying the surrounding buffer.
            </p>

            <div className="flex flex-wrap items-center gap-2 py-2">
              {zipper.leftItems().map((item, idx) => (
                <div
                  key={`l-${idx}`}
                  className="flex h-12 min-w-12 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-700"
                >
                  {item}
                </div>
              ))}
              {zipper.focus() !== undefined ? (
                <div className="flex flex-col items-center">
                  <div className="flex h-14 min-w-14 items-center justify-center rounded-md border-2 border-[#123a6b] bg-[#123a6b] px-3 font-mono text-base font-bold text-white">
                    {zipper.focus()}
                  </div>
                  <span className="mt-1 font-mono text-[11px] font-medium text-[#123a6b]">FOCUS</span>
                </div>
              ) : (
                <div className="text-sm text-slate-500">Empty zipper — insert a token to begin.</div>
              )}
              {zipper.rightItems().map((item, idx) => (
                <div
                  key={`r-${idx}`}
                  className="flex h-12 min-w-12 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-700"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={!zipper.canMoveLeft()}
                onClick={() => {
                  zipper.moveLeft();
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Move Left
              </button>
              <button
                type="button"
                disabled={!zipper.canMoveRight()}
                onClick={() => {
                  zipper.moveRight();
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                Move Right
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <label htmlFor="zipper-token-input" className="sr-only">
                Token value
              </label>
              <input
                id="zipper-token-input"
                type="text"
                maxLength={4}
                value={zipValue}
                onChange={(e) => setZipValue(e.target.value)}
                className="w-16 rounded-md border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-900"
              />
              <button
                type="button"
                onClick={() => {
                  if (!zipValue.trim()) return;
                  zipper.insertLeft(zipValue.trim());
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Insert Left
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!zipValue.trim()) return;
                  zipper.insertRight(zipValue.trim());
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#123a6b] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
              >
                <Plus className="h-3.5 w-3.5" />
                Insert Right
              </button>
              <button
                type="button"
                disabled={zipper.empty()}
                onClick={() => {
                  zipper.deleteFocus();
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Focus
              </button>
              <button
                type="button"
                onClick={() => {
                  setZipper(new Zipper<string>(['A', 'B', 'C', 'D']));
                  setZipVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}

        {/* RING BUFFER */}
        {active === 'ring_buffer' && (
          <div className="mt-6 space-y-6">
            <p className="text-sm text-slate-600">
              Fixed-capacity wrap-around queue. Unlike <code className="text-slate-800">tape</code>,{' '}
              <code className="text-slate-800">ring_buffer::try_push</code> returns <code className="text-slate-800">false</code>{' '}
              when full instead of silently overwriting unread items.
            </p>

            <div className="grid grid-cols-5 gap-3 max-w-xl">
              {ringSnap.slots.map((slot, idx) => {
                const isRead = idx === ringSnap.readIdx;
                const isWrite = idx === ringSnap.writeIdx;
                return (
                  <div key={idx} className="flex flex-col items-center">
                    <div
                      className={`flex h-16 w-full items-center justify-center rounded-md border font-mono text-base font-semibold tabular-nums ${
                        slot !== undefined
                          ? 'border-[#123a6b] bg-[#f3f7fc] text-[#123a6b]'
                          : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
                      }`}
                    >
                      {slot !== undefined ? slot : '—'}
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] text-slate-500">
                      [{idx}] {isRead && isWrite ? 'R/W' : isRead ? 'READ' : isWrite ? 'WRITE' : ''}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              role="status"
              className={`rounded-md border px-3.5 py-2.5 font-mono text-xs ${
                ringMessage.includes('false')
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              {ringMessage}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleRingPush}
                className="rounded-md bg-[#123a6b] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c2749]"
              >
                try_push({ringNextVal})
              </button>
              <button
                type="button"
                onClick={handleRingPop}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                try_pop()
              </button>
              <button
                type="button"
                onClick={() => {
                  const rb = new RingBuffer<number>(5);
                  rb.tryPush(10);
                  rb.tryPush(20);
                  setRing(rb);
                  setRingNextVal(30);
                  setRingMessage('Reset ring buffer to [10, 20].');
                  setRingVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}

        {/* DISJOINT SET */}
        {active === 'disjoint_set' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">{dsuStatus}</p>
              <button
                type="button"
                onClick={() => {
                  setDsu(new DisjointSet(GRID_N * GRID_N));
                  setSelectedCell(null);
                  setDsuStatus('Reset to 25 singleton components.');
                  setDsuVersion((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Grid
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 max-w-md">
              {Array.from({ length: GRID_N * GRID_N }, (_, idx) => {
                const root = dsu.find(idx);
                const size = dsu.componentSize(idx);
                const isSelected = selectedCell === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleDsuClick(idx)}
                    aria-label={`Cell ${idx}, root ${root}, component size ${size}`}
                    className={`flex h-16 flex-col items-center justify-center rounded-md border font-mono transition-colors ${
                      isSelected
                        ? 'border-[#123a6b] bg-[#123a6b] text-white'
                        : size > 1
                          ? 'border-[#123a6b]/40 bg-[#f3f7fc] text-[#123a6b]'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-sm font-semibold tabular-nums">{idx}</span>
                    <span className={`text-[10px] ${isSelected ? 'text-slate-200' : 'text-slate-500'}`}>
                      r:{root} · s:{size}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {active === 'rope' && <AvlRopePanel />}
        {active === 'htable' && <HTablePanel />}
        {active === 'monoid_trees' && <MonoidTreesPanel />}
        {active === 'prefix_cache' && <PrefixCachePanel />}
      </div>
    </div>
  );
}
