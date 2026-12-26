import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, GitCompare } from 'lucide-react';
import { PlotlyChart } from '../components/PlotlyChart';

interface ExplainabilityResultsPageProps {
  data: any;
  theme: 'dark' | 'light';
}

function computeOlsLine(xs: number[], ys: number[]) {
  const n = xs.length;
  if (n < 2) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    num += dx * (ys[i] - my);
    den += dx * dx;
  }
  if (den < 1e-12) return null;
  const slope = num / den;
  const intercept = my - slope * mx;
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  return { x: [minX, maxX], y: [slope * minX + intercept, slope * maxX + intercept] };
}

export const ExplainabilityResultsPage: React.FC<ExplainabilityResultsPageProps> = ({ data, theme }) => {
  const [subTab, setSubTab] = useState<'stab' | 'faith' | 'corr' | 'limits'>('corr');
  const [subsetFilter, setSubsetFilter] = useState<'all_scorable_pooled' | 'strict_single_subword'>('all_scorable_pooled');
  const [modelFilter, setModelFilter] = useState<'BOTH' | 'google/muril-base-cased' | 'FacebookAI/xlm-roberta-base'>('BOTH');
  const [showDefs, setShowDefs] = useState(false);

  const stabSummary: any[] = data?.stability_summary || [];
  const faithSummary: any[] = data?.faithfulness_summary || [];
  const rq5Corrs: any[] = data?.rq5_correlations || [];
  const scatterPoints: any[] = data?.scatter_points || [];

  const filteredStab = useMemo(
    () => stabSummary.filter((r) => r.subset === subsetFilter && (modelFilter === 'BOTH' || r.model_name === modelFilter)),
    [stabSummary, subsetFilter, modelFilter]
  );

  const faithSubsetKey = subsetFilter === 'all_scorable_pooled' ? 'all_scorable' : 'strict_single_subword';

  const filteredFaith = useMemo(
    () => faithSummary.filter((r) => r.subset === faithSubsetKey && (modelFilter === 'BOTH' || r.model_name === modelFilter)),
    [faithSummary, faithSubsetKey, modelFilter]
  );

  const filteredRq5 = useMemo(
    () => rq5Corrs.filter((r) => r.subset === subsetFilter && (modelFilter === 'BOTH' || r.model_name === modelFilter)),
    [rq5Corrs, subsetFilter, modelFilter]
  );

  // Paper Fig. 4 (Repo Fig. 6): Explanation Stability
  const fig6Data = useMemo(() => {
    const labels = filteredStab.map((r) => `${r.model_name.includes('muril') ? 'MuRIL' : 'XLM-R'} (${r.method === 'attention' ? 'Attn' : 'IG'})`);
    return [
      {
        type: 'bar',
        name: 'Mean Rank ρ (Spearman)',
        x: labels,
        y: filteredStab.map((r) => r.visible_target_stability_rho_mean),
        marker: { color: '#06b6d4' },
        text: filteredStab.map((r) => Number(r.visible_target_stability_rho_mean).toFixed(3)),
        textposition: 'auto',
      },
      {
        type: 'bar',
        name: 'Mean Cosine Similarity',
        x: labels,
        y: filteredStab.map((r) => r.visible_target_cosine_mean),
        marker: { color: '#818cf8' },
        text: filteredStab.map((r) => Number(r.visible_target_cosine_mean).toFixed(3)),
        textposition: 'auto',
      },
    ];
  }, [filteredStab]);

  // Paper Fig. 5 (Repo Fig. 7): Faithfulness Win Rates vs Bottom-k and Random-k
  const fig7Data = useMemo(() => {
    const combos = [
      { model: 'FacebookAI/xlm-roberta-base', method: 'attention', label: 'XLM-R Attention (vs Bottom-k)', color: '#4f46e5', dash: 'solid' },
      { model: 'FacebookAI/xlm-roberta-base', method: 'integrated_gradients', label: 'XLM-R IG (vs Bottom-k)', color: '#818cf8', dash: 'dash' },
      { model: 'google/muril-base-cased', method: 'attention', label: 'MuRIL Attention (vs Bottom-k)', color: '#06b6d4', dash: 'solid' },
      { model: 'google/muril-base-cased', method: 'integrated_gradients', label: 'MuRIL IG (vs Bottom-k)', color: '#f59e0b', dash: 'dash' },
    ].filter((c) => modelFilter === 'BOTH' || c.model === modelFilter);

    const traces: any[] = [];
    combos.forEach((c) => {
      const rows = filteredFaith.filter((r) => r.model_name === c.model && r.method === c.method).sort((a, b) => a.fraction - b.fraction);
      traces.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: c.label,
        x: rows.map((r) => `${Math.round(r.fraction * 100)}%`),
        y: rows.map((r) => Number((r.win_rate_vs_bottom * 100).toFixed(1))),
        line: { color: c.color, dash: c.dash, width: 2.5 },
        marker: { size: 7 },
      });
      traces.push({
        type: 'scatter',
        mode: 'lines+markers',
        name: c.label.replace('(vs Bottom-k)', '(vs Random-k)'),
        x: rows.map((r) => `${Math.round(r.fraction * 100)}%`),
        y: rows.map((r) => Number((r.win_rate_vs_random * 100).toFixed(1))),
        line: { color: c.color, dash: 'dot', width: 1.8 },
        marker: { size: 5, symbol: 'diamond' },
      });
    });
    return traces;
  }, [filteredFaith, modelFilter]);

  // Paper Fig. 3 (Repo Fig. 8): Stability vs Faithfulness Scatter + OLS Trend Lines
  const fig8Data = useMemo(() => {
    const combos = [
      { model: 'FacebookAI/xlm-roberta-base', method: 'attention', label: 'XLM-R Attention', color: '#4f46e5' },
      { model: 'FacebookAI/xlm-roberta-base', method: 'integrated_gradients', label: 'XLM-R IG', color: '#818cf8' },
      { model: 'google/muril-base-cased', method: 'attention', label: 'MuRIL Attention', color: '#06b6d4' },
      { model: 'google/muril-base-cased', method: 'integrated_gradients', label: 'MuRIL IG', color: '#f59e0b' },
    ].filter((c) => modelFilter === 'BOTH' || c.model === modelFilter);

    const traces: any[] = [];
    combos.forEach((c) => {
      const pts = scatterPoints.filter((p) => {
        if (p.model_name !== c.model || p.method !== c.method) return false;
        if (subsetFilter === 'strict_single_subword') return p.subset === 'strict_single_subword';
        return true;
      });
      const xs = pts.map((p) => p.visible_target_stability_rho).filter((v) => typeof v === 'number');
      const ys = pts.map((p) => p.mean_faithfulness_gap_f20).filter((v) => typeof v === 'number');
      const stat = rq5Corrs.find((q) => q.model_name === c.model && q.method === c.method && q.subset === subsetFilter);
      const statLabel = stat ? ` (ρ=${stat.spearman_rho >= 0 ? '+' : ''}${stat.spearman_rho}, p=${stat.spearman_p})` : '';

      traces.push({
        type: 'scatter',
        mode: 'markers',
        name: `${c.label}${statLabel}`,
        x: xs,
        y: ys,
        text: pts.map((p) => p.pair_id),
        marker: { size: 5, opacity: 0.45, color: c.color },
      });

      const line = computeOlsLine(xs, ys);
      if (line) {
        traces.push({
          type: 'scatter',
          mode: 'lines',
          name: `${c.label} trend`,
          x: line.x,
          y: line.y,
          line: { color: c.color, width: 2 },
          showlegend: false,
        });
      }
    });
    return traces;
  }, [scatterPoints, subsetFilter, modelFilter, rq5Corrs]);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <GitCompare size={24} color="var(--accent-emerald)" />
            Explainability &amp; Research Results (RQ4–RQ5)
          </h1>
          <p className="page-subtitle">
            Visible-Target Stability, Top-k / Bottom-k / Random-k Faithfulness, Stability–Faithfulness Decoupling, and Limitations
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => setShowDefs((v) => !v)}>
          Metric Definitions {showDefs ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>

      {showDefs && (
        <div className="card" style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div><strong>Visible-Target Protocol:</strong> Keeps original/perturbed target unmasked so spelling changes remain in the input (avoids Masked-Target Artifact where ρ = 1.0).</div>
          <div><strong>Faithfulness Gap (G):</strong> D_top − D_control, where D = s(x,w) − s(x_masked,w) under unnormalized logit-drop scoring.</div>
          <div><strong>Random-k Baseline:</strong> Context tokens masked uniformly at random at matching erasure fraction f ∈ {'{0.10, 0.20, 0.30}'}.</div>
          <div><strong>Tie-Corrected Spearman ρ:</strong> Exact tie-adjusted rank correlation (<code>scipy.stats.spearmanr</code>).</div>
        </div>
      )}

      {/* Tabs + Filters */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {[
            { id: 'corr', label: 'C. Stability vs Faithfulness (RQ5)' },
            { id: 'stab', label: 'A. Explanation Stability (RQ4)' },
            { id: 'faith', label: 'B. Explanation Faithfulness (RQ4)' },
            { id: 'limits', label: 'D. Paper Limitations' },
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
          <select className="live-select" style={{ width: '215px' }} value={subsetFilter} onChange={(e) => setSubsetFilter(e.target.value as any)}>
            <option value="all_scorable_pooled">Pooled (N = 1,005 pairs)</option>
            <option value="strict_single_subword">Strict 1-Subword (52 XLM-R / 197 MuRIL)</option>
          </select>
          <select className="live-select" style={{ width: '165px' }} value={modelFilter} onChange={(e) => setModelFilter(e.target.value as any)}>
            <option value="BOTH">Both Models</option>
            <option value="google/muril-base-cased">MuRIL</option>
            <option value="FacebookAI/xlm-roberta-base">XLM-RoBERTa</option>
          </select>
        </div>
      </div>

      {/* SECTION A: STABILITY */}
      {subTab === 'stab' && (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Paper Table IV: Explanation Stability (95% CIs)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr><th>Model</th><th>Method</th><th>N</th><th>Mean Rank ρ [95% CI]</th><th>Mean Cosine [95% CI]</th></tr>
                </thead>
                <tbody>
                  {filteredStab.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.model_name.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa'}</strong></td>
                      <td>{r.method === 'attention' ? 'Attention' : 'IG (M=20)'}</td>
                      <td>{r.pair_count}</td>
                      <td><strong>{Number(r.visible_target_stability_rho_mean).toFixed(4)}</strong> <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.rho_ci_95?.[0]}, {r.rho_ci_95?.[1]}]</span></td>
                      <td><strong>{Number(r.visible_target_cosine_mean).toFixed(4)}</strong> <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.cosine_ci_95?.[0]}, {r.cosine_ci_95?.[1]}]</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <PlotlyChart
            title="Paper Fig. 4: Pooled Explanation Stability (Rank ρ & Cosine Similarity)"
            subtitle="Attention is markedly more rank-stable than IG, while IG maintains high vector cosine similarity"
            data={fig6Data}
            layout={{ barmode: 'group', yaxis: { title: 'Score', range: [0, 1.05] } }}
            height={360}
            theme={theme}
            csvRows={filteredStab}
            csvFilename="stability_summary.csv"
          />
        </>
      )}

      {/* SECTION B: FAITHFULNESS */}
      {subTab === 'faith' && (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Paper Table V: Faithfulness Interventions (Top-k, Bottom-k, and Random-k)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model</th><th>Method</th><th>Frac</th><th>N (Sent)</th><th>Top-k Drop</th><th>Bottom-k Drop</th><th>Random-k Drop</th><th>Gap (Top−Bot)</th><th>Win vs Bot</th><th>Win vs Rand</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFaith.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.model_name.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa'}</strong></td>
                      <td>{r.method === 'attention' ? 'Attention' : 'IG'}</td>
                      <td>{Math.round(r.fraction * 100)}%</td>
                      <td>{r.n_evaluated_sentences}</td>
                      <td>{Number(r.top_k_logit_drop_mean).toFixed(2)}</td>
                      <td>{Number(r.bottom_k_logit_drop_mean).toFixed(2)}</td>
                      <td>{Number(r.random_k_logit_drop_mean).toFixed(2)}</td>
                      <td><strong style={{ color: r.faithfulness_gap_mean >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>{Number(r.faithfulness_gap_mean).toFixed(2)}</strong></td>
                      <td>{(r.win_rate_vs_bottom * 100).toFixed(1)}%</td>
                      <td>{(r.win_rate_vs_random * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '10px' }}>
              <strong>Why MuRIL Attention is Stable yet Unfaithful:</strong> At f=0.20, MuRIL Attention assigns the Devanagari danda (<code>।</code>) to the top-k set in <strong>82.69%</strong> of evaluations (vs 0.50% in bottom-k). Note also metric dependence: XLM-R Attention is positive under unnormalized logit-drop (+3.0158) but reverses under vocabulary-normalized log-probability scoring (−0.0134).
            </p>
          </div>

          <PlotlyChart
            title="Paper Fig. 5: Faithfulness Win Rates vs Bottom-k & Random-k Across Erasure Fractions"
            subtitle="10%, 20%, and 30% context erasure (50% = chance level)"
            data={fig7Data}
            layout={{ yaxis: { title: 'Win Rate (%)', range: [20, 85] }, xaxis: { title: 'Context Erasure Fraction' } }}
            height={370}
            theme={theme}
            csvRows={filteredFaith}
            csvFilename="faithfulness_summary.csv"
          />
        </>
      )}

      {/* SECTION C: STABILITY VS FAITHFULNESS */}
      {subTab === 'corr' && (
        <>
          <div className="card">
            <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Paper Table VI: Stability–Faithfulness Correlations (f = 0.20)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr><th>Model &amp; Method</th><th>N</th><th>Spearman ρ [95% CI]</th><th>p-value (ρ)</th><th>Pearson r</th></tr>
                </thead>
                <tbody>
                  {filteredRq5.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.model_name.includes('muril') ? 'MuRIL' : 'XLM-RoBERTa'} {r.method === 'attention' ? 'Attention' : 'IG'}</strong></td>
                      <td>{r.n}</td>
                      <td><strong>{r.spearman_rho >= 0 ? `+${r.spearman_rho}` : r.spearman_rho}</strong> <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>[{r.spearman_ci_95?.[0]}, {r.spearman_ci_95?.[1]}]</span></td>
                      <td>{r.spearman_p}</td>
                      <td>{r.pearson_r >= 0 ? `+${r.pearson_r}` : r.pearson_r} (p={r.pearson_p})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '10px' }}>
              Although three pooled correlations cross p &lt; 0.05 due to large N (1,005), effect sizes remain negligible (|ρ| &lt; 0.08, R² &lt; 0.006). Stability does not imply faithfulness.
            </p>
          </div>

          <PlotlyChart
            title="Paper Fig. 3: Stability vs Faithfulness Decoupling (with Trend Lines)"
            subtitle="Tie-corrected Spearman ρ & p-values at f = 0.20; hover for pair_id"
            data={fig8Data}
            layout={{ xaxis: { title: 'Visible-Target Explanation Stability (Spearman ρ)' }, yaxis: { title: 'Mean Faithfulness Gap (f=0.20)' } }}
            height={400}
            theme={theme}
          />
        </>
      )}

      {/* SECTION D: PAPER LIMITATIONS */}
      {subTab === 'limits' && (
        <div className="card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '15px' }}>
            <AlertTriangle size={17} color="var(--accent-amber)" />
            Paper Section VI: Limitations
          </h3>
          <ul style={{ paddingLeft: '18px', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
            <li><strong>Two Pretrained Models Only:</strong> Evaluates only MuRIL and XLM-RoBERTa on Hindi; results may not generalize to other architectures or languages.</li>
            <li><strong>Team-Authored Benchmark:</strong> Sentences were team-authored rather than sampled from naturalistic noisy corpora.</li>
            <li><strong>Limited Strict Single-Subword Subset:</strong> Only 52 XLM-RoBERTa pairs and 197 MuRIL pairs satisfy 1:1 subword alignment out of 1,005 spelling pairs.</li>
            <li><strong>Out-of-Distribution Masking Shift:</strong> Context token deletion creates inputs never seen during training.</li>
            <li><strong>Metric-Dependent Faithfulness:</strong> XLM-R Attention is positive under unnormalized logit-drop (+3.0158) but reverses under vocabulary-normalized log-probability scoring (−0.0134).</li>
            <li><strong>No Causal Claims:</strong> Observed logit changes and correlations are associational, not causal proof.</li>
          </ul>
        </div>
      )}
    </div>
  );
};
