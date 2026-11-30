'use client';

import { useMemo, useState } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ZAxis,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { getAirportName } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

const QUADRANT_BG = {
  congestion: { bg: 'rgba(245, 158, 11, 0.06)', label: 'var(--status-delayed)' },
  bottleneck: { bg: 'rgba(239, 68, 68, 0.06)', label: 'var(--status-cancelled)' },
  baseline: { bg: 'rgba(100, 116, 139, 0.05)', label: 'var(--text-muted)' },
  recovery: { bg: 'rgba(16, 185, 129, 0.06)', label: 'var(--status-ontime)' },
};

const SEVERITY_STOPS: [number, [number, number, number]][] = [
  [-40, [14, 165, 233]],
  [0, [148, 163, 184]],
  [90, [220, 38, 38]],
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function getSeverityColor(dep: number, arr: number) {
  const score = dep + arr;
  const clamped = Math.max(SEVERITY_STOPS[0][0], Math.min(SEVERITY_STOPS[2][0], score));

  let lower = SEVERITY_STOPS[0];
  let upper = SEVERITY_STOPS[SEVERITY_STOPS.length - 1];
  for (let i = 0; i < SEVERITY_STOPS.length - 1; i++) {
    if (clamped >= SEVERITY_STOPS[i][0] && clamped <= SEVERITY_STOPS[i + 1][0]) {
      lower = SEVERITY_STOPS[i];
      upper = SEVERITY_STOPS[i + 1];
      break;
    }
  }

  const range = upper[0] - lower[0];
  const t = range === 0 ? 0 : (clamped - lower[0]) / range;
  const rgb = [0, 1, 2].map(i => Math.round(lerp(lower[1][i], upper[1][i], t)));
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const fullName = getAirportName(data.name);
    const color = getSeverityColor(data.depDelay, data.arrDelay);
    const netDelay = data.depDelay + data.arrDelay;

    return (
      <ChartTooltipCard
        title={data.name}
        subtitle={fullName !== data.name ? fullName : undefined}
        rows={[
          { label: 'Total flights', value: Number(data.volume || 0).toLocaleString() },
          { label: 'Avg dep delay', value: `${data.depDelay.toFixed(1)} min` },
          { label: 'Avg arr delay', value: `${data.arrDelay.toFixed(1)} min` },
          {
            label: 'Net delay',
            value: `${netDelay > 0 ? '+' : ''}${netDelay.toFixed(1)} min`,
            color,
            bold: true,
          },
        ]}
      />
    );
  }
  return null;
};

