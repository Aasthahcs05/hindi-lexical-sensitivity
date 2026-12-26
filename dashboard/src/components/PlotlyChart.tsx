import React, { useEffect, useMemo, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download, Maximize2, Minimize2, RotateCcw, Table as TableIcon } from 'lucide-react';

interface PlotlyChartProps {
  title: string;
  subtitle?: string;
  data: any[];
  layout?: Record<string, any>;
  height?: number;
  theme: 'dark' | 'light';
  csvRows?: Record<string, any>[];
  csvFilename?: string;
  emptyMessage?: string;
}

export const PlotlyChart: React.FC<PlotlyChartProps> = ({
  title,
  subtitle,
  data,
  layout = {},
  height = 350,
  theme,
  csvRows,
  csvFilename = 'chart_data.csv',
  emptyMessage = 'No valid observations are available for the selected filters.',
}) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);

  const hasValidPoints = useMemo(() => {
    if (!data || data.length === 0) return false;
    return data.some((trace) => {
      const ys = Array.isArray(trace.y) ? trace.y : [];
      return ys.some((v: any) => v !== null && v !== undefined && !(typeof v === 'number' && Number.isNaN(v)));
    });
  }, [data]);

  const isDark = theme === 'dark';
  const textColor = isDark ? '#e2e8f0' : '#1e293b';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.1)';
  const bgPaper = 'rgba(0,0,0,0)';
  const bgPlot = isDark ? 'rgba(15, 23, 42, 0.45)' : 'rgba(248, 250, 252, 0.9)';

  const mergedLayout = useMemo(
    () => ({
      ...layout,
      autosize: true,
      height: expanded ? 540 : height,
      margin: { t: 24, r: 20, b: 56, l: 58, ...(layout.margin || {}) },
      paper_bgcolor: bgPaper,
      plot_bgcolor: bgPlot,
      font: { family: 'Inter, Noto Sans Devanagari, sans-serif', color: textColor, size: 12 },
      xaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        automargin: true,
        ...(layout.xaxis || {}),
      },
      yaxis: {
        gridcolor: gridColor,
        zerolinecolor: gridColor,
        automargin: true,
        ...(layout.yaxis || {}),
      },
      legend: {
        orientation: 'h',
        y: -0.22,
        x: 0,
        font: { size: 11 },
        ...(layout.legend || {}),
      },
    }),
    [layout, expanded, height, bgPlot, textColor, gridColor]
  );

  useEffect(() => {
    const el = plotRef.current;
    if (!el || !hasValidPoints) return;

    Plotly.react(el, data, mergedLayout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    });

    const ro = new ResizeObserver(() => {
      if (plotRef.current) {
        Plotly.Plots.resize(plotRef.current);
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
    };
  }, [data, mergedLayout, hasValidPoints]);

  const handleDownloadPng = () => {
    if (!plotRef.current) return;
    Plotly.downloadImage(plotRef.current, {
      format: 'png',
      width: 1200,
      height: 700,
      filename: title.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    });
  };

  const handleResetZoom = () => {
    if (!plotRef.current) return;
    Plotly.relayout(plotRef.current, { 'xaxis.autorange': true, 'yaxis.autorange': true });
  };

  const handleDownloadCsv = () => {
    if (!csvRows || csvRows.length === 0) return;
    const cols = Object.keys(csvRows[0]);
    const escape = (v: any) => {
      const s = v === null || v === undefined ? '' : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csv = [cols.join(','), ...csvRows.map((r) => cols.map((c) => escape(r[c])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`card ${expanded ? 'chart-fullscreen-card' : ''}`}>
      <div className="chart-header">
        <div>
          <h3 style={{ fontSize: '14.5px', fontWeight: 600 }}>{title}</h3>
          {subtitle && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{subtitle}</p>}
        </div>
        <div className="chart-actions">
          <button type="button" className="icon-btn" onClick={handleResetZoom} title="Reset zoom">
            <RotateCcw size={14} />
          </button>
          <button type="button" className="icon-btn" onClick={handleDownloadPng} title="Download PNG">
            <Download size={14} />
          </button>
          {csvRows && csvRows.length > 0 && (
            <button type="button" className="icon-btn" onClick={handleDownloadCsv} title="Download CSV data">
              <TableIcon size={14} />
            </button>
          )}
          <button type="button" className="icon-btn" onClick={() => setExpanded((v) => !v)} title={expanded ? 'Exit full screen' : 'Full screen'}>
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>
      {hasValidPoints ? (
        <div ref={plotRef} style={{ width: '100%', height: expanded ? 540 : height }} />
      ) : (
        <div style={{ height: expanded ? 540 : height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '13px', background: bgPlot, borderRadius: '8px' }}>
          {emptyMessage}
        </div>
      )}
    </div>
  );
};
