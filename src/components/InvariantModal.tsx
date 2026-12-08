import { CheckCircle2, X, XCircle } from 'lucide-react';
import { extendedGcd, kmpMatches, power, scan } from '../mt/algorithms';
import { HTable, RingBuffer, Rope, Tape, Zipper } from '../mt/containers';
import {
  fibModPower,
  runAdaptiveSortDemo,
  runBTreeDemo,
  runCombinationsDemo,
  runDijkstraDemo,
  runOrbitDemo,
  runQuadtreeDemo,
} from '../mt/demos';
import {
  BloomFilter,
  FenwickTree,
  GRAPH_PRESETS,
  LRUCache,
  RadixTrie,
  SegmentTree,
  SparseTable,
  buildPresetGraph,
  dijkstraGraph,
  editDistance,
  kWayMerge,
  kruskalMst,
  quickselectN,
  radixSort,
  setDifference,
  sieveOfEratosthenes,
  tarjanScc,
  topologicalSortGraph,
} from '../mt/modern';

export interface CheckResult {
  name: string;
  detail: string;
  passed: boolean;
  ms: number;
}

export function runLiveInvariantChecks(): CheckResult[] {
  const checks: Array<{ name: string; run: () => string }> = [
    {
      name: 'mt::power (2×2 matrix F_1000000)',
      run: () => {
        const v = fibModPower(1_000_000);
        if (v !== 918091266n || power(2, 10, (a, b) => a * b, 1) !== 1024) {
          throw new Error('power mismatch');
        }
        return 'F_1000000 ≡ 918091266 (mod 10⁹+7)';
      },
    },
    {
      name: 'mt::connection_point (EoP ρ-orbit)',
      run: () => {
        const res = runOrbitDemo(0, 'eop');
        if (res.connection !== 3 || res.stemLength !== 3 || res.cycleLength !== 4) {
          throw new Error('orbit mismatch');
        }
        return 'entry=3, μ=3, λ=4, circular=false';
      },
    },
    {
      name: 'mt::matches & mt::scan (KMP + prefix)',
      run: () => {
        const hits = kmpMatches('ababcababa', 'aba');
        const pref = scan([1, 2, 3, 4], (a, b) => a + b);
        if (hits.join(',') !== '0,5,7' || pref.join(',') !== '1,3,6,10') {
          throw new Error('kmp/scan mismatch');
        }
        return 'hits={0,5,7}, scan={1,3,6,10}';
      },
    },
    {
      name: 'mt::next_combination & next_permutation',
      run: () => {
        const c = runCombinationsDemo(3);
        if (c.combinations.length !== 20 || !c.restoredAfterCombos || c.permutations.length !== 6) {
          throw new Error('combo mismatch');
        }
        return 'C(6,3)=20, P(3,3)=6, restored=true';
      },
    },
    {
      name: 'mt::extended_gcd (Bézout identity)',
      run: () => {
        const { g, x, y } = extendedGcd(30, 12);
        if (g !== 6 || 30 * x + 12 * y !== g) throw new Error('gcd mismatch');
        return `30×(${x}) + 12×(${y}) = ${g}`;
      },
    },
    {
      name: 'mt::tape, ring_buffer, zipper, rope',
      run: () => {
        const t = new Tape([1, 2], () => 0);
        t.left();
        const rb = new RingBuffer<number>(2);
        rb.tryPush(1);
        rb.tryPush(2);
        const refused = !rb.tryPush(3);
        const z = new Zipper([1, 2, 3]);
        z.moveRight();
        z.insertRight(9);
        const r = Rope.concat(new Rope('hello '), new Rope('world'));
        if (t.cells().length !== 3 || !refused || z.toArray().join(',') !== '1,2,9,3' || r.toString() !== 'hello world') {
          throw new Error('container mismatch');
        }
        return 'tape grows, ring refuses full, zipper & rope exact';
      },
    },
    {
      name: 'mt::quadtree (range + Chebyshev refine)',
      run: () => {
        const qt = runQuadtreeDemo();
        if (!qt.countsMatch || !qt.refinedMatchesBrute) throw new Error('quadtree mismatch');
        return `${qt.hits.length} range hits & nearest match brute force`;
      },
    },
    {
      name: 'mt::dynamic_pqueue (Dijkstra decrease-key)',
      run: () => {
        const d = runDijkstraDemo();
        if (d.distances[3] !== 3 || d.paths[3].join('→') !== 'HQ→Gate→Dock→Yard') {
          throw new Error('dijkstra mismatch');
        }
        return 'HQ→Gate→Dock→Yard = 3 via decrease-key';
      },
    },
    {
      name: 'mt::btree & sort_n_adaptive postconditions',
      run: () => {
        const bt = runBTreeDemo();
        const st = runAdaptiveSortDemo(256);
        if (!bt.isoAB || bt.eqAB || !st.tiny.isSorted || !st.fat.isSorted) {
          throw new Error('btree/sort mismatch');
        }
        return 'iso(A,B)=true, eq(A,B)=false, adaptive sort verified';
      },
    },
    {
      name: 'mt::rope (AVL balance) & mt::htable (tombstone purge)',
      run: () => {
        let r = new Rope();
        for (let i = 0; i < 12; i++) r = Rope.concat(r, new Rope(`c${i}-`));
        const ht = new HTable<number>(8);
        ht.insertOrAssign('a', 1);
        ht.insertOrAssign('b', 2);
        ht.eraseWithProbe('a');
        const tombsBefore = ht.tombstones();
        ht.rehash(8);
        if (!r.isBalanced() || tombsBefore !== 1 || ht.tombstones() !== 0 || ht.find('b') !== 2) {
          throw new Error('rope/htable mismatch');
        }
        return `AVL height=${r.depth()} balanced, htable tombstones 1→0 on rehash`;
      },
    },
    {
      name: 'mt::segment_tree, fenwick_tree & sparse_table',
      run: () => {
        const arr = [12, 4, 18, 7, 3, 21, 9];
        const seg = new SegmentTree(arr, (a, b) => a + b, 0);
        const bit = new FenwickTree(arr);
        const sp = new SparseTable(arr, (a, b) => (a < b ? a : b));
        if (seg.query(1, 5) !== bit.rangeQuery(1, 5) || sp.query(1, 6) !== 3) {
          throw new Error('range tree mismatch');
        }
        return 'seg(1,5)==bit(1,5)==32, sparse_min(1,6)==3';
      },
    },
    {
      name: 'mt::csr_graph + bfs, topo, dijkstra, kruskal, tarjan_scc',
      run: () => {
        const dag = buildPresetGraph(GRAPH_PRESETS[0]).csr;
        const cyc = buildPresetGraph(GRAPH_PRESETS[1]).csr;
        const net = GRAPH_PRESETS[2];
        const scc = tarjanScc(buildPresetGraph(GRAPH_PRESETS[3]).csr);
        const topoOk = topologicalSortGraph(dag);
        const topoCyc = topologicalSortGraph(cyc);
        const dij = dijkstraGraph(dag, 0);
        const mst = kruskalMst(net.nodes.length, net.edges);
        if (!topoOk.ok || topoCyc.ok || !dij.ok || mst.totalWeight !== 11 || scc.components.length !== 3) {
          throw new Error('graph ops mismatch');
        }
        return 'DAG topo ok, cycle rejected, MST=11, 3 SCCs';
      },
    },
    {
      name: 'mt::radix_sort & EoP extras (quickselect, sieve, k_way_merge)',
      run: () => {
        const rs = radixSort([42, -17, 0, 1024, -500]);
        const qs = quickselectN([9, 1, 8, 3, 7, 2, 6, 4, 5], 4);
        const primes = sieveOfEratosthenes(30);
        const diff = setDifference([1, 2, 4, 6], [2, 6]);
        const merged = kWayMerge([[1, 5], [2, 4], [3]]);
        const dist = editDistance([...'kitten'], [...'sitting']);
        if (
          rs.join(',') !== '-500,-17,0,42,1024' ||
          qs.value !== 5 ||
          primes.length !== 10 ||
          diff.join(',') !== '1,4' ||
          merged.join(',') !== '1,2,3,4,5' ||
          dist !== 3
        ) {
          throw new Error('radix/eop mismatch');
        }
        return 'radix sorted negatives, quickselect=5, π(30)=10, edit=3';
      },
    },
    {
      name: 'mt::radix_trie, bloom_filter & lru_cache',
      run: () => {
        const t = new RadixTrie<number>();
        t.insert('radix', 1);
        t.insert('range', 2);
        const bf = new BloomFilter(64, 3);
        bf.insert('stlpp');
        const cache = new LRUCache<string, number>(2);
        cache.put('a', 1);
        cache.put('b', 2);
        cache.get('a');
        const ev = cache.put('c', 3);
        if (
          t.startsWithPrefix('ra').length !== 2 ||
          !bf.possiblyContains('stlpp').result ||
          ev.evicted?.[0] !== 'b'
        ) {
          throw new Error('trie/bloom/lru mismatch');
        }
        return 'trie prefix=2, bloom 0 FN, LRU evicted "b"';
      },
    },
  ];

  return checks.map((c) => {
    const t0 = performance.now();
    try {
      const detail = c.run();
      return { name: c.name, detail, passed: true, ms: performance.now() - t0 };
    } catch (err) {
      return {
        name: c.name,
        detail: err instanceof Error ? err.message : 'Failed',
        passed: false,
        ms: performance.now() - t0,
      };
    }
  });
}

interface InvariantModalProps {
  results: CheckResult[] | null;
  onClose: () => void;
  onRerun: () => void;
}

export function InvariantModal({ results, onClose, onRerun }: InvariantModalProps) {
  if (!results) return null;
  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invariant-modal-title"
    >
      <div className="w-full max-w-2xl rounded-md border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="invariant-modal-title" className="text-base font-semibold text-slate-900">
              STL++ Invariant Verification
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {passedCount} of {results.length} postcondition checks passed in browser runtime
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification dialog"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] divide-y divide-slate-100 overflow-y-auto px-5 py-2">
          {results.map((r) => (
            <div key={r.name} className="flex items-start justify-between gap-4 py-3">
              <div className="flex items-start gap-2.5 min-w-0">
                {r.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900">{r.name}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{r.detail}</div>
                </div>
              </div>
              <span className="font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                {r.ms.toFixed(2)} ms
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={onRerun}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Re-run Checks
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#123a6b] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0c2749]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
