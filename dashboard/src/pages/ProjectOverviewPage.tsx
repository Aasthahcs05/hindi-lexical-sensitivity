import React from 'react';
import { ArrowRight, BookOpen, Cpu, Database, FlaskConical, GitCompare, Layers } from 'lucide-react';

interface ProjectOverviewPageProps {
  overview: any;
  theme: 'dark' | 'light';
  onNavigate: (page: 'overview' | 'dataset' | 'tokenization' | 'explainability' | 'live') => void;
}

export const ProjectOverviewPage: React.FC<ProjectOverviewPageProps> = ({ overview, onNavigate }) => {
  const cohorts = overview?.cohorts || {};
  const models = overview?.models || [];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={24} color="var(--accent-cyan)" />
            Beyond Tokenization: Devanagari Hindi XAI (D-SAFE)
          </h1>
          <p className="page-subtitle">
            Spelling Perturbations, Subword Fragmentation, Pseudo-Log-Likelihood, Explanation Stability &amp; Faithfulness
          </p>
        </div>
        <span className="badge badge-cyan">Primary Benchmark: N = {cohorts.primary_adjudicated?.toLocaleString() || '1,679'} Pairs</span>
      </div>

      {/* Concise 4-Card Summary */}
      <div className="grid-4">
        <div className="card metric-card">
          <div className="metric-label">Primary Benchmark</div>
          <div className="metric-value" style={{ color: 'var(--accent-indigo)' }}>1,679</div>
          <div className="metric-sub">1,005 Spelling • 362 Synonym • 312 Context</div>
        </div>
        <div className="card metric-card">
          <div className="metric-label">Models Evaluated</div>
          <div className="metric-value" style={{ color: 'var(--accent-cyan)' }}>2 MLMs</div>
          <div className="metric-sub">Frozen MuRIL &amp; XLM-RoBERTa</div>
        </div>
        <div className="card metric-card">
          <div className="metric-label">Coverage Collapse</div>
          <div className="metric-value" style={{ color: 'var(--accent-rose)' }}>−71.6 pp</div>
          <div className="metric-sub">MuRIL (91.7%→20.1%) | XLM-R (−55.9 pp)</div>
        </div>
        <div className="card metric-card">
          <div className="metric-label">Key Takeaway (RQ5)</div>
          <div className="metric-value" style={{ color: 'var(--accent-emerald)' }}>|ρ| &lt; 0.08</div>
          <div className="metric-sub">Stability ≠ Faithfulness proxy</div>
        </div>
      </div>

      {/* Abstract / Motivation + Two-Model Comparison */}
      <div className="grid-2">
        <div className="card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '15px' }}>
            <BookOpen size={17} color="var(--accent-cyan)" />
            Research Motivation &amp; Five Questions
          </h3>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            In Devanagari, vowel signs (<em>matras</em>) and conjunct consonants (<em>halants</em>) form syllabic units. Small spelling variations (e.g., <span className="devanagari-text">पानी → पानि</span>) split target words into subwords and alter model predictability. D-SAFE evaluates whether stable explanations under such perturbations actually reflect faithful feature importance.
          </p>
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            <div><strong>RQ1:</strong> How do perturbations change target-word subword fertility?</div>
            <div><strong>RQ2:</strong> How far do they lower length-normalized PLL (ΔMeanLogP)?</div>
            <div><strong>RQ3:</strong> Do MuRIL and XLM-R agree on which sentence they prefer?</div>
            <div><strong>RQ4:</strong> How stable and faithful are Attention &amp; IG explanations?</div>
            <div><strong>RQ5:</strong> Is explanation stability related to explanation faithfulness?</div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '15px' }}>
            <Cpu size={17} color="var(--accent-indigo)" />
            Two-Model Setup &amp; Main Finding
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {models.map((m: any) => (
              <div key={m.key} className="sentence-comparison-box" style={{ marginBottom: 0, padding: '10px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{m.display_name}</strong>
                  <code style={{ fontSize: '11.5px', color: 'var(--text-code)' }}>{m.model_id}</code>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                  {m.architecture} • {m.tokenizer} • {m.focus}
                </div>
              </div>
            ))}
          </div>
          <div className="alert-box alert-info" style={{ marginTop: '12px', padding: '10px 12px', fontSize: '12.5px' }}>
            <span>
              <strong>Core Conclusion:</strong> MuRIL Attention is the most stable (ρ = 0.8027) yet shows negative faithfulness gaps (−1.31) partly due to attending to the Devanagari danda (<code>।</code>) in 82.69% of top-k sets, whereas XLM-R Attention is less stable (ρ = 0.6258) but shows positive gaps (+3.02) under unnormalized logit-drop scoring. <strong>Stability should not be used as a proxy for faithfulness.</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Paper Fig. 1: Interactive SVG Research Pipeline Diagram */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600 }}>Paper Fig. 1: Overall Architecture of the D-SAFE Framework</h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Audited Pipeline (2,000 raw → 1,679 primary)</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <svg viewBox="0 0 960 155" style={{ width: '100%', minWidth: '720px', height: 'auto', display: 'block' }}>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-cyan)" />
              </marker>
            </defs>
            {[
              { x: 10, w: 145, title: '1. Dataset Audit', sub: '2,000 raw → 1,679', detail: '3 tracks (NFC)', color: '#4f46e5' },
              { x: 175, w: 145, title: '2. Tokenization', sub: 'MuRIL & XLM-R', detail: 'Subword spans', color: '#0891b2' },
              { x: 340, w: 145, title: '3. PLL Scoring', sub: 'MeanLogP (ΔS)', detail: 'Within-model', color: '#0284c7' },
              { x: 505, w: 145, title: '4. Attributions', sub: 'Attn & IG (M=20)', detail: 'Visible-target', color: '#059669' },
              { x: 670, w: 135, title: '5. Stability', sub: 'Spearman & Cos', detail: 'N = 1,005 pairs', color: '#d97706' },
              { x: 825, w: 125, title: '6. Faithfulness', sub: '10/20/30% Mask', detail: 'Top/Bot/Rand-k', color: '#e11d48' },
            ].map((b, i) => (
              <g key={b.title}>
                <rect x={b.x} y={24} width={b.w} height={98} rx={10} fill="var(--bg-inset)" stroke={b.color} strokeWidth={1.8} />
                <text x={b.x + b.w / 2} y={50} textAnchor="middle" fill="var(--text-main)" fontSize="12.5" fontWeight="700">{b.title}</text>
                <text x={b.x + b.w / 2} y={74} textAnchor="middle" fill={b.color} fontSize="11.5" fontWeight="600">{b.sub}</text>
                <text x={b.x + b.w / 2} y={96} textAnchor="middle" fill="var(--text-secondary)" fontSize="11">{b.detail}</text>
                {i < 5 && (
                  <line x1={b.x + b.w + 2} y1={73} x2={b.x + b.w + 18} y2={73} stroke="var(--accent-cyan)" strokeWidth={1.8} markerEnd="url(#arrow)" />
                )}
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="grid-4">
        <button type="button" className="btn-secondary" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('dataset')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Database size={16} /> Dataset &amp; Pairs</span>
          <ArrowRight size={15} />
        </button>
        <button type="button" className="btn-secondary" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('tokenization')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Cpu size={16} /> Tokenization &amp; PLL</span>
          <ArrowRight size={15} />
        </button>
        <button type="button" className="btn-secondary" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('explainability')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><GitCompare size={16} /> Stability &amp; Faithfulness</span>
          <ArrowRight size={15} />
        </button>
        <button type="button" className="btn-primary" style={{ justifyContent: 'space-between' }} onClick={() => onNavigate('live')}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FlaskConical size={16} /> Live Hindi Lab</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
};
