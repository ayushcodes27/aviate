'use client';

import { useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartTooltipCard } from './ChartTooltip';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const CAUSES = [
  { key: 'late_aircraft', name: 'Late aircraft', color: '#7C5AC2', gradId: 'causeLateGrad' },
  { key: 'carrier', name: 'Carrier', color: 'var(--data-primary)', gradId: 'causeCarrierGrad' },
  { key: 'nas', name: 'NAS', color: 'var(--status-delayed)', gradId: 'causeNasGrad' },
  { key: 'weather', name: 'Weather', color: '#0EA5E9', gradId: 'causeWeatherGrad' },
  { key: 'security', name: 'Security', color: 'var(--status-cancelled)', gradId: 'causeSecurityGrad' },
] as const;

function formatMonthTick(val: string) {
  if (!val || typeof val !== 'string') return val;
  const parts = val.split('-');
  if (parts.length >= 2) {
    const year = parts[0].slice(2);
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${MONTHS_SHORT[monthIndex] || parts[1]} '${year}`;
  }
  return val;
}

function formatMonthFull(label: string) {
  if (!label || typeof label !== 'string') return label;
  const parts = label.split('-');
  if (parts.length >= 2) {
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${MONTHS_FULL[monthIndex] || parts[1]} ${parts[0]}`;
  }
  return label;
}

function CustomCausesTooltip({ active, payload, label, viewMode }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const totalMin = item.total || 0;

  const rows = [...CAUSES].reverse().map(c => {
    const mins = Number(item[`raw_${c.key}`] || 0);
    const pct = totalMin > 0 ? (mins / totalMin) * 100 : 0;
    return {
      label: c.name,
      value:
        viewMode === 'percent'
          ? `${pct.toFixed(1)}% (${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(mins)}m)`
          : `${new Intl.NumberFormat('en-US').format(mins)} min (${pct.toFixed(0)}%)`,
      color: c.color,
      bold: pct >= 25,
    };
  });

  return (
    <ChartTooltipCard
      title={formatMonthFull(label)}
      subtitle={`Total: ${new Intl.NumberFormat('en-US').format(totalMin)} delay min`}
      rows={rows}
    />
  );
}

export default function DelayCausesStackedArea({ data }: { data: any[] }) {
  const [viewMode, setViewMode] = useState<'minutes' | 'percent'>('minutes');
  const [hoveredCause, setHoveredCause] = useState<string | null>(null);

  const chartData = useMemo(() => {
    const monthlyMap = new Map<string, any>();

    data.forEach(row => {
      if (!row.flight_month) return;
      const month = row.flight_month.substring(0, 7);
      if (!monthlyMap.has(month)) {
        monthlyMap.set(month, {
          month,
          carrier: 0,
          weather: 0,
          nas: 0,
          security: 0,
          late_aircraft: 0,
        });
      }
      const entry = monthlyMap.get(month);
      entry.carrier += Number(row.carrier_delay || 0);
      entry.weather += Number(row.weather_delay || 0);
      entry.nas += Number(row.nas_delay || 0);
      entry.security += Number(row.security_delay || 0);
      entry.late_aircraft += Number(row.late_aircraft_delay || 0);
    });

    return Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(d => {
        const total = d.carrier + d.weather + d.nas + d.security + d.late_aircraft;
        const pct = (val: number) => (total > 0 ? (val / total) * 100 : 0);
        return {
          month: d.month,
          total,
          raw_late_aircraft: d.late_aircraft,
          raw_carrier: d.carrier,
          raw_nas: d.nas,
          raw_weather: d.weather,
          raw_security: d.security,
          late_aircraft: viewMode === 'percent' ? pct(d.late_aircraft) : d.late_aircraft,
          carrier: viewMode === 'percent' ? pct(d.carrier) : d.carrier,
          nas: viewMode === 'percent' ? pct(d.nas) : d.nas,
          weather: viewMode === 'percent' ? pct(d.weather) : d.weather,
          security: viewMode === 'percent' ? pct(d.security) : d.security,
        };
      });
  }, [data, viewMode]);

  return (
    <div>
      {/* Interactive Legend + Mode Toggle */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.625rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {CAUSES.map(c => {
            const active = hoveredCause === null || hoveredCause === c.key;
            return (
              <span
                key={c.key}
                onMouseEnter={() => setHoveredCause(c.key)}
                onMouseLeave={() => setHoveredCause(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  color: 'var(--text-ink)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: hoveredCause === c.key ? 'var(--bg-subtle)' : 'transparent',
                  border: `1px solid ${hoveredCause === c.key ? 'var(--border-hairline)' : 'transparent'}`,
                  opacity: active ? 1 : 0.4,
                  cursor: 'pointer',
                  transition: 'opacity 0.15s ease, background-color 0.15s ease',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: c.color }} />
                {c.name}
              </span>
            );
          })}
        </div>

        <div className="segmented-control" role="group" aria-label="Scale mode">
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'minutes' ? 'active' : ''}`}
            onClick={() => setViewMode('minutes')}
          >
            Delay Minutes
          </button>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'percent' ? 'active' : ''}`}
            onClick={() => setViewMode('percent')}
          >
            % Share
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={305}>
        <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 6, bottom: 20 }}>
          <defs>
            {CAUSES.map(c => (
              <linearGradient key={c.gradId} id={c.gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.color} stopOpacity={0.78} />
                <stop offset="100%" stopColor={c.color} stopOpacity={0.32} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11, angle: -38, textAnchor: 'end' }}
            tickMargin={10}
            minTickGap={20}
            tickFormatter={formatMonthTick}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            domain={viewMode === 'percent' ? [0, 100] : [0, 'auto']}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={(value) =>
              viewMode === 'percent'
                ? `${Math.round(Number(value))}%`
                : new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)
            }
          />
          <Tooltip content={<CustomCausesTooltip viewMode={viewMode} />} />
          {CAUSES.map(c => {
            const dimmed = hoveredCause !== null && hoveredCause !== c.key;
            return (
              <Area
                key={c.key}
                type="monotone"
                dataKey={c.key}
                stackId="1"
                name={c.name}
                stroke={c.color}
                strokeWidth={hoveredCause === c.key ? 2 : 1.25}
                strokeOpacity={dimmed ? 0.25 : 1}
                fill={`url(#${c.gradId})`}
                fillOpacity={dimmed ? 0.16 : 1}
                isAnimationActive={false}
              />
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
