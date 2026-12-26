const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function fetchJsonWithFallback<T>(apiPath: string, staticFallbackPath: string): Promise<{ data: T; source: 'api' | 'static' }> {
  try {
    const res = await fetch(`${API_BASE}${apiPath}`);
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        return { data: (await res.json()) as T, source: 'api' };
      }
    }
  } catch {
    // Fall back to static bundle when backend is offline
  }
  const fallback = await fetch(staticFallbackPath);
  if (!fallback.ok) {
    throw new Error(`Failed to load ${apiPath} and static fallback ${staticFallbackPath}`);
  }
  return { data: (await fallback.json()) as T, source: 'static' };
}

export async function fetchOverview() {
  return fetchJsonWithFallback<any>('/api/project/overview', '/data/api_overview.json');
}

export async function fetchDatasetSummary() {
  return fetchJsonWithFallback<any>('/api/dataset/summary', '/data/api_dataset_summary.json');
}

export async function fetchAllPrimarySamples() {
  // Load full primary benchmark for instant client-side search/sort/pagination or API query
  const res = await fetch('/data/api_primary_benchmark.json');
  if (res.ok) {
    return (await res.json()) as any[];
  }
  const apiRes = await fetch(`${API_BASE}/api/dataset/samples?page=1&page_size=200`);
  if (!apiRes.ok) throw new Error('Failed to load dataset samples');
  const payload = await apiRes.json();
  return payload.rows as any[];
}

export async function fetchTokenizationAndScoring() {
  return fetchJsonWithFallback<any>('/api/results/tokenization', '/data/api_tokenization.json');
}

export async function fetchStabilityAndFaithfulness() {
  return fetchJsonWithFallback<any>('/api/results/stability', '/data/api_stability.json');
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return res.json();
}

export async function fetchModelsStatus() {
  const res = await fetch(`${API_BASE}/api/models/status`);
  if (!res.ok) throw new Error(`Models status failed: ${res.status}`);
  return res.json();
}

export async function runLiveExperiment(payload: {
  original_sentence: string;
  modified_sentence: string | null;
  target_original: string | null;
  target_modified: string | null;
  model: 'muril' | 'xlm-r' | 'both';
  explanation_method: 'attention' | 'integrated_gradients' | 'both';
  ig_steps: number;
  masking_fraction: number;
  run_faithfulness: boolean;
}) {
  const endpoint = payload.modified_sentence ? '/api/experiment/explain' : '/api/experiment/explain';
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      detail = err.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}
