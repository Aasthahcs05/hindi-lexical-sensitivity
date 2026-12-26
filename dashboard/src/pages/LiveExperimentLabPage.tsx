import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Download, FlaskConical, Info, Loader2, Play, RotateCcw } from 'lucide-react';
import { fetchModelsStatus, runLiveExperiment } from '../api/client';

const QUICK_EXAMPLES = [
  {
    label: 'Spelling: पानी → पानि',
    mode: 'pair' as const,
    orig: 'मुझे पीने के लिए ठंडा पानी चाहिए।',
    mod: 'मुझे पीने के लिए ठंडा पानि चाहिए।',
    tOrig: 'पानी',
    tMod: 'पानि',
  },
  {
    label: 'Conjunct: विद्यार्थी → विद्दार्थी',
    mode: 'pair' as const,
    orig: 'वह कक्षा का सबसे मेहनती विद्यार्थी है।',
    mod: 'वह कक्षा का सबसे मेहनती विद्दार्थी है।',
    tOrig: 'विद्यार्थी',
    tMod: 'विद्दार्थी',
  },
  {
    label: 'Single: किताब पढ़ना',
    mode: 'single' as const,
    orig: 'मुझे यह किताब पढ़ना बहुत अच्छा लगा।',
    mod: '',
    tOrig: 'किताब',
    tMod: '',
  },
  {
    label: 'Single: मौसम खराब',
    mode: 'single' as const,
    orig: 'आज मौसम बिल्कुल खराब है।',
    mod: '',
    tOrig: 'खराब',
    tMod: '',
  },
];

function getTokenBg(score: number | null, maxAbs: number, isTarget: boolean, isSpecial: boolean, isSigned: boolean) {
  if (isSpecial) return 'rgba(100, 116, 139, 0.14)';
  if (isTarget) return 'rgba(16, 185, 129, 0.28)';
  if (score === null || maxAbs <= 0) return 'rgba(148, 163, 184, 0.08)';
  const norm = Math.min(1, Math.abs(score) / maxAbs);
  const alpha = (0.14 + 0.56 * norm).toFixed(2);
  if (isSigned && score < 0) return `rgba(244, 63, 94, ${alpha})`;
  return `rgba(6, 182, 212, ${alpha})`;
}

