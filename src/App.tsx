import { useState } from 'react';
import { AlgorithmsView } from './components/AlgorithmsView';
import { BenchmarksView } from './components/BenchmarksView';
import { ContainersView } from './components/ContainersView';
import { DemosView } from './components/DemosView';
import { CheckResult, InvariantModal, runLiveInvariantChecks } from './components/InvariantModal';
import { TopBar, WorkbenchTab } from './components/TopBar';

export function App() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('demos');
  const [checkResults, setCheckResults] = useState<CheckResult[] | null>(null);

  const handleVerifySuite = () => {
    setCheckResults(runLiveInvariantChecks());
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onVerifySuite={handleVerifySuite}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'demos' && <DemosView />}
        {activeTab === 'containers' && <ContainersView />}
        {activeTab === 'algorithms' && <AlgorithmsView />}
        {activeTab === 'benchmarks' && <BenchmarksView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div>
            STL++ · Stepanov’s generic stack in TypeScript &amp; C++23 (<code className="text-slate-700">namespace mt</code>)
          </div>
          <div>
            Functors plug into algorithms · Algorithms walk iterators · Iterators sit on layout
          </div>
        </div>
      </footer>

      <InvariantModal
        results={checkResults}
        onClose={() => setCheckResults(null)}
        onRerun={handleVerifySuite}
      />
    </div>
  );
}

export default App;
