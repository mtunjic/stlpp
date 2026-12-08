import { Play } from 'lucide-react';
import { useState } from 'react';
import { BinaryCounter, fold, reduceBalanced, scan } from '../mt/algorithms';
import { BENCHMARK_RUN } from '../mt/libraryCatalog';
import { SegmentTree, radixSort, sieveOfEratosthenes } from '../mt/modern';

type MetricMode = 'cpuTimeNs' | 'realTimeNs' | 'itemsPerSecond';

interface LiveBenchRow {
  label: string;
  opsPerSec: number;
  avgUs: number;
  checksum: number;
}

export function BenchmarksView() {
  const [metric, setMetric] = useState<MetricMode>('cpuTimeNs');
  const [liveSize, setLiveSize] = useState(1024);
  const [liveRows, setLiveRows] = useState<LiveBenchRow[] | null>(null);

  const entries = BENCHMARK_RUN.entries;
  const maxVal = Math.max(
    ...entries.map((e) => (metric === 'itemsPerSecond' ? e.itemsPerSecond : e[metric])),
    1,
  );

  const runBrowserMicrobench = () => {
    const data = Array.from({ length: liveSize }, (_, i) => (i % 97) + 1);
    const iters = liveSize <= 1024 ? 400 : 120;

    const measure = (label: string, fn: () => number): LiveBenchRow => {
      let checksum = 0;
      const t0 = performance.now();
      for (let i = 0; i < iters; i++) {
        checksum = fn();
      }
      const elapsedMs = Math.max(0.01, performance.now() - t0);
      const avgUs = (elapsedMs * 1000) / iters;
      const opsPerSec = (liveSize * iters) / (elapsedMs / 1000);
      return { label, opsPerSec, avgUs, checksum };
    };

    const shuffled = Array.from({ length: liveSize }, (_, i) => ((i * 2654435761) | 0) % 50000);
    const seg = new SegmentTree(data, (a, b) => a + b, 0);

    const rows: LiveBenchRow[] = [
      measure('fold (left-assoc +)', () => fold(data, 0, (a, b) => a + b)),
      measure('reduce_balanced (+)', () => reduceBalanced(data, (a, b) => a + b, 0)),
      measure('binary_counter.add + reduce', () => {
        const c = new BinaryCounter<number>((a, b) => a + b, 0);
        for (let i = 0; i < data.length; i++) c.add(data[i]);
        return c.reduce();
      }),
      measure('scan (inclusive prefix +)', () => {
        const out = scan(data, (a, b) => a + b);
        return out[out.length - 1] ?? 0;
      }),
      measure('radix_sort (8-bit LSD signed)', () => {
        const out = radixSort(shuffled);
        return out[out.length - 1] ?? 0;
      }),
      measure('Array.sort (JS comparison)', () => {
        const out = [...shuffled].sort((a, b) => a - b);
        return out[out.length - 1] ?? 0;
      }),
      measure('segment_tree.query (64 ranges)', () => {
        let acc = 0;
        for (let q = 0; q < 64; q++) {
          acc += seg.query(q, liveSize - q);
        }
        return acc;
      }),
      measure('sieve_of_eratosthenes(n)', () => sieveOfEratosthenes(liveSize).length),
    ];
    setLiveRows(rows);
  };

  const formatMetric = (val: number) => {
    if (metric === 'itemsPerSecond') {
      return `${(val / 1e6).toFixed(1)} M/s`;
    }
    return `${val.toFixed(1)} ns`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Benchmark Telemetry</h1>
          <p className="mt-1 text-sm text-slate-600">
            Recorded Google Benchmark run from <code className="text-slate-800">bench/history.json</code> (
            {BENCHMARK_RUN.id} · {BENCHMARK_RUN.hostName} · {BENCHMARK_RUN.numCpus} CPUs @ {BENCHMARK_RUN.mhzPerCpu}{' '}
            MHz · {BENCHMARK_RUN.buildType} build, n={BENCHMARK_RUN.n}).
          </p>
        </div>

        <div className="flex gap-1 rounded-md bg-slate-200/70 p-1" role="tablist" aria-label="Benchmark metric">
          <button
            type="button"
            role="tab"
            aria-selected={metric === 'cpuTimeNs'}
            onClick={() => setMetric('cpuTimeNs')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              metric === 'cpuTimeNs' ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            CPU Time (ns)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={metric === 'realTimeNs'}
            onClick={() => setMetric('realTimeNs')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              metric === 'realTimeNs' ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Real Time (ns)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={metric === 'itemsPerSecond'}
            onClick={() => setMetric('itemsPerSecond')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              metric === 'itemsPerSecond' ? 'bg-white text-[#123a6b] shadow-2xs' : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Throughput (M/s)
          </button>
        </div>
      </div>

      {/* Recorded C++ Benchmark Chart + Table */}
      <section className="rounded-md border border-slate-200 bg-white p-6 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {metric === 'itemsPerSecond'
                ? 'Higher throughput is faster (million items/sec)'
                : 'Lower latency is faster (nanoseconds per 1,024-element run)'}
            </span>
            <span>Navy: STL++ (namespace mt) · Slate: std::accumulate baseline</span>
          </div>

          <div className="space-y-3">
            {entries.map((entry) => {
              const raw = metric === 'itemsPerSecond' ? entry.itemsPerSecond : entry[metric];
              const pct = Math.max(3, (raw / maxVal) * 100);
              return (
                <div key={entry.name} className="grid items-center gap-3 sm:grid-cols-[190px_minmax(0,1fr)_96px]">
                  <div className="font-mono text-xs font-medium text-slate-800 truncate">{entry.shortName}</div>
                  <div className="h-6 w-full overflow-hidden rounded-sm bg-slate-100">
                    <div
                      className={`h-full transition-all duration-200 ${
                        entry.category === 'std' ? 'bg-slate-500' : 'bg-[#123a6b]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatMetric(raw)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto border-t border-slate-200 pt-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4 font-medium">Benchmark</th>
                <th className="py-2 pr-4 font-medium text-right">CPU Time (ns)</th>
                <th className="py-2 pr-4 font-medium text-right">Real Time (ns)</th>
                <th className="py-2 pr-4 font-medium text-right">Iterations</th>
                <th className="py-2 font-medium text-right">Throughput (M items/s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {entries.map((entry) => (
                <tr key={entry.name} className="hover:bg-slate-50">
                  <td className="py-2 pr-4 font-medium text-slate-900">{entry.name}</td>
                  <td className="py-2 pr-4 text-right text-slate-700">{entry.cpuTimeNs.toFixed(1)}</td>
                  <td className="py-2 pr-4 text-right text-slate-700">{entry.realTimeNs.toFixed(1)}</td>
                  <td className="py-2 pr-4 text-right text-slate-600">{entry.iterations.toLocaleString()}</td>
                  <td className="py-2 text-right font-semibold text-[#123a6b]">
                    {(entry.itemsPerSecond / 1e6).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Browser JS/TS Micro-Benchmark */}
      <section className="rounded-md border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Live Browser Micro-Benchmark</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Time the TypeScript ports of <code className="text-slate-700">fold</code>,{' '}
              <code className="text-slate-700">reduce_balanced</code>,{' '}
              <code className="text-slate-700">binary_counter</code>, and <code className="text-slate-700">scan</code>{' '}
              directly in your browser engine.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              aria-label="Array size"
              value={liveSize}
              onChange={(e) => setLiveSize(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
            >
              <option value={256}>n = 256</option>
              <option value={1024}>n = 1,024</option>
              <option value={4096}>n = 4,096</option>
            </select>
            <button
              type="button"
              onClick={runBrowserMicrobench}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#123a6b] px-4 py-2 text-xs font-medium text-white hover:bg-[#0c2749] whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              Run Benchmark
            </button>
          </div>
        </div>

        {liveRows === null ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Select an array size and click <span className="font-medium text-slate-800">Run Benchmark</span> to measure live
            browser timings.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Algorithm (n={liveSize.toLocaleString()})</th>
                  <th className="py-2 pr-4 font-medium text-right">Avg Time (µs)</th>
                  <th className="py-2 pr-4 font-medium text-right">Throughput (M items/s)</th>
                  <th className="py-2 font-medium text-right">Checksum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {liveRows.map((row) => (
                  <tr key={row.label}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{row.label}</td>
                    <td className="py-2 pr-4 text-right text-slate-700">{row.avgUs.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-right font-semibold text-[#123a6b]">
                      {(row.opsPerSec / 1e6).toFixed(2)}
                    </td>
                    <td className="py-2 text-right text-slate-600">{row.checksum.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
