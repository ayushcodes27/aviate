'use client';

import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { shortenCarrierName } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

function CustomGroupedTooltip({ active, payload, mode }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <ChartTooltipCard
      title={item.fullName}
      subtitle={`${Number(item.total || 0).toLocaleString()} total flights`}
      rows={[
        {
          label: 'Delayed',
          value: mode === 'rate'
            ? `${item.delayRate.toFixed(1)}% (${item.delayedCount.toLocaleString()})`
            : `${item.delayedCount.toLocaleString()} (${item.delayRate.toFixed(1)}%)`,
          color: 'var(--status-delayed)',
          bold: true,
        },
        {
          label: 'Cancelled',
          value: mode === 'rate'
            ? `${item.cancelRate.toFixed(1)}% (${item.cancelledCount.toLocaleString()})`
            : `${item.cancelledCount.toLocaleString()} (${item.cancelRate.toFixed(1)}%)`,
          color: 'var(--status-cancelled)',
          bold: true,
        },
      ]}
    />
  );
}

export default function DelayVsCancelGroupedBar({ data }: { data: any[] }) {
  const [mode, setMode] = useState<'count' | 'rate'>('count');

  const chartData = [...data]
    .sort((a, b) => (Number(b.total_flights) || 0) - (Number(a.total_flights) || 0))
    .slice(0, 10)
    .map(d => {
      const total = Number(d.total_flights || 0);
      const delayedCount = Number(d.delayed_flights || 0);
      const cancelledCount = Number(d.cancelled_flights || 0);
      const delayRate = total > 0 ? (delayedCount / total) * 100 : 0;
      const cancelRate = total > 0 ? (cancelledCount / total) * 100 : 0;
      return {
        carrier: shortenCarrierName(d.carrier),
        fullName: d.carrier,
        total,
        delayedCount,
        cancelledCount,
        delayRate,
        cancelRate,
        delayed: mode === 'count' ? delayedCount : Number(delayRate.toFixed(2)),
        cancelled: mode === 'count' ? cancelledCount : Number(cancelRate.toFixed(2)),
      };
    });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.375rem' }}>
        <div className="segmented-control" role="group" aria-label="Display unit">
          <button
            type="button"
            className={`segmented-btn ${mode === 'count' ? 'active' : ''}`}
            onClick={() => setMode('count')}
          >
            Flight Count
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'rate' ? 'active' : ''}`}
            onClick={() => setMode('rate')}
          >
            % Share
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 26 }}>
          <defs>
            <linearGradient id="delayedBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--status-delayed)" stopOpacity={1} />
              <stop offset="100%" stopColor="var(--status-delayed)" stopOpacity={0.75} />
            </linearGradient>
            <linearGradient id="cancelledBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--status-cancelled)" stopOpacity={1} />
              <stop offset="100%" stopColor="var(--status-cancelled)" stopOpacity={0.75} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="carrier"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11, angle: -25, textAnchor: 'end' }}
            tickMargin={8}
            interval={0}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={(value) =>
              mode === 'rate'
                ? `${Number(value).toFixed(0)}%`
                : new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)
            }
          />
          <Tooltip
            cursor={{ fill: 'var(--bg-subtle)', opacity: 0.6 }}
            content={<CustomGroupedTooltip mode={mode} />}
          />
          <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: '6px', fontSize: '12px' }} />
          <Bar dataKey="delayed" name="Delayed" fill="url(#delayedBarGrad)" radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} />
          <Bar dataKey="cancelled" name="Cancelled" fill="url(#cancelledBarGrad)" radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
