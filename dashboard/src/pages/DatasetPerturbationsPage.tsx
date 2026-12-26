import React, { useMemo, useState } from 'react';
import { Columns, Database, Eye, RotateCcw, Search, X } from 'lucide-react';
import { PlotlyChart } from '../components/PlotlyChart';

interface DatasetPerturbationsPageProps {
  summary: any;
  samples: any[];
  theme: 'dark' | 'light';
}

function highlightTarget(sentence: string, target: string, cls: string) {
  if (!sentence || !target) return <span>{sentence}</span>;
  const idx = sentence.indexOf(target);
  if (idx === -1) return <span>{sentence}</span>;
  return (
    <>
      {sentence.slice(0, idx)}
      <span className={cls}>{target}</span>
      {sentence.slice(idx + target.length)}
    </>
  );
}

const TRACK_READABLE: Record<string, string> = {
  REALISTIC_SPELLING_ERROR: 'Spelling Error',
  SYNONYM_SUBSTITUTION: 'Synonym',
  VALID_WORD_CONTEXT: 'Valid-Word Context',
};

export const DatasetPerturbationsPage: React.FC<DatasetPerturbationsPageProps> = ({ summary, samples, theme }) => {
  const [search, setSearch] = useState('');
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [labelFilter, setLabelFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'pair_id' | 'track'>('pair_id');
  const [showAdvancedCols, setShowAdvancedCols] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<any | null>(null);
  const pageSize = 20;

  const contrastLabels = useMemo(() => {
    const s = new Set<string>();
    samples.forEach((r) => r.contrast_label && s.add(r.contrast_label));
    return ['ALL', ...Array.from(s).sort()];
  }, [samples]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = samples.filter((r) => {
      if (trackFilter !== 'ALL' && r.track !== trackFilter) return false;
      if (labelFilter !== 'ALL' && r.contrast_label !== labelFilter) return false;
      if (!q) return true;
      return (
        String(r.pair_id || '').toLowerCase().includes(q) ||
        String(r.original_sentence || '').toLowerCase().includes(q) ||
        String(r.contrast_sentence || '').toLowerCase().includes(q) ||
        String(r.target_original || '').toLowerCase().includes(q) ||
        String(r.target_contrast || '').toLowerCase().includes(q) ||
        String(r.intended_meaning_en || '').toLowerCase().includes(q)
      );
    });
    out.sort((a, b) => String(a[sortBy] || '').localeCompare(String(b[sortBy] || '')));
    return out;
  }, [samples, search, trackFilter, labelFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const trackCounts = summary?.track_counts || {};
  const trackChartData = [
    {
      x: ['Realistic Spelling Error', 'Synonym Substitution', 'Valid-Word Context'],
      y: [
        trackCounts.REALISTIC_SPELLING_ERROR || 1005,
        trackCounts.SYNONYM_SUBSTITUTION || 362,
        trackCounts.VALID_WORD_CONTEXT || 312,
      ],
      type: 'bar',
      marker: { color: ['#06b6d4', '#10b981', '#818cf8'] },
      text: ['1,005 (59.9%)', '362 (21.6%)', '312 (18.6%)'],
      textposition: 'auto',
    },
  ];

  const resetFilters = () => {
    setSearch('');
    setTrackFilter('ALL');
    setLabelFilter('ALL');
    setPage(1);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={24} color="var(--accent-cyan)" />
            Dataset &amp; Perturbations (Primary Benchmark: N = 1,679)
          </h1>
          <p className="page-subtitle">
            Team-authored Devanagari minimal pairs: 1,005 spelling errors • 362 synonym substitutions • 312 valid-word contexts
          </p>
        </div>
        <span className="badge badge-emerald">Unique Sentences: {summary?.unique_original_sentences || 1669}</span>
      </div>

      <div className="grid-2">
        <PlotlyChart
          title="Primary Benchmark Category Distribution (N = 1,679)"
          subtitle="Three mutually exclusive perturbation tracks"
          data={trackChartData}
          layout={{ yaxis: { title: 'Sentence Pairs' }, showlegend: false }}
          height={270}
          theme={theme}
          csvRows={summary?.tracks || []}
          csvFilename="dataset_tracks.csv"
        />

        <div className="card">
          <h3 style={{ marginBottom: '10px', fontSize: '14.5px' }}>Benchmark vs. Supplementary Cohorts (2,000-Row Pool)</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Dataset Cohort</th>
                <th>Pairs</th>
                <th>Role in Study</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Primary Adjudicated Benchmark</strong></td>
                <td><strong>1,679</strong></td>
                <td><span className="badge badge-emerald">Main Paper Results</span></td>
              </tr>
              <tr>
                <td>Template-Sensitivity Set</td>
                <td>1,957</td>
                <td><span className="badge badge-indigo">Supplementary (+278 frames)</span></td>
              </tr>
              <tr>
                <td>Multi-Word Probe</td>
                <td>12</td>
                <td><span className="badge badge-amber">Separate Probe</span></td>
              </tr>
              <tr>
                <td>Removed Rows (16 duplicates, 15 malformed)</td>
                <td>31</td>
                <td><span className="badge badge-rose">Excluded</span></td>
              </tr>
              <tr>
                <td>Historical Pilot (<code>cleaned.xlsx</code>)</td>
                <td>200</td>
                <td><span className="badge badge-amber">Archived Pilot (Not in Main)</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <div style={{ flex: '2 1 250px', position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
          <input
            className="live-input"
            style={{ paddingLeft: '32px' }}
            placeholder="Search Hindi sentence, target word, English meaning, or Pair ID..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div style={{ flex: '1 1 180px' }}>
          <select className="live-select" value={trackFilter} onChange={(e) => { setTrackFilter(e.target.value); setPage(1); }}>
            <option value="ALL">All Categories (1,679)</option>
            <option value="REALISTIC_SPELLING_ERROR">Spelling Error (1,005)</option>
            <option value="SYNONYM_SUBSTITUTION">Synonym (362)</option>
            <option value="VALID_WORD_CONTEXT">Valid-Word Context (312)</option>
          </select>
        </div>
        <div style={{ flex: '1 1 170px' }}>
          <select className="live-select" value={labelFilter} onChange={(e) => { setLabelFilter(e.target.value); setPage(1); }}>
            {contrastLabels.map((lbl) => (
              <option key={lbl} value={lbl}>{lbl === 'ALL' ? 'All Subcategories' : lbl}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: '0 0 130px' }}>
          <select className="live-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
            <option value="pair_id">Sort: Pair ID</option>
            <option value="track">Sort: Category</option>
          </select>
        </div>
        <button type="button" className="btn-secondary" onClick={() => setShowAdvancedCols((v) => !v)}>
          <Columns size={14} /> {showAdvancedCols ? 'Hide' : 'Show'} Advanced Columns
        </button>
        <button type="button" className="btn-secondary" onClick={resetFilters}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {/* Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Showing <strong>{pageRows.length}</strong> of <strong>{filtered.length}</strong> pairs (Page {page} of {totalPages})
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
            <button type="button" className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Pair ID</th>
                <th>Category</th>
                <th>Original vs. Perturbed Sentence</th>
                <th>Target Change</th>
                <th>English Meaning</th>
                {showAdvancedCols && (
                  <>
                    <th>Subcategory</th>
                    <th>Grammatical (O/P)</th>
                    <th>Adjudication</th>
                  </>
                )}
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.pair_id}>
                  <td><code>{row.pair_id}</code></td>
                  <td><span className="badge badge-indigo">{TRACK_READABLE[row.track] || row.track}</span></td>
                  <td>
                    <div className="devanagari-text" style={{ fontSize: '14px' }}>
                      {highlightTarget(row.original_sentence, row.target_original, 'target-highlight-orig')}
                    </div>
                    <div className="devanagari-text" style={{ fontSize: '14px', marginTop: '4px' }}>
                      {highlightTarget(row.contrast_sentence, row.target_contrast, 'target-highlight-cont')}
                    </div>
                  </td>
                  <td>
                    <span className="devanagari-text">{row.target_original}</span> →{' '}
                    <span className="devanagari-text" style={{ color: 'var(--accent-rose)' }}>{row.target_contrast}</span>
                  </td>
                  <td style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>{row.intended_meaning_en}</td>
                  {showAdvancedCols && (
                    <>
                      <td style={{ fontSize: '11.5px' }}>{row.contrast_label}</td>
                      <td style={{ fontSize: '12px' }}>{row.grammatical_original} / {row.grammatical_contrast}</td>
                      <td style={{ fontSize: '12px' }}>{row.annotator_1} / {row.annotator_2} → {row.final_status}</td>
                    </>
                  )}
                  <td>
                    <button type="button" className="icon-btn" onClick={() => setSelected(row)} title="Inspect pair">
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3>Pair Inspection: <code>{selected.pair_id}</code></h3>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}><X size={16} /></button>
            </div>
            <div className="sentence-comparison-box">
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Original Sentence</div>
              <div className="devanagari-sentence">{highlightTarget(selected.original_sentence, selected.target_original, 'target-highlight-orig')}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px', marginBottom: '4px' }}>Perturbed Sentence</div>
              <div className="devanagari-sentence">{highlightTarget(selected.contrast_sentence, selected.target_contrast, 'target-highlight-cont')}</div>
            </div>
            <div style={{ fontSize: '13px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div><strong>Category:</strong> {TRACK_READABLE[selected.track] || selected.track}</div>
              <div><strong>Subcategory:</strong> {selected.contrast_label}</div>
              <div><strong>Grammatical (Orig / Pert):</strong> {selected.grammatical_original} / {selected.grammatical_contrast}</div>
              <div><strong>Provenance:</strong> {selected.source_type} ({selected.final_status})</div>
            </div>
            {selected.notes && (
              <div className="alert-box alert-info" style={{ marginTop: '12px', fontSize: '13px' }}>
                <span className="devanagari-text">{selected.notes}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
