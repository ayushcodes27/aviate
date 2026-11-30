'use client';

import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartTooltipCard } from './ChartTooltip';

const STATUS_META = [
  { name: 'On-time', color: 'var(--status-ontime)' },
  { name: 'Delayed', color: 'var(--status-delayed)' },
  { name: 'Cancelled', color: 'var(--status-cancelled)' },
  { name: 'Diverted', color: 'var(--status-diverted)' },
];

function CustomDonutTooltip({ active, payload, total }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
  return (
    <ChartTooltipCard
      title={item.name}
      rows={[
        { label: 'Flights', value: new Intl.NumberFormat('en-US').format(item.value), color: item.color, bold: true },
        { label: 'Share', value: `${pct}%` },
      ]}
    />
  );
}

export default function FlightStatusDonut({ data }: { data: any[] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  let total = 0, delayed = 0, cancelled = 0, diverted = 0;
  data.forEach(row => {
    total += Number(row.total_flights || 0);
    delayed += Number(row.delayed_flights || 0);
    cancelled += Number(row.cancelled_flights || 0);
    diverted += Number(row.diverted_flights || 0);
  });

  const onTime = Math.max(0, total - (delayed + cancelled + diverted));

  const chartData = [
    { ...STATUS_META[0], value: onTime },
    { ...STATUS_META[1], value: delayed },
    { ...STATUS_META[2], value: cancelled },
    { ...STATUS_META[3], value: diverted },
  ];

  const activeItem = hoveredIndex !== null ? chartData[hoveredIndex] : chartData[0];
  const centerPct = total > 0 ? ((activeItem.value / total) * 100).toFixed(1) : '0.0';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap', minHeight: 280 }}>
      {/* Donut with dynamic center KPI */}
      <div style={{ position: 'relative', flex: '1 1 220px', height: 270, minWidth: 210 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={68}
              outerRadius={96}
              paddingAngle={2.5}
              dataKey="value"
              stroke="var(--bg-panel)"
              strokeWidth={2}
              isAnimationActive={false}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {chartData.map((entry, index) => {
                const isDimmed = hoveredIndex !== null && hoveredIndex !== index;
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    fillOpacity={isDimmed ? 0.3 : 1}
                    style={{ cursor: 'pointer', transition: 'fill-opacity 0.18s ease' }}
                    onMouseEnter={() => setHoveredIndex(index)}
                  />
                );
              })}
            </Pie>
            <Tooltip content={<CustomDonutTooltip total={total} />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Center Readout */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            textAlign: 'center',
          }}
        >
          <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>
            {activeItem.name}
          </span>
          <span
            style={{
              fontFamily: 'var(--font-plex-mono), monospace',
              fontSize: '1.75rem',
              fontWeight: 700,
              color: activeItem.color,
              lineHeight: 1.15,
              letterSpacing: '-0.02em',
            }}
          >
            {centerPct}%
          </span>
          <span
            style={{
              fontFamily: 'var(--font-plex-mono), monospace',
              fontSize: '0.6875rem',
              color: 'var(--text-subtle)',
              marginTop: '2px',
            }}
          >
            {new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(activeItem.value)}
          </span>
        </div>
      </div>

      {/* Interactive Breakdown Legend */}
      <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
        {chartData.map((entry, index) => {
          const pct = total > 0 ? (entry.value / total) * 100 : 0;
          const isHovered = hoveredIndex === index;
          return (
            <div
              key={entry.name}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{
                padding: '0.5rem 0.625rem',
                borderRadius: '6px',
                backgroundColor: isHovered ? 'var(--bg-subtle)' : 'transparent',
                border: `1px solid ${isHovered ? 'var(--border-hairline)' : 'transparent'}`,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-ink)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: entry.color }} />
                  {entry.name}
                </span>
                <span style={{ fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.75rem', color: 'var(--text-ink)', fontWeight: 600 }}>
                  {pct.toFixed(1)}%
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ flex: 1, height: 4, backgroundColor: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(pct, entry.value > 0 ? 1.5 : 0)}%`,
                      height: '100%',
                      backgroundColor: entry.color,
                      borderRadius: 999,
                    }}
                  />
                </div>
                <span style={{ fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.6875rem', color: 'var(--text-muted)', minWidth: '58px', textAlign: 'right' }}>
                  {new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(entry.value)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
