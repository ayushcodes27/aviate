import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export type MetricDelta = {
  label: string;
  direction: 'up' | 'down' | 'flat';
  sentiment?: 'good' | 'bad' | 'neutral';
};

export type MetricProps = {
  label: string;
  value: string | number;
  subtext?: string;
  color?: string;
  delta?: MetricDelta;
  sparkline?: number[];
};

function Sparkline({ data, color, id }: { data: number[]; color: string; id: string }) {
  if (!data || data.length < 2) return null;
  const width = 112;
  const height = 36;
  const padX = 3;
  const padY = 4;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;

  const points = data.map((v, i) => {
    const x = padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (v - min) / span) * (height - padY * 2);
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1][0].toFixed(1)} ${height} L ${points[0][0].toFixed(1)} ${height} Z`;
  const last = points[points.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: 'visible', flexShrink: 0 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last[0]} cy={last[1]} r={2.8} fill={color} stroke="var(--bg-panel)" strokeWidth={1.5} />
    </svg>
  );
}

export default function MetricStrip({ metrics }: { metrics: MetricProps[] }) {
  return (
    <div className="hero-kpi-strip">
      {metrics.map((m, idx) => {
        const accent = m.color || 'var(--data-primary)';
        const deltaBg =
          m.delta?.sentiment === 'good'
            ? 'var(--pill-ontime-bg)'
            : m.delta?.sentiment === 'bad'
            ? 'var(--pill-cancelled-bg)'
            : 'var(--bg-subtle)';
        const deltaBorder =
          m.delta?.sentiment === 'good'
            ? 'var(--pill-ontime-border)'
            : m.delta?.sentiment === 'bad'
            ? 'var(--pill-cancelled-border)'
            : 'var(--border-hairline)';
        const deltaColor =
          m.delta?.sentiment === 'good'
            ? 'var(--status-ontime)'
            : m.delta?.sentiment === 'bad'
            ? 'var(--status-cancelled)'
            : 'var(--text-muted)';

        return (
          <div key={idx} className="hero-kpi-item">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span className="hero-kpi-label">{m.label}</span>
              {m.delta && (
                <span
                  className="delta-pill"
                  style={{
                    backgroundColor: deltaBg,
                    border: `1px solid ${deltaBorder}`,
                    color: deltaColor,
                  }}
                >
                  {m.delta.direction === 'up' && <ArrowUpRight size={11} />}
                  {m.delta.direction === 'down' && <ArrowDownRight size={11} />}
                  {m.delta.direction === 'flat' && <Minus size={11} />}
                  {m.delta.label}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '0.75rem', marginTop: '0.125rem' }}>
              <div>
                <div className="hero-kpi-value" style={{ color: accent }}>
                  {m.value}
                </div>
                {m.subtext && <span className="hero-kpi-subtext">{m.subtext}</span>}
              </div>
              {m.sparkline && m.sparkline.length >= 2 && (
                <Sparkline data={m.sparkline} color={accent} id={`kpi-spark-${idx}`} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
