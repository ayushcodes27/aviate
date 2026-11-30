'use client';

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { getAirportCity } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

function CustomRouteTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const origCity = getAirportCity(item.origin);
  const destCity = getAirportCity(item.dest);
  const sub = origCity && destCity ? `${origCity} → ${destCity}` : undefined;

  return (
    <ChartTooltipCard
      title={item.name}
      subtitle={sub}
      rows={[
        {
          label: 'Delay rate',
          value: `${item.rate.toFixed(1)}%`,
          color: item.rate >= 35 ? 'var(--status-cancelled)' : 'var(--status-delayed)',
          bold: true,
        },
        { label: 'Cancellation rate', value: `${item.cancelRate.toFixed(1)}%` },
        { label: 'Avg route delay', value: `${item.avgDelay.toFixed(1)} min` },
        { label: 'Total flights', value: item.flights.toLocaleString() },
      ]}
    />
  );
}

function getRouteBarColor(rate: number) {
  if (rate >= 36) return 'var(--status-cancelled)';
  if (rate >= 25) return 'var(--status-delayed)';
  return 'var(--data-primary)';
}

export default function RouteDelayBar({ data }: { data: any[] }) {
  const [sortBy, setSortBy] = useState<'delay' | 'volume'>('delay');

  const chartData = [...data]
    .sort((a, b) =>
      sortBy === 'delay'
        ? (Number(b.delay_rate) || 0) - (Number(a.delay_rate) || 0)
        : (Number(b.route_flights) || 0) - (Number(a.route_flights) || 0)
    )
    .slice(0, 10)
    .map(d => {
      const rate = Number(d.delay_rate || 0);
      return {
        name: `${d.origin} → ${d.dest}`,
        origin: d.origin,
        dest: d.dest,
        carrier: d.carrier,
        rate,
        cancelRate: Number(d.cancellation_rate || 0),
        avgDelay: Number(d.avg_route_delay || 0),
        flights: Number(d.route_flights || 0),
        rateLabel: `${rate.toFixed(1)}%`,
      };
    });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
        <div className="segmented-control" role="group" aria-label="Route ranking">
          <button
            type="button"
            className={`segmented-btn ${sortBy === 'delay' ? 'active' : ''}`}
            onClick={() => setSortBy('delay')}
          >
            Worst Delay Rate
          </button>
          <button
            type="button"
            className={`segmented-btn ${sortBy === 'volume' ? 'active' : ''}`}
            onClick={() => setSortBy('volume')}
          >
            Busiest Corridors
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={305}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 54, left: 6, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} vertical={true} />
          <XAxis
            type="number"
            domain={[0, (dataMax: number) => Math.ceil((dataMax + 5) / 5) * 5]}
            tickFormatter={(v) => `${v}%`}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          />
          <YAxis
            dataKey="name"
            type="category"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-ink)', fontSize: 12, fontWeight: 600 }}
            width={102}
          />
          <Tooltip cursor={{ fill: 'var(--bg-subtle)', opacity: 0.6 }} content={<CustomRouteTooltip />} />
          <Bar
            dataKey="rate"
            radius={[0, 4, 4, 0]}
            barSize={16}
            isAnimationActive={false}
            background={{ fill: 'var(--bg-subtle)', radius: 4 }}
          >
            {chartData.map((entry, idx) => (
              <Cell key={`cell-${idx}`} fill={getRouteBarColor(entry.rate)} />
            ))}
            <LabelList
              dataKey="rateLabel"
              position="right"
              style={{
                fill: 'var(--text-ink)',
                fontSize: 11,
                fontFamily: 'var(--font-plex-mono), monospace',
                fontWeight: 600,
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