export default function AirportDelayScatter({
  data,
  highlightedCode,
  onHoverAirport,
  onSelectAirport,
}: {
  data: any[];
  highlightedCode?: string | null;
  onHoverAirport?: (code: string | null) => void;
  onSelectAirport?: (airport: any) => void;
}) {
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  const { chartData, labeledCodes } = useMemo(() => {
    const filtered = data
      .filter(d => d.avg_departure_delay !== null && d.avg_arrival_delay !== null)
      .map(d => ({
        raw: d,
        name: d.airport_code,
        depDelay: Number(d.avg_departure_delay),
        arrDelay: Number(d.avg_arrival_delay),
        volume: Number(d.total_departures || 0) + Number(d.total_arrivals || 0),
      }))
      .filter(d => d.arrDelay <= 70 && d.depDelay <= 70 && d.arrDelay >= -20 && d.depDelay >= -20);

    // Pick top 8 busiest hubs + top 3 extreme delay outliers with simple spacing check
    const byVolume = [...filtered].sort((a, b) => b.volume - a.volume).slice(0, 10);
    const bySeverity = [...filtered]
      .sort((a, b) => (b.depDelay + b.arrDelay) - (a.depDelay + a.arrDelay))
      .slice(0, 4);
    const candidates = [...byVolume, ...bySeverity];

    const placed: { code: string; x: number; y: number }[] = [];
    const selected = new Set<string>();
    for (const pt of candidates) {
      if (selected.has(pt.name)) continue;
      const collides = placed.some(
        p => Math.abs(p.x - pt.depDelay) < 6.5 && Math.abs(p.y - pt.arrDelay) < 5.2
      );
      if (!collides && selected.size < 10) {
        selected.add(pt.name);
        placed.push({ code: pt.name, x: pt.depDelay, y: pt.arrDelay });
      }
    }

    return { chartData: filtered, labeledCodes: selected };
  }, [data]);

  const renderNode = (props: any) => {
    const { cx, cy, payload, size } = props;
    if (cx == null || cy == null || !payload) return <g />;

    const color = getSeverityColor(payload.depDelay, payload.arrDelay);
    const radius = Math.max(3.2, Math.min(11, Math.sqrt(size || 36) * 0.85));
    const effectiveHover = hoveredCode || highlightedCode;
    const isHovered = effectiveHover === payload.name;
    const isDimmed = Boolean(highlightedCode && highlightedCode !== payload.name && !hoveredCode);
    const isLabeled = showLabels && labeledCodes.has(payload.name);

    return (
      <g
        onMouseEnter={() => {
          setHoveredCode(payload.name);
          onHoverAirport?.(payload.name);
        }}
        onMouseLeave={() => {
          setHoveredCode(null);
          onHoverAirport?.(null);
        }}
        onClick={() => onSelectAirport?.(payload.raw)}
        style={{ cursor: 'pointer' }}
      >
        {isHovered && (
          <circle
            cx={cx}
            cy={cy}
            r={radius + 5}
            fill={color}
            fillOpacity={0.2}
            stroke={color}
            strokeWidth={1.2}
          />
        )}
        <circle
          cx={cx}
          cy={cy}
          r={isHovered ? radius + 1.5 : radius}
          fill={color}
          fillOpacity={isHovered ? 0.92 : isDimmed ? 0.18 : 0.48}
          stroke={isHovered ? 'var(--text-ink)' : color}
          strokeWidth={isHovered ? 1.5 : 0.8}
          strokeOpacity={isDimmed ? 0.3 : 0.9}
        />
        {(isLabeled || isHovered) && (
          <text
            x={cx}
            y={cy - radius - 4}
            textAnchor="middle"
            fill="var(--text-ink)"
            fontSize={10}
            fontWeight={700}
            fontFamily="var(--font-plex-mono), monospace"
            style={{
              pointerEvents: 'none',
              paintOrder: 'stroke',
              stroke: 'var(--bg-panel)',
              strokeWidth: 3,
              strokeLinejoin: 'round',
            }}
          >
            {payload.name}
          </text>
        )}
      </g>
    );
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Top Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          marginBottom: '0.75rem',
          padding: '0 0.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Axes centered at 0 min · Bubble size = flight volume
          </span>
          <button
            type="button"
            className={`segmented-btn ${showLabels ? 'active' : ''}`}
            onClick={() => setShowLabels(v => !v)}
            style={{
              border: '1px solid var(--border-hairline)',
              backgroundColor: showLabels ? 'var(--data-primary-soft)' : 'var(--bg-subtle)',
              color: showLabels ? 'var(--data-primary)' : 'var(--text-muted)',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            {showLabels ? 'Hub labels: On' : 'Hub labels: Off'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--text-ink)',
              backgroundColor: 'var(--bg-subtle)',
              padding: '0.25rem 0.625rem',
              borderRadius: '6px',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span>Net Delay:</span>
            <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>Ahead</span>
            <div
              style={{
                width: 60,
                height: 8,
                borderRadius: '4px',
                background: 'linear-gradient(90deg, rgb(14,165,233) 0%, rgb(148,163,184) 35%, rgb(220,38,38) 100%)',
              }}
            />
            <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>Delayed</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.6875rem',
              color: 'var(--text-muted)',
              padding: '0.25rem 0.375rem',
            }}
          >
            <span>Volume:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--text-subtle)' }} />
              <span>5k</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: 'var(--text-subtle)' }} />
              <span>15k</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <span style={{ width: 13, height: 13, borderRadius: '50%', backgroundColor: 'var(--text-subtle)' }} />
              <span>35k+</span>
            </div>
          </div>
        </div>
      </div>

      {/* Square-ish container so 1:1 parity reads close to 45 deg */}
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', maxHeight: 490, minHeight: 340 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 15, right: 15, bottom: 30, left: 15 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />

            <XAxis
              type="number"
              dataKey="depDelay"
              domain={[-20, 70]}
              ticks={[-20, 0, 20, 40, 60]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              label={{ value: 'Avg departure delay (min)', position: 'bottom', offset: 10, fill: 'var(--text-muted)', fontSize: 11 }}
            />
            <YAxis
              type="number"
              dataKey="arrDelay"
              domain={[-20, 70]}
              ticks={[-20, 0, 20, 40, 60]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              label={{ value: 'Avg arrival delay (min)', angle: -90, position: 'insideLeft', offset: 10, fill: 'var(--text-muted)', fontSize: 11 }}
            />

            <ZAxis type="number" dataKey="volume" range={[16, 150]} name="Volume" />

            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: 'var(--text-subtle)' }} />

            <ReferenceArea
              x1={-20} x2={0} y1={0} y2={70}
              fill={QUADRANT_BG.congestion.bg}
              label={{ value: "DESTINATION CONGESTION", position: "insideTopLeft", fill: QUADRANT_BG.congestion.label, fontSize: 10, fontWeight: 700 }}
            />
            <ReferenceArea
              x1={0} x2={70} y1={0} y2={70}
              fill={QUADRANT_BG.bottleneck.bg}
              label={{ value: "SYSTEMIC BOTTLENECK", position: "insideTopRight", fill: QUADRANT_BG.bottleneck.label, fontSize: 10, fontWeight: 700 }}
            />
            <ReferenceArea
              x1={-20} x2={0} y1={-20} y2={0}
              fill={QUADRANT_BG.baseline.bg}
              label={{ value: "BASELINE EFFICIENCY", position: "insideBottomLeft", fill: QUADRANT_BG.baseline.label, fontSize: 10, fontWeight: 700 }}
            />
            <ReferenceArea
              x1={0} x2={70} y1={-20} y2={0}
              fill={QUADRANT_BG.recovery.bg}
              label={{ value: "EN-ROUTE RECOVERY", position: "insideBottomRight", fill: QUADRANT_BG.recovery.label, fontSize: 10, fontWeight: 700 }}
            />

            <ReferenceLine x={0} stroke="var(--text-subtle)" strokeDasharray="3 3" strokeWidth={1.25} />
            <ReferenceLine y={0} stroke="var(--text-subtle)" strokeDasharray="3 3" strokeWidth={1.25} />

            <ReferenceLine
              segment={[{ x: -20, y: -20 }, { x: 70, y: 70 }]}
              stroke="var(--text-subtle)"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
              label={{
                value: "1:1 delay parity",
                position: "center",
                fill: "var(--text-muted)",
                fontSize: 10,
                dy: -10,
              }}
            />

            <Scatter name="Airports" data={chartData} shape={renderNode} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