export const LiveExperimentLabPage: React.FC = () => {
  const [inputMode, setInputMode] = useState<'single' | 'pair'>('pair');
  const [originalSentence, setOriginalSentence] = useState('मुझे पीने के लिए ठंडा पानी चाहिए।');
  const [modifiedSentence, setModifiedSentence] = useState('मुझे पीने के लिए ठंडा पानि चाहिए।');
  const [targetOrig, setTargetOrig] = useState('पानी');
  const [targetMod, setTargetMod] = useState('पानि');
  const [modelChoice, setModelChoice] = useState<'both' | 'muril' | 'xlm-r'>('both');
  const [methodChoice, setMethodChoice] = useState<'both' | 'attention' | 'integrated_gradients'>('both');
  const [igSteps, setIgSteps] = useState(20);
  const [maskingFraction, setMaskingFraction] = useState(0.2);
  const [runFaithfulness, setRunFaithfulness] = useState(true);

  const [showInfo, setShowInfo] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [modelsStatus, setModelsStatus] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  useEffect(() => {
    fetchModelsStatus()
      .then((res) => setModelsStatus(res.models || []))
      .catch(() => setModelsStatus([]));
  }, []);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalSentence.trim()) {
      setError('Please enter an original Hindi sentence.');
      return;
    }
    if (inputMode === 'pair' && !modifiedSentence.trim()) {
      setError('Please enter a modified Hindi sentence or switch to Single Sentence mode.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await runLiveExperiment({
        original_sentence: originalSentence,
        modified_sentence: inputMode === 'pair' ? modifiedSentence : null,
        target_original: targetOrig.trim() ? targetOrig : null,
        target_modified: inputMode === 'pair' && targetMod.trim() ? targetMod : null,
        model: modelChoice,
        explanation_method: methodChoice,
        ig_steps: igSteps,
        masking_fraction: maskingFraction,
        run_faithfulness: runFaithfulness,
      });
      setResult(res);
      fetchModelsStatus()
        .then((s) => setModelsStatus(s.models || []))
        .catch(() => {});
    } catch (err: any) {
      setError(err?.message || 'Live inference failed. Ensure the FastAPI backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setOriginalSentence('');
    setModifiedSentence('');
    setTargetOrig('');
    setTargetMod('');
    setResult(null);
    setError(null);
  };

  const handleExportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dsafe_live_experiment.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Clean Header with Info Icon */}
      <div className="page-header" style={{ alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FlaskConical size={23} color="var(--accent-cyan)" />
            Live Hindi Experiment Lab
            <button
              type="button"
              className="icon-btn"
              aria-label="Live inference information"
              title="About live zero-shot inference"
              onClick={() => setShowInfo((v) => !v)}
            >
              <Info size={14} />
            </button>
          </h1>
          <p className="page-subtitle">
            Explore how small Hindi spelling changes affect tokenization, model predictions and explanations.
          </p>
        </div>

        {/* Compact Model Status Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {(modelsStatus.length > 0
            ? modelsStatus
            : [
                { key: 'muril', display_name: 'MuRIL', loaded: false, cached_locally: true },
                { key: 'xlm-r', display_name: 'XLM-RoBERTa', loaded: false, cached_locally: true },
              ]
          ).map((m) => (
            <span key={m.key} className={`badge ${m.loaded || m.cached_locally ? 'badge-emerald' : 'badge-amber'}`}>
              {m.display_name} — {m.loaded || m.cached_locally ? 'Ready' : 'Check Cache'}
            </span>
          ))}
          {result && (
            <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12.5px' }} onClick={handleExportJson}>
              <Download size={14} /> Export JSON
            </button>
          )}
        </div>
      </div>

      {/* Expandable Info Box (replaces oversized banner) */}
      {showInfo && (
        <div className="card" style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-secondary)', borderColor: 'var(--border-focus)' }}>
          This experiment uses frozen pretrained MuRIL and XLM-RoBERTa masked language models. It does not train or fine-tune models on your input. Live experiment outputs are separate from the official research benchmark.
        </div>
      )}

      {/* Mode Switch + Quick-Start Examples */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={inputMode === 'single' ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '7px 14px', fontSize: '13px' }}
            onClick={() => setInputMode('single')}
          >
            Single Sentence
          </button>
          <button
            type="button"
            className={inputMode === 'pair' ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '7px 14px', fontSize: '13px' }}
            onClick={() => setInputMode('pair')}
          >
            Original vs Modified
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Quick-start:</span>
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              className="btn-secondary"
              style={{ fontSize: '12px', padding: '5px 10px' }}
              onClick={() => {
                setInputMode(ex.mode);
                setOriginalSentence(ex.orig);
                setModifiedSentence(ex.mod);
                setTargetOrig(ex.tOrig);
                setTargetMod(ex.tMod);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form className="card" onSubmit={handleRun} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className={inputMode === 'pair' ? 'grid-2' : ''}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600 }}>
                {inputMode === 'pair' ? 'Original Hindi Sentence' : 'Hindi Sentence'}
              </label>
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{originalSentence.length} chars</span>
            </div>
            <textarea
              className="live-input devanagari-text"
              rows={2}
              value={originalSentence}
              onChange={(e) => setOriginalSentence(e.target.value)}
              placeholder="कोई भी नया हिंदी वाक्य लिखें (उदा. मुझे यह किताब पढ़ना बहुत अच्छा लगा।)..."
            />
          </div>

          {inputMode === 'pair' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 600 }}>Modified / Perturbed Hindi Sentence</label>
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{modifiedSentence.length} chars</span>
              </div>
              <textarea
                className="live-input devanagari-text"
                rows={2}
                value={modifiedSentence}
                onChange={(e) => setModifiedSentence(e.target.value)}
                placeholder="वर्तनी-परिवर्तित या संशोधित वाक्य लिखें..."
              />
            </div>
          )}
        </div>

        <div className="grid-4">
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
              Target Word (Optional)
            </label>
            <input
              className="live-input devanagari-text"
              value={targetOrig}
              onChange={(e) => setTargetOrig(e.target.value)}
              placeholder="Auto-detected if blank"
            />
          </div>
          {inputMode === 'pair' && (
            <div>
              <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Modified Target Word (Optional)
              </label>
              <input
                className="live-input devanagari-text"
                value={targetMod}
                onChange={(e) => setTargetMod(e.target.value)}
                placeholder="Auto-detected if blank"
              />
            </div>
          )}
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Model</label>
            <select className="live-select" value={modelChoice} onChange={(e) => setModelChoice(e.target.value as any)}>
              <option value="both">Both (MuRIL vs XLM-R)</option>
              <option value="muril">MuRIL Only</option>
              <option value="xlm-r">XLM-RoBERTa Only</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Explanation Method</label>
            <select className="live-select" value={methodChoice} onChange={(e) => setMethodChoice(e.target.value as any)}>
              <option value="both">Both (Attention &amp; IG)</option>
              <option value="attention">Layer-11 Attention</option>
              <option value="integrated_gradients">Integrated Gradients</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>IG Steps: <strong>{igSteps}</strong></label>
            <input type="range" min={5} max={50} step={5} value={igSteps} onChange={(e) => setIgSteps(Number(e.target.value))} style={{ display: 'block', width: '140px' }} />
          </div>
          <div>
            <label style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block' }}>Erasure Fraction</label>
            <select className="live-select" style={{ width: '100px' }} value={maskingFraction} onChange={(e) => setMaskingFraction(Number(e.target.value))}>
              <option value={0.1}>10%</option>
              <option value={0.2}>20%</option>
              <option value={0.3}>30%</option>
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
            <input type="checkbox" checked={runFaithfulness} onChange={(e) => setRunFaithfulness(e.target.checked)} />
            Run Faithfulness Erasure
          </label>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
            <button type="button" className="btn-secondary" onClick={handleClear} disabled={loading}>
              <RotateCcw size={14} /> Clear Input
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
              {loading ? 'Running Inference...' : 'Run Experiment'}
            </button>
          </div>
        </div>

        <div>
          <button
            type="button"
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            onClick={() => setShowTechDetails((v) => !v)}
          >
            Technical Environment Details {showTechDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          {showTechDetails && modelsStatus.length > 0 && (
            <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              {modelsStatus.map((m) => (
                <div key={m.key}>
                  <code>{m.model_id}</code> — Device: <code>{m.device}</code> | Loaded: {String(m.loaded)} | Local Cache: {String(m.cached_locally)}
                </div>
              ))}
            </div>
          )}
        </div>
      </form>

      {error && (
        <div className="alert-box alert-warning">
          <AlertCircle size={18} />
          <div><strong>Experiment Error:</strong> {error}</div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {result.cross_model_agreement && (
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
              <span style={{ fontSize: '13.5px' }}>
                <strong>Cross-Model Predictability Preference:</strong> MuRIL prefers <code>{result.cross_model_agreement.muril_preferred}</code> | XLM-R prefers <code>{result.cross_model_agreement.xlmr_preferred}</code>
              </span>
              <span className={`badge ${result.cross_model_agreement.agree ? 'badge-emerald' : 'badge-amber'}`}>
                {result.cross_model_agreement.agree ? 'Models Agree' : 'Models Disagree'}
              </span>
            </div>
          )}

          {result.results.map((mr: any) => {
            const renderHeatmap = (sentRes: any, title: string) => {
              const items: any[] = sentRes.token_attributions || [];
              const useIg = methodChoice === 'integrated_gradients';
              const maxScore = Math.max(1e-6, ...items.map((it) => Math.abs((useIg ? it.ig_signed : it.attention_score) ?? 0)));
              return (
                <div style={{ marginTop: '10px' }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 600, marginBottom: '6px' }}>
                    {title} — Target: <span className="devanagari-text" style={{ color: 'var(--accent-emerald)' }}>{sentRes.target_word}</span> ({sentRes.target_subword_count} subword{sentRes.target_subword_count === 1 ? '' : 's'})
                  </div>
                  <div className="attribution-strip">
                    {items.map((it) => {
                      const val = useIg ? it.ig_signed : it.attention_score;
                      return (
                        <div
                          key={it.position}
                          className="attribution-chip"
                          style={{ background: getTokenBg(val, maxScore, it.is_target, it.is_special, useIg) }}
                          title={`Token: ${it.token}\nAttn: ${it.attention_score ?? 'N/A'}\nIG: ${it.ig_signed ?? 'N/A'}\nPLL logP: ${it.pll_log_prob ?? 'N/A'}`}
                        >
                          <span className="devanagari-text" style={{ fontSize: '14px', fontWeight: it.is_target ? 700 : 500 }}>{it.token}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                            {it.is_target ? 'TARGET' : it.is_special ? 'SPEC' : val !== null ? val.toFixed(3) : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {sentRes.top_predictions_for_target?.length > 0 && (
                    <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      <strong>Top Masked Target Predictions:</strong>{' '}
                      {sentRes.top_predictions_for_target.map((p: any, idx: number) => (
                        <span key={idx} className="badge badge-indigo" style={{ marginRight: '6px' }}>
                          <span className="devanagari-text">{p.token}</span> ({(p.probability * 100).toFixed(1)}%)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            };

            return (
              <div key={mr.model_key} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: 700 }}>{mr.display_name} <code style={{ fontSize: '12px', fontWeight: 400 }}>{mr.model_id}</code></h3>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Zero-shot inference time: {mr.inference_time_ms} ms</span>
                  </div>
                  {mr.preferred_sentence && (
                    <span className="badge badge-cyan">Higher MeanLogP: {mr.preferred_sentence} (ΔS = {mr.delta_mean_log_prob})</span>
                  )}
                </div>

                <div className="grid-4" style={{ marginBottom: '12px' }}>
                  <div className="sentence-comparison-box" style={{ marginBottom: 0, padding: '10px' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Original MeanLogP (Predictability)</div>
                    <div style={{ fontWeight: 700 }}>{mr.original.mean_log_prob} ({(mr.original.mean_prob_confidence * 100).toFixed(2)}%)</div>
                  </div>
                  {mr.modified && (
                    <>
                      <div className="sentence-comparison-box" style={{ marginBottom: 0, padding: '10px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Modified MeanLogP (Predictability)</div>
                        <div style={{ fontWeight: 700 }}>{mr.modified.mean_log_prob} ({(mr.modified.mean_prob_confidence * 100).toFixed(2)}%)</div>
                      </div>
                      <div className="sentence-comparison-box" style={{ marginBottom: 0, padding: '10px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Target Subword Change (ΔT)</div>
                        <div style={{ fontWeight: 700 }}>{mr.delta_target_subwords >= 0 ? `+${mr.delta_target_subwords}` : mr.delta_target_subwords} subwords</div>
                      </div>
                      <div className="sentence-comparison-box" style={{ marginBottom: 0, padding: '10px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ΔMeanLogP (Modified − Original)</div>
                        <div style={{ fontWeight: 700 }}>{mr.delta_mean_log_prob}</div>
                      </div>
                    </>
                  )}
                </div>

                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Legend: <span style={{ color: 'var(--accent-emerald)' }}>Green = Target</span> | <span style={{ color: 'var(--accent-cyan)' }}>Cyan = Attention / Positive IG</span> | <span style={{ color: 'var(--accent-rose)' }}>Rose = Negative IG</span>
                </div>
                {renderHeatmap(mr.original, inputMode === 'pair' ? 'Original Sentence' : 'Evaluated Sentence')}
                {mr.modified && renderHeatmap(mr.modified, 'Modified Sentence')}

                {(mr.stability?.length > 0 || mr.faithfulness?.length > 0) && (
                  <div className="grid-2" style={{ marginTop: '14px' }}>
                    {mr.stability?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: '13px', marginBottom: '6px' }}>Visible-Target Stability</h4>
                        <table className="data-table">
                          <thead><tr><th>Method</th><th>Aligned</th><th>Spearman ρ</th><th>Cosine</th><th>Jaccard</th></tr></thead>
                          <tbody>
                            {mr.stability.map((s: any, idx: number) => (
                              <tr key={idx}>
                                <td>{s.method}</td><td>{s.aligned_context_tokens}</td><td>{s.spearman_rho ?? 'N/A'}</td><td>{s.cosine_similarity ?? 'N/A'}</td><td>{s.top_k_jaccard ?? 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {mr.faithfulness?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: '13px', marginBottom: '6px' }}>Context Erasure Faithfulness (f = {Math.round(maskingFraction * 100)}%)</h4>
                        <table className="data-table">
                          <thead><tr><th>Method</th><th>Orig Gap (Top−Bot)</th><th>Orig Random Drop</th><th>Mod Gap</th></tr></thead>
                          <tbody>
                            {mr.faithfulness.map((f: any, idx: number) => (
                              <tr key={idx}>
                                <td>{f.method}</td><td><strong>{f.original_gap ?? 'N/A'}</strong></td><td>{f.original_random_k_drop ?? 'N/A'}</td><td><strong>{f.modified_gap ?? '—'}</strong></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
