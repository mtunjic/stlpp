import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BinaryCounter,
  exclusiveScan,
  extendedGcd,
  fold,
  gather,
  partitionStable,
  power,
  scan,
  steinGcd,
} from '../mt/algorithms';
import { HEADER_CATALOG, HeaderCatalogItem } from '../mt/libraryCatalog';
import {
  editDistance,
  gallopLowerBound,
  kWayMerge,
  quickselectN,
  radixSort,
  setDifference,
  setSymmetricDifference,
  sieveOfEratosthenes,
} from '../mt/modern';

type AlgoChoice =
  | 'scan'
  | 'exclusive_scan'
  | 'fold'
  | 'binary_counter'
  | 'gather_even'
  | 'partition_even'
  | 'power'
  | 'gcd'
  | 'radix_sort'
  | 'quickselect_n'
  | 'sieve'
  | 'set_diff'
  | 'k_way_merge'
  | 'gallop_lb'
  | 'edit_distance';

type OpChoice = 'plus' | 'multiplies' | 'minimum' | 'maximum';

const OPS: Record<OpChoice, { label: string; cpp: string; identity: number; fn: (a: number, b: number) => number }> = {
  plus: { label: 'plus (+)', cpp: 'mt::plus<int>{}', identity: 0, fn: (a, b) => a + b },
  multiplies: { label: 'multiplies (×)', cpp: 'mt::multiplies<int>{}', identity: 1, fn: (a, b) => a * b },
  minimum: { label: 'minimum (min)', cpp: 'mt::minimum<int>{}', identity: Number.POSITIVE_INFINITY, fn: (a, b) => Math.min(a, b) },
  maximum: { label: 'maximum (max)', cpp: 'mt::maximum<int>{}', identity: Number.NEGATIVE_INFINITY, fn: (a, b) => Math.max(a, b) },
};

const MODULE_FILTERS: ReadonlyArray<'all' | HeaderCatalogItem['module']> = [
  'all',
  'algorithms',
  'containers',
  'iterators',
  'extensions',
];

