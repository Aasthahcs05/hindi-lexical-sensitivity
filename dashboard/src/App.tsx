import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Code2,
  Database,
  FlaskConical,
  GitCompare,
  Layers,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import {
  fetchAllPrimarySamples,
  fetchDatasetSummary,
  fetchOverview,
  fetchStabilityAndFaithfulness,
  fetchTokenizationAndScoring,
} from './api/client';
import { ProjectOverviewPage } from './pages/ProjectOverviewPage';
import { DatasetPerturbationsPage } from './pages/DatasetPerturbationsPage';
import { TokenizationAnalysisPage } from './pages/TokenizationAnalysisPage';
import { ExplainabilityResultsPage } from './pages/ExplainabilityResultsPage';
import { LiveExperimentLabPage } from './pages/LiveExperimentLabPage';

type PageId = 'overview' | 'dataset' | 'tokenization' | 'explainability' | 'live';

export const App: React.FC = () => {
  const [activePage, setActivePage] = useState<PageId>(() => {
    const p = new URLSearchParams(window.location.search).get('page') as PageId | null;
    return p && ['overview', 'dataset', 'tokenization', 'explainability', 'live'].includes(p) ? p : 'overview';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('dsafe-theme') as 'dark' | 'light') || 'dark';
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'api' | 'static'>('static');
  const [overview, setOverview] = useState<any>(null);
  const [datasetSummary, setDatasetSummary] = useState<any>(null);
  const [samples, setSamples] = useState<any[]>([]);
  const [tokData, setTokData] = useState<any>(null);
  const [stabData, setStabData] = useState<any>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('dsafe-theme', theme);
  }, [theme]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('page', activePage);
    window.history.replaceState({}, '', url.toString());
  }, [activePage]);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, ds, smp, tok, stab] = await Promise.all([
        fetchOverview(),
        fetchDatasetSummary(),
        fetchAllPrimarySamples(),
        fetchTokenizationAndScoring(),
        fetchStabilityAndFaithfulness(),
      ]);
      setOverview(ov.data);
      setDataSource(ov.source);
      setDatasetSummary(ds.data);
      setSamples(smp);
      setTokData(tok.data);
      setStabData(stab.data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load canonical research data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Exactly five main navigation pages
  const navItems: { id: PageId; label: string; icon: React.FC<any> }[] = [
    { id: 'overview', label: 'Project Overview', icon: Layers },
    { id: 'dataset', label: 'Dataset & Perturbations', icon: Database },
    { id: 'tokenization', label: 'Tokenization & Models', icon: Activity },
    { id: 'explainability', label: 'Explainability & Results', icon: GitCompare },
    { id: 'live', label: 'Live Experiment Lab', icon: FlaskConical },
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '14px' }}>
        <Loader2 className="animate-spin" size={34} color="var(--accent-indigo)" />
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
          Loading D-SAFE canonical research benchmark (N = 1,679)...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px' }}>
        <div className="alert-box alert-warning" style={{ maxWidth: '560px' }}>
          <AlertCircle size={22} />
          <div>
            <strong>Dashboard Loading Error:</strong>
            <p style={{ marginTop: '6px', marginBottom: '10px' }}>{error}</p>
            <button type="button" className="btn-secondary" onClick={loadAll}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="brand-header">
          <div className="brand-title">
            <Code2 size={20} color="var(--accent-cyan)" />
            D-SAFE Hindi XAI
          </div>
          <div className="brand-subtitle">
            Stability vs Faithfulness (N = 1,679)
          </div>
        </div>

        <nav className="nav-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => setActivePage(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', padding: '16px', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '12.5px' }}
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
            Data source: {dataSource === 'api' ? 'FastAPI Backend' : 'Canonical Static Bundle'}
          </div>
        </div>
      </aside>

      <main className="main-content">
        {activePage === 'overview' && <ProjectOverviewPage overview={overview} theme={theme} onNavigate={setActivePage} />}
        {activePage === 'dataset' && <DatasetPerturbationsPage summary={datasetSummary} samples={samples} theme={theme} />}
        {activePage === 'tokenization' && <TokenizationAnalysisPage data={tokData} theme={theme} />}
        {activePage === 'explainability' && <ExplainabilityResultsPage data={stabData} theme={theme} />}
        {activePage === 'live' && <LiveExperimentLabPage />}
      </main>
    </div>
  );
};

export default App;
