import React, { useMemo, useState } from 'react';
import { Activity, Layers } from 'lucide-react';
import { PlotlyChart } from '../components/PlotlyChart';

interface TokenizationAnalysisPageProps {
  data: any;
  theme: 'dark' | 'light';
}

const TRACK_LABELS: Record<string, string> = {
  REALISTIC_SPELLING_ERROR: 'Spelling Error (N=1,005)',
  SYNONYM_SUBSTITUTION: 'Synonym (N=362)',
  VALID_WORD_CONTEXT: 'Valid-Word Context (N=312)',
};

export const TokenizationAnalysisPage: React.FC<TokenizationAnalysisPageProps> = ({ data, theme }) => {
  const [subTab, setSubTab] = useState<'frag' | 'pll' | 'agree' | 'supp'>(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    return t && ['frag', 'pll', 'agree', 'supp'].includes(t) ? (t as any) : 'frag';
  });
  const [selectedModel, setSelectedModel] = useState<'BOTH' | 'google/muril-base-cased' | 'FacebookAI/xlm-roberta-base'>('BOTH');
  const [selectedTrack, setSelectedTrack] = useState<string>('ALL');

  const tokSummary: any[] = data?.tokenization_summary || [];
  const scoringSummary: any[] = data?.scoring_summary || [];
  const modelComp: any[] = data?.model_comparison || [];
  const pairPoints: any[] = data?.pair_points || [];
  const spellingExamples: any[] = data?.spelling_examples || [];

  const getMeanLogp = (p: any): number | null => {
    const v = p.delta_mean_logp ?? p.delta_mean_log_prob;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const getDeltaTokens = (p: any): number | null => {
    const v = p.delta_tokens_excl_special ?? p.delta_token_count_excl;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const getDeltaTarget = (p: any): number | null => {
    const v = p.delta_target_token_count;
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };

  const filteredTok = useMemo(
    () =>
      tokSummary.filter(
        (r) =>
          (selectedModel === 'BOTH' || r.model_name === selectedModel) &&
          (selectedTrack === 'ALL' || r.track === selectedTrack)
      ),
    [tokSummary, selectedModel, selectedTrack]
  );

  const filteredScoring = useMemo(
    () =>
      scoringSummary.filter(
        (r) =>
          (selectedModel === 'BOTH' || r.model_name === selectedModel) &&
          (selectedTrack === 'ALL' || r.track === selectedTrack)
      ),
    [scoringSummary, selectedModel, selectedTrack]
  );

  // Supplementary Fig 1: Delta MeanLogP Box by Track
  const fig1Data = useMemo(() => {
    const models = selectedModel === 'BOTH' ? ['google/muril-base-cased', 'FacebookAI/xlm-roberta-base'] : [selectedModel];
    return models.map((m) => {
      const pts = pairPoints.filter((p) => p.model_name === m && (selectedTrack === 'ALL' || p.track === selectedTrack) && getMeanLogp(p) !== null);
      return {
        type: 'box',
        name: m.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa',
        x: pts.map((p) => TRACK_LABELS[p.track] || p.track),
        y: pts.map((p) => getMeanLogp(p)),
        boxmean: true,
        marker: { color: m.includes('muril') ? '#06b6d4' : '#818cf8' },
      };
    });
  }, [pairPoints, selectedModel, selectedTrack]);

  // Supplementary Fig 2: Sentence Token Inflation vs Delta MeanLogP
  const fig2Data = useMemo(() => {
    const models = selectedModel === 'BOTH' ? ['google/muril-base-cased', 'FacebookAI/xlm-roberta-base'] : [selectedModel];
    return models.map((m) => {
      const pts = pairPoints.filter(
        (p) => p.model_name === m && (selectedTrack === 'ALL' || p.track === selectedTrack) && getDeltaTokens(p) !== null && getMeanLogp(p) !== null
      );
      return {
        type: 'scatter',
        mode: 'markers',
        name: m.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa',
        x: pts.map((p) => getDeltaTokens(p)),
        y: pts.map((p) => getMeanLogp(p)),
        text: pts.map((p) => `${p.pair_id} (${p.track})`),
        marker: { size: 5, opacity: 0.55, color: m.includes('muril') ? '#06b6d4' : '#818cf8' },
      };
    });
  }, [pairPoints, selectedModel, selectedTrack]);

  // Supplementary Fig 3: Target Subword Fragmentation vs Delta MeanLogP
  const fig3Data = useMemo(() => {
    const models = selectedModel === 'BOTH' ? ['google/muril-base-cased', 'FacebookAI/xlm-roberta-base'] : [selectedModel];
    return models.map((m) => {
      const pts = pairPoints.filter(
        (p) => p.model_name === m && (selectedTrack === 'ALL' || p.track === selectedTrack) && getDeltaTarget(p) !== null && getMeanLogp(p) !== null
      );
      return {
        type: 'scatter',
        mode: 'markers',
        name: m.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa',
        x: pts.map((p) => getDeltaTarget(p)),
        y: pts.map((p) => getMeanLogp(p)),
        text: pts.map((p) => `${p.pair_id} (${p.track})`),
        marker: { size: 5, opacity: 0.55, color: m.includes('muril') ? '#06b6d4' : '#818cf8' },
      };
    });
  }, [pairPoints, selectedModel, selectedTrack]);

  // Fig 4: Cross-Model Scatter (MuRIL vs XLM-R Delta MeanLogP)
  const fig4Data = useMemo(() => {
    const murilMap = new Map<string, any>();
    const xlmrMap = new Map<string, any>();
    pairPoints.forEach((p) => {
      if (selectedTrack !== 'ALL' && p.track !== selectedTrack) return;
      if (p.model_name.includes('muril')) murilMap.set(p.pair_id, p);
      else xlmrMap.set(p.pair_id, p);
    });
    const tracks = ['REALISTIC_SPELLING_ERROR', 'SYNONYM_SUBSTITUTION', 'VALID_WORD_CONTEXT'];
    const colors: Record<string, string> = {
      REALISTIC_SPELLING_ERROR: '#06b6d4',
      SYNONYM_SUBSTITUTION: '#10b981',
      VALID_WORD_CONTEXT: '#818cf8',
    };
    return tracks
      .filter((t) => selectedTrack === 'ALL' || t === selectedTrack)
      .map((t) => {
        const xs: number[] = [];
        const ys: number[] = [];
        const txt: string[] = [];
        murilMap.forEach((mp, pid) => {
          const xp = xlmrMap.get(pid);
          const mv = getMeanLogp(mp);
          const xv = xp ? getMeanLogp(xp) : null;
          if (mp.track === t && mv !== null && xv !== null) {
            xs.push(mv);
            ys.push(xv);
            txt.push(pid);
          }
        });
        return {
          type: 'scatter',
          mode: 'markers',
          name: TRACK_LABELS[t] || t,
          x: xs,
          y: ys,
          text: txt,
          marker: { size: 5, opacity: 0.6, color: colors[t] },
        };
      });
  }, [pairPoints, selectedTrack]);

  // Supplementary Fig 5: Directional Agreement Rates
  const fig5Data = useMemo(
    () => [
      {
        type: 'bar',
        x: modelComp.map((r) => r.track_scope),
        y: modelComp.map((r) => Number((r.direction_agreement_rate * 100).toFixed(2))),
        marker: { color: ['#4f46e5', '#818cf8', '#10b981', '#06b6d4'] },
        text: modelComp.map((r) => `${(r.direction_agreement_rate * 100).toFixed(2)}% (rs=${r.spearman_r_delta_meanlp})`),
        textposition: 'auto',
      },
    ],
    [modelComp]
  );

  const examplePairs = useMemo(() => {
    const byId: Record<string, { pair_id: string; muril?: any; xlmr?: any }> = {};
    spellingExamples.forEach((r) => {
      if (!byId[r.pair_id]) byId[r.pair_id] = { pair_id: r.pair_id };
      if (r.model_name.includes('muril')) byId[r.pair_id].muril = r;
      else byId[r.pair_id].xlmr = r;
    });
    return Object.values(byId).slice(0, 6);
  }, [spellingExamples]);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Activity size={24} color="var(--accent-indigo)" />
            Tokenization &amp; Model Analysis (RQ1–RQ3)
          </h1>
          <p className="page-subtitle">
            Subword fragmentation, length-normalized PLL (ΔMeanLogP), cross-model agreement, and supplementary repository analyses
          </p>
        </div>
      </div>

      {/* Section Tabs + Filters */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {[
            { id: 'frag', label: 'A. Subword Fragmentation (RQ1)' },
            { id: 'pll', label: 'B. Model Predictability (RQ2)' },
            { id: 'agree', label: 'C. Cross-Model Agreement (RQ3)' },
            { id: 'supp', label: 'D. Supplementary Repository Analysis' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={subTab === t.id ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '8px 12px', fontSize: '13px' }}
              onClick={() => setSubTab(t.id as any)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <select className="live-select" style={{ width: '175px' }} value={selectedModel} onChange={(e) => setSelectedModel(e.target.value as any)}>
            <option value="BOTH">Both Models</option>
            <option value="google/muril-base-cased">MuRIL</option>
            <option value="FacebookAI/xlm-roberta-base">XLM-RoBERTa</option>
          </select>
          <select className="live-select" style={{ width: '195px' }} value={selectedTrack} onChange={(e) => setSelectedTrack(e.target.value)}>
            <option value="ALL">All Tracks (N=1,679)</option>
            <option value="REALISTIC_SPELLING_ERROR">Spelling Error (1,005)</option>
            <option value="SYNONYM_SUBSTITUTION">Synonym (362)</option>
            <option value="VALID_WORD_CONTEXT">Valid-Word Context (312)</option>
          </select>
        </div>
      </div>

      {/* SECTION A: SUBWORD FRAGMENTATION */}
      {subTab === 'frag' && (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Paper Table II: Single-Subword Coverage &amp; Fertility (95% Wilson CIs)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Track</th>
                    <th>Original 1-Subword</th>
                    <th>Perturbed 1-Subword</th>
                    <th>Change</th>
                    <th>Mean Subwords (Orig → Pert)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTok.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.model_name.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa'}</strong></td>
                      <td style={{ fontSize: '12px' }}>{r.track}</td>
                      <td>{r.pct_single_subword_orig_target}% <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.orig_single_ci_95?.[0]}, {r.orig_single_ci_95?.[1]}]</span></td>
                      <td>{r.pct_single_subword_cont_target}% <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.cont_single_ci_95?.[0]}, {r.cont_single_ci_95?.[1]}]</span></td>
                      <td><strong style={{ color: 'var(--accent-rose)' }}>{r.pp_change} pp</strong></td>
                      <td>{r.mean_orig_target_subwords} → {r.mean_cont_target_subwords}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '15px' }}>
              <Layers size={16} color="var(--accent-cyan)" />
              Paper Fig. 2 &amp; Real Devanagari Subword Fragmentation Examples (from tokenization_results.csv)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pair ID</th>
                    <th>Target (Orig → Pert)</th>
                    <th>MuRIL WordPiece (Orig → Pert)</th>
                    <th>XLM-R SentencePiece (Orig → Pert)</th>
                  </tr>
                </thead>
                <tbody>
                  {examplePairs.map((ex) => (
                    <tr key={ex.pair_id}>
                      <td><code>{ex.pair_id}</code></td>
                      <td className="devanagari-text">
                        <strong>{ex.muril?.target_original || ex.xlmr?.target_original}</strong> →{' '}
                        <span style={{ color: 'var(--accent-rose)' }}>{ex.muril?.target_contrast || ex.xlmr?.target_contrast}</span>
                      </td>
                      <td className="devanagari-text" style={{ fontSize: '13px' }}>
                        {ex.muril?.target_orig_tokens} ({ex.muril?.target_orig_token_count}) →{' '}
                        <span style={{ color: 'var(--accent-cyan)' }}>{ex.muril?.target_cont_tokens} ({ex.muril?.target_cont_token_count})</span>
                      </td>
                      <td className="devanagari-text" style={{ fontSize: '13px' }}>
                        {ex.xlmr?.target_orig_tokens} ({ex.xlmr?.target_orig_token_count}) →{' '}
                        <span style={{ color: 'var(--accent-indigo)' }}>{ex.xlmr?.target_cont_tokens} ({ex.xlmr?.target_cont_token_count})</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* SECTION B: MODEL PREDICTABILITY (PLL) */}
      {subTab === 'pll' && (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Paper Table III: Mean ΔS (ΔMeanLogP) by Model &amp; Category (Within-Model Comparisons)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Category</th>
                    <th>N</th>
                    <th>Mean ΔS (MeanLogP)</th>
                    <th>95% t-CI</th>
                    <th>Mean ΔPLL_sum</th>
                    <th>Orig Preferred (MeanLogP)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredScoring.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.model_name.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa'}</strong></td>
                      <td style={{ fontSize: '12px' }}>{r.track}</td>
                      <td><strong>{r.pair_count}</strong></td>
                      <td><strong>{Number(r.mean_delta_mean_logp).toFixed(4)}</strong></td>
                      <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.delta_mean_logp_ci_95?.[0]}, {r.delta_mean_logp_ci_95?.[1]}]</td>
                      <td>{Number(r.mean_delta_pll).toFixed(2)}</td>
                      <td>{((r.orig_preferred_meanlogp_rate ?? r.orig_preferred_rate) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '10px' }}>
              Note: ΔS = MeanLogP(contrast) − MeanLogP(original). Lower PLL indicates lower model predictability, not human ungrammaticality; comparisons are strictly within-model.
            </p>
          </div>

          <PlotlyChart
            title="Supplementary Fig. 1: ΔMeanLogP Distribution by Perturbation Track"
            subtitle="Box plot across 1,679 pairs per model (from combined_pair_level_results.csv)"
            data={fig1Data}
            layout={{ boxmode: 'group', yaxis: { title: 'ΔMeanLogP' } }}
            height={360}
            theme={theme}
            csvRows={scoringSummary}
            csvFilename="scoring_summary.csv"
          />
        </>
      )}

      {/* SECTION C: CROSS-MODEL AGREEMENT */}
      {subTab === 'agree' && (
        <>
          <div className="grid-2">
            <PlotlyChart
              title="Supplementary Fig. 4: Cross-Model ΔMeanLogP Correlation"
              subtitle="MuRIL vs XLM-RoBERTa across all 1,679 pairs (Spearman rs = +0.5496, p < 1e-15)"
              data={fig4Data}
              layout={{ xaxis: { title: 'MuRIL ΔMeanLogP' }, yaxis: { title: 'XLM-RoBERTa ΔMeanLogP' } }}
              height={370}
              theme={theme}
            />
            <PlotlyChart
              title="Supplementary Fig. 5: Cross-Model Directional Agreement"
              subtitle="73.67% overall agreement • 75.12% spelling • 84.62% context • 60.22% synonym"
              data={fig5Data}
              layout={{ yaxis: { title: 'Directional Agreement (%)', range: [0, 100] }, showlegend: false }}
              height={370}
              theme={theme}
              csvRows={modelComp}
              csvFilename="model_comparison.csv"
            />
          </div>
        </>
      )}

      {/* SECTION D: SUPPLEMENTARY REPOSITORY ANALYSIS */}
      {subTab === 'supp' && (
        <>
          <div className="alert-box alert-info" style={{ fontSize: '13px' }}>
            <span>
              <strong>Supplementary Repository Analysis:</strong> These interactive figures originate from <code>results/runs/scaleup_rerun/analysis/</code> and supplement the 7-page conference paper.
            </span>
          </div>
          <div className="grid-2">
            <PlotlyChart
              title="Supplementary Fig. 2: Sentence Token Inflation vs ΔMeanLogP"
              subtitle="3,358 evaluations (1,679 pairs × 2 models); ΔTokens vs ΔMeanLogP"
              data={fig2Data}
              layout={{ xaxis: { title: 'ΔTokens (Excl. Special)' }, yaxis: { title: 'ΔMeanLogP' } }}
              height={360}
              theme={theme}
            />
            <PlotlyChart
              title="Supplementary Fig. 3: Target Subword Fragmentation vs ΔMeanLogP"
              subtitle="3,358 evaluations; target subword count change vs ΔMeanLogP"
              data={fig3Data}
              layout={{ xaxis: { title: 'ΔTarget Subwords' }, yaxis: { title: 'ΔMeanLogP' } }}
              height={360}
              theme={theme}
            />
          </div>
        </>
      )}
    </div>
  );
};
