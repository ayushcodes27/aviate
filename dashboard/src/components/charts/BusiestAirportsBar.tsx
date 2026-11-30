'use client';

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { getAirportName } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

function CustomBarTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  const fullName = getAirportName(data.code);

  return (
    <ChartTooltipCard
      title={data.code}
      subtitle={fullName !== data.code ? fullName : undefined}
      rows={[
        { label: 'Total flights', value: Number(data.volume || 0).toLocaleString(), color: 'var(--data-primary)', bold: true },
        { label: 'Departures', value: Number(data.departures || 0).toLocaleString() },
        { label: 'Arrivals', value: Number(data.arrivals || 0).toLocaleString() },
        { label: 'Avg dep delay', value: `${Number(data.depDelay || 0).toFixed(1)} min` },
        { label: 'Avg arr delay', value: `${Number(data.arrDelay || 0).toFixed(1)} min` },
      ]}
    />
  );
}

function getDelayColor(depDelay: number) {
  if (depDelay >= 14) return 'var(--status-cancelled)';
  if (depDelay >= 9) return 'var(--status-delayed)';
  return 'var(--status-ontime)';
}

export default function BusiestAirportsBar({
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
  const [colorBy, setColorBy] = useState<'volume' | 'delay'>('volume');

  const chartData = [...data]
    .map(d => {
      const volume = Number(d.total_departures || 0) + Number(d.total_arrivals || 0);
      return {
        raw: d,
        code: d.airport_code,
        volume,
        departures: Number(d.total_departures || 0),
        arrivals: Number(d.total_arrivals || 0),
        depDelay: Number(d.avg_departure_delay || 0),
        arrDelay: Number(d.avg_arrival_delay || 0),
        volumeLabel: new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(volume),
      };
    })
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 10);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.375rem' }}>
        <div className="segmented-control" role="group" aria-label="Color mode">
          <button
            type="button"
            className={`segmented-btn ${colorBy === 'volume' ? 'active' : ''}`}
            onClick={() => setColorBy('volume')}
          >
            Primary Accent
          </button>
          <button
            type="button"
            className={`segmented-btn ${colorBy === 'delay' ? 'active' : ''}`}
            onClick={() => setColorBy('delay')}
          >
            Delay Severity
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 22, right: 20, left: 10, bottom: 5 }}>
          <defs>
            <linearGradient id="hubVolumeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--data-primary)" stopOpacity={1} />
              <stop offset="100%" stopColor="var(--data-primary)" stopOpacity={0.72} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="code"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-ink)', fontSize: 12, fontWeight: 600 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)}
          />
          <Tooltip content={<CustomBarTooltip />} cursor={{ fill: 'var(--bg-subtle)', opacity: 0.6 }} />
          <Bar dataKey="volume" radius={[5, 5, 0, 0]} maxBarSize={42} isAnimationActive={false}>
            {chartData.map((entry, idx) => {
              const isHighlighted = highlightedCode === entry.code;
              const isDimmed = Boolean(highlightedCode && highlightedCode !== entry.code);
              return (
                <Cell
                  key={`cell-${idx}`}
                  fill={colorBy === 'delay' ? getDelayColor(entry.depDelay) : 'url(#hubVolumeGrad)'}
                  fillOpacity={isDimmed ? 0.32 : 1}
                  stroke={isHighlighted ? 'var(--text-ink)' : 'none'}
                  strokeWidth={isHighlighted ? 1.5 : 0}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => onHoverAirport?.(entry.code)}
                  onMouseLeave={() => onHoverAirport?.(null)}
                  onClick={() => onSelectAirport?.(entry.raw)}
                />
              );
            })}
            <LabelList
              dataKey="volumeLabel"
              position="top"
              style={{
                fill: 'var(--text-muted)',
                fontSize: 11,
                fontFamily: 'var(--font-plex-mono), monospace',
                fontWeight: 500,
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