export function AlgorithmsView() {
  const [seqText, setSeqText] = useState('1, 2, 3, 4, 5, 6');
  const [algo, setAlgo] = useState<AlgoChoice>('scan');
  const [opKey, setOpKey] = useState<OpChoice>('plus');
  const [paramA, setParamA] = useState(48);
  const [paramB, setParamB] = useState(18);

  const [moduleFilter, setModuleFilter] = useState<'all' | HeaderCatalogItem['module']>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const parsedSeq = useMemo(() => {
    const tokens = seqText
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const nums = tokens.map(Number).filter((n) => !Number.isNaN(n));
    return nums;
  }, [seqText]);

  const pipelineOutput = useMemo(() => {
    const op = OPS[opKey];
    if (algo === 'power') {
      const exp = Math.max(0, Math.min(30, Math.trunc(paramB)));
      const val = power(paramA, exp, op.fn, op.identity);
      return {
        summary: `power(${paramA}, ${exp}, ${op.label}) = ${val}`,
        cpp: `mt::power(${paramA}, ${exp}, ${op.cpp}, ${op.identity}); // ${val}`,
        detail: `Associative semigroup exponentiation in O(log ${exp}) steps.`,
      };
    }
    if (algo === 'gcd') {
      const g = steinGcd(paramA, paramB);
      const ext = extendedGcd(paramA, paramB);
      return {
        summary: `stein_gcd(${paramA}, ${paramB}) = ${g}   ·   Bézout: ${paramA}×(${ext.x}) + ${paramB}×(${ext.y}) = ${ext.g}`,
        cpp: `auto [g, x, y] = mt::extended_gcd(${paramA}, ${paramB}); // g=${ext.g}, x=${ext.x}, y=${ext.y}`,
        detail: `Stein's binary GCD avoids division; extended_gcd solves Bézout coefficients.`,
      };
    }
    if (parsedSeq.length === 0) {
      return {
        summary: 'Enter one or more comma-separated integers to run the pipeline.',
        cpp: 'std::vector<int> v{};',
        detail: 'Empty range.',
      };
    }
    if (algo === 'scan') {
      const res = scan(parsedSeq, op.fn);
      return {
        summary: `[${res.join(', ')}]`,
        cpp: `mt::scan(v, ${op.cpp}); // {${res.join(', ')}}`,
        detail: `Inclusive prefix scan across ${parsedSeq.length} elements.`,
      };
    }
    if (algo === 'exclusive_scan') {
      const init = Number.isFinite(op.identity) ? op.identity : parsedSeq[0];
      const res = exclusiveScan(parsedSeq, init, op.fn);
      return {
        summary: `[${res.join(', ')}]`,
        cpp: `mt::exclusive_scan(v, ${init}, ${op.cpp}); // {${res.join(', ')}}`,
        detail: `Exclusive prefix scan seeded with identity ${init}.`,
      };
    }
    if (algo === 'fold') {
      const init = Number.isFinite(op.identity) ? op.identity : parsedSeq[0];
      const res = Number.isFinite(op.identity)
        ? fold(parsedSeq, init, op.fn)
        : fold(parsedSeq.slice(1), parsedSeq[0], op.fn);
      return {
        summary: `${res}`,
        cpp: `mt::fold(v, ${init}, ${op.cpp}); // ${res}`,
        detail: `Sequential left-associated reduction over ${parsedSeq.length} elements.`,
      };
    }
    if (algo === 'binary_counter') {
      const zero = Number.isFinite(op.identity) ? op.identity : parsedSeq[0];
      const counter = new BinaryCounter<number>(op.fn, zero);
      for (const n of parsedSeq) counter.add(n);
      const reduced = counter.reduce();
      const slotStr = counter
        .slots()
        .map((s, idx) => `2^${idx}:${s === undefined ? '·' : s}`)
        .join('  ');
      return {
        summary: `reduce() = ${reduced}   (slots: ${slotStr})`,
        cpp: `mt::binary_counter<int, decltype(op)> c(op, ${zero}); // reduce() == ${reduced}`,
        detail: `Stepanov's log-depth binary counter merges equal-weight subtrees automatically.`,
      };
    }
    if (algo === 'gather_even') {
      const copy = [...parsedSeq];
      const mid = Math.floor(copy.length / 2);
      const [lo, hi] = gather(copy, mid, (x) => x % 2 === 0);
      return {
        summary: `[${copy.join(', ')}]   (evens gathered in [${lo}, ${hi}))`,
        cpp: `auto [lo, hi] = mt::gather(v.begin(), v.end(), v.begin() + ${mid}, is_even);`,
        detail: `Stable clustering around midpoint index ${mid}.`,
      };
    }
    if (algo === 'radix_sort') {
      const sorted = radixSort(parsedSeq);
      return {
        summary: `[${sorted.join(', ')}]`,
        cpp: `mt::radix_sort(v); // {${sorted.join(', ')}}`,
        detail: `O(n) stable 8-bit LSD radix sort constrained on C++23 Radix_key.`,
      };
    }
    if (algo === 'quickselect_n') {
      const k = Math.max(0, Math.min(parsedSeq.length - 1, Math.trunc(paramA) % Math.max(1, parsedSeq.length)));
      const res = quickselectN(parsedSeq, k);
      return {
        summary: `k=${k} → ${res.value}   (partitioned: [${res.partitioned.join(', ')}])`,
        cpp: `auto it = mt::quickselect_n(v.begin(), v.size(), ${k}); // *it == ${res.value}`,
        detail: `3-way Dutch partition with median-of-3 pivot in expected O(n) time.`,
      };
    }
    if (algo === 'sieve') {
      const limit = Math.max(2, Math.min(500, Math.trunc(paramA) || 60));
      const primes = sieveOfEratosthenes(limit);
      return {
        summary: `π(${limit}) = ${primes.length}: [${primes.slice(0, 18).join(', ')}${primes.length > 18 ? ', …' : ''}]`,
        cpp: `auto primes = mt::sieve_of_eratosthenes(${limit}); // ${primes.length} primes`,
        detail: `Odd-only bitset Sieve of Eratosthenes in O(n log log n) time.`,
      };
    }
    if (algo === 'set_diff') {
      const aSorted = [...parsedSeq].sort((x, y) => x - y);
      const bSorted = [2, 4, 6, 8];
      const diff = setDifference(aSorted, bSorted);
      const sym = setSymmetricDifference(aSorted, bSorted);
      return {
        summary: `A \\ B = [${diff.join(', ')}]   ·   A △ B = [${sym.join(', ')}]`,
        cpp: `mt::set_difference(a.begin(), a.end(), b.begin(), b.end(), out); // B={2,4,6,8}`,
        detail: `Linear-time sorted-range set algebra against B = {2, 4, 6, 8}.`,
      };
    }
    if (algo === 'k_way_merge') {
      const mid = Math.ceil(parsedSeq.length / 2);
      const r1 = parsedSeq.slice(0, mid).sort((x, y) => x - y);
      const r2 = parsedSeq.slice(mid).sort((x, y) => x - y);
      const r3 = [0, 5, 10];
      const merged = kWayMerge([r1, r2, r3]);
      return {
        summary: `[${merged.join(', ')}]`,
        cpp: `auto out = mt::k_way_merge(runs); // 3 sorted runs via dynamic_pqueue`,
        detail: `Min-heap k-way merge combining split sorted runs with {0, 5, 10}.`,
      };
    }
    if (algo === 'gallop_lb') {
      const sorted = [...parsedSeq].sort((x, y) => x - y);
      const target = Math.trunc(paramA);
      const res = gallopLowerBound(sorted, target);
      return {
        summary: `lower_bound(${target}) → index ${res.index} in ${res.probes} probes`,
        cpp: `auto it = mt::gallop_lower_bound(sorted.begin(), sorted.end(), ${target});`,
        detail: `Exponential galloping search finds near-front targets in O(log idx) probes.`,
      };
    }
    if (algo === 'edit_distance') {
      const a = String(seqText.trim() || 'kitten');
      const b = 'sitting';
      const d = editDistance([...a], [...b]);
      return {
        summary: `edit_distance("${a}", "${b}") = ${d}`,
        cpp: `std::size_t d = mt::edit_distance(std::string_view("${a}"), std::string_view("${b}")); // ${d}`,
        detail: `Generic Levenshtein distance over any two random-access sequences in O(min(m, n)) space.`,
      };
    }
    const copy = [...parsedSeq];
    const p = partitionStable(copy, (x) => x % 2 === 0);
    return {
      summary: `[${copy.slice(0, p).join(', ')} | ${copy.slice(p).join(', ')}]   (pivot index ${p})`,
      cpp: `auto mid = mt::partition_stable(v.begin(), v.end(), is_even); // index ${p}`,
      detail: `Preserves relative ordering on both sides of the predicate boundary.`,
    };
  }, [algo, opKey, parsedSeq, paramA, paramB, seqText]);

  const filteredHeaders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HEADER_CATALOG.filter((item) => {
      if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        item.header.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.symbols.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [moduleFilter, searchQuery]);

  const isScalarAlgo = algo === 'power' || algo === 'gcd' || algo === 'sieve';

  return (
    <div className="space-y-8">
      {/* Interactive Stepanov Generic Machine Pipeline */}
      <section className="rounded-md border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-200 pb-4">
          <div className="text-xs text-slate-500">
            C++23 Concepts → Functors → Algorithms → Iterators → Layout
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Generic Machine Playground
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Combine a layout sequence, an STL++ algorithm, and an associative functor to inspect both the live result
            and the corresponding C++23 <code className="text-slate-800">namespace mt</code> call.
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {!isScalarAlgo ? (
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
              Layout Sequence (comma-separated integers)
              <input
                type="text"
                value={seqText}
                onChange={(e) => setSeqText(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#123a6b] focus:outline-none"
              />
            </label>
          ) : (
            <div className={algo === 'sieve' ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 gap-3'}>
              <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
                {algo === 'power' ? 'Base a' : algo === 'sieve' ? 'Prime upper limit N' : 'Integer a'}
                <input
                  type="number"
                  value={paramA}
                  onChange={(e) => setParamA(Number(e.target.value) || 0)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </label>
              {algo !== 'sieve' && (
                <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
                  {algo === 'power' ? 'Exponent n' : 'Integer b'}
                  <input
                    type="number"
                    value={paramB}
                    onChange={(e) => setParamB(Number(e.target.value) || 0)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                  />
                </label>
              )}
            </div>
          )}

          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
            Algorithm
            <select
              value={algo}
              onChange={(e) => setAlgo(e.target.value as AlgoChoice)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#123a6b] focus:outline-none"
            >
              <option value="scan">mt::scan (inclusive prefix)</option>
              <option value="exclusive_scan">mt::exclusive_scan</option>
              <option value="fold">mt::fold (left-associated)</option>
              <option value="binary_counter">mt::binary_counter (balanced tree)</option>
              <option value="gather_even">mt::gather (evens → midpoint)</option>
              <option value="partition_even">mt::partition_stable (evens | odds)</option>
              <option value="power">mt::power (semigroup exponentiation)</option>
              <option value="gcd">mt::stein_gcd &amp; extended_gcd</option>
              <option value="radix_sort">mt::radix_sort (O(n) 8-bit LSD)</option>
              <option value="quickselect_n">mt::quickselect_n (3-way Dutch)</option>
              <option value="sieve">mt::sieve_of_eratosthenes</option>
              <option value="set_diff">mt::set_difference &amp; symmetric</option>
              <option value="k_way_merge">mt::k_way_merge (min-heap)</option>
              <option value="gallop_lb">mt::gallop_lower_bound</option>
              <option value="edit_distance">mt::edit_distance (Levenshtein)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700">
            Functor
            <select
              value={opKey}
              disabled={
                algo !== 'scan' &&
                algo !== 'exclusive_scan' &&
                algo !== 'fold' &&
                algo !== 'binary_counter' &&
                algo !== 'power'
              }
              onChange={(e) => setOpKey(e.target.value as OpChoice)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#123a6b] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
            >
              {(Object.keys(OPS) as OpChoice[]).map((k) => (
                <option key={k} value={k}>
                  {OPS[k].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 lg:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-[#f3f7fc] p-4">
            <div className="text-xs text-slate-600">Live Evaluation Output</div>
            <div
              data-testid="pipeline-result"
              className="mt-1.5 font-mono text-base font-semibold text-[#123a6b] break-words tabular-nums"
            >
              {pipelineOutput.summary}
            </div>
            <p className="mt-1.5 text-xs text-slate-600">{pipelineOutput.detail}</p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-900 p-4 text-slate-100">
            <div className="text-xs text-slate-400">Equivalent C++23 Call</div>
            <pre className="mt-1.5 overflow-x-auto font-mono text-xs text-slate-100">
              {pipelineOutput.cpp}
            </pre>
          </div>
        </div>
      </section>

      {/* Header Catalog */}
      <section className="rounded-md border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">C++23 Header Reference</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Include <code className="text-slate-700">"stlpp.h"</code> · v0.4.0 ·{' '}
              <span className="tabular-nums">{filteredHeaders.length}</span> headers shown
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1 rounded-md bg-slate-100 p-1" role="tablist" aria-label="Module filter">
              {MODULE_FILTERS.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  role="tab"
                  aria-selected={moduleFilter === mod}
                  onClick={() => setModuleFilter(mod)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                    moduleFilter === mod
                      ? 'bg-white text-[#123a6b] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mod}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                aria-label="Search headers or symbols"
                placeholder="Filter symbols or headers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#123a6b] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {filteredHeaders.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No headers match &ldquo;{searchQuery}&rdquo;. Clear the filter to browse all modules.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredHeaders.map((item) => (
              <div key={item.header} className="grid gap-3 py-4 lg:grid-cols-[230px_minmax(0,1fr)_340px] lg:items-start">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#123a6b]">{item.header}</div>
                  <div className="mt-0.5 text-xs capitalize text-slate-500">{item.module}</div>
                </div>
                <div>
                  <div className="font-mono text-xs text-slate-800">{item.symbols.join(' · ')}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                </div>
                <pre className="overflow-x-auto rounded border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-800">
                  {item.cppExample}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
