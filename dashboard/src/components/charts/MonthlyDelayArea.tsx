'use client';

import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { ChartTooltipCard } from './ChartTooltip';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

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

function CustomAreaTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  const rows = payload.map((p: any) => ({
    label: p.name,
    value: new Intl.NumberFormat('en-US').format(Number(p.value || 0)),
    color: p.stroke,
    bold: true,
  }));
  if (item.total > 0) {
    rows.push({
      label: 'Disruption rate',
      value: `${(((item.delayed + item.cancelled) / item.total) * 100).toFixed(1)}%`,
    });
  }
  return <ChartTooltipCard title={formatMonthFull(label)} rows={rows} />;
}

export default function MonthlyDelayArea({ data }: { data: any[] }) {
  const [showDelayed, setShowDelayed] = useState(true);
  const [showCancelled, setShowCancelled] = useState(true);

  const monthlyMap = new Map<string, { month: string; delayed: number; cancelled: number; total: number }>();

  data.forEach(row => {
    if (!row.flight_date) return;
    const month = row.flight_date.substring(0, 7);
    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, { month, delayed: 0, cancelled: 0, total: 0 });
    }
    const entry = monthlyMap.get(month)!;
    entry.delayed += Number(row.total_delayed_flights || 0);
    entry.cancelled += Number(row.total_cancelled_flights || 0);
    entry.total += Number(row.total_flights || 0);
  });

  const chartData = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  const hasCovid = chartData.some(d => d.month === '2020-03');
  const hasAtc = chartData.some(d => d.month === '2022-07');
  const hasStorm = chartData.some(d => d.month === '2022-12');

  return (
    <div>
      {/* Interactive series filter pills */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <button
          type="button"
          onClick={() => {
            if (showDelayed && !showCancelled) return;
            setShowDelayed(v => !v);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '3px 9px',
            borderRadius: '999px',
            border: '1px solid var(--border-hairline)',
            backgroundColor: showDelayed ? 'var(--pill-delayed-bg)' : 'var(--bg-subtle)',
            color: showDelayed ? 'var(--text-ink)' : 'var(--text-subtle)',
            fontSize: '0.75rem',
            fontWeight: 500,
            cursor: 'pointer',
            opacity: showDelayed ? 1 : 0.6,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--status-delayed)' }} />
          Delayed
        </button>
        <button
          type="button"
          onClick={() => {
            if (showCancelled && !showDelayed) return;
            setShowCancelled(v => !v);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '3px 9px',
            borderRadius: '999px',
            border: '1px solid var(--border-hairline)',
            backgroundColor: showCancelled ? 'var(--pill-cancelled-bg)' : 'var(--bg-subtle)',
            color: showCancelled ? 'var(--text-ink)' : 'var(--text-subtle)',
            fontSize: '0.75rem',
            fontWeight: 500,
            cursor: 'pointer',
            opacity: showCancelled ? 1 : 0.6,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--status-cancelled)' }} />
          Cancelled
        </button>
      </div>

      <ResponsiveContainer width="100%" height={285}>
        <AreaChart data={chartData} margin={{ top: 14, right: 20, left: 4, bottom: 20 }}>
          <defs>
            <linearGradient id="monthlyDelayedGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--status-delayed)" stopOpacity={0.26} />
              <stop offset="95%" stopColor="var(--status-delayed)" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="monthlyCancelledGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--status-cancelled)" stopOpacity={0.24} />
              <stop offset="95%" stopColor="var(--status-cancelled)" stopOpacity={0.01} />
            </linearGradient>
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
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={(value) => new Intl.NumberFormat('en-US', { notation: 'compact', compactDisplay: 'short' }).format(value)}
          />
          <Tooltip content={<CustomAreaTooltip />} />
          {hasCovid && (
            <ReferenceLine
              x="2020-03"
              stroke="var(--text-subtle)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              label={{ value: "Mar '20: COVID-19", position: 'insideTopLeft', fill: 'var(--text-ink)', fontSize: 10, fontWeight: 600, offset: 6 }}
            />
          )}
          {hasAtc && (
            <ReferenceLine
              x="2022-07"
              stroke="var(--text-subtle)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              label={{ value: "Jul '22: ATC", position: 'insideTopLeft', fill: 'var(--text-ink)', fontSize: 10, fontWeight: 600, offset: 6 }}
            />
          )}
          {hasStorm && (
            <ReferenceLine
              x="2022-12"
              stroke="var(--text-subtle)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              label={{ value: "Dec '22: Storm Elliott", position: 'insideTopLeft', fill: 'var(--text-ink)', fontSize: 10, fontWeight: 600, offset: 6 }}
            />
          )}
          {showDelayed && (
            <Area
              type="monotone"
              dataKey="delayed"
              name="Delayed"
              stroke="var(--status-delayed)"
              fill="url(#monthlyDelayedGrad)"
              strokeWidth={2}
              isAnimationActive={false}
              activeDot={{ r: 4.5, fill: 'var(--status-delayed)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
            />
          )}
          {showCancelled && (
            <Area
              type="monotone"
              dataKey="cancelled"
              name="Cancelled"
              stroke="var(--status-cancelled)"
              fill="url(#monthlyCancelledGrad)"
              strokeWidth={2}
              isAnimationActive={false}
              activeDot={{ r: 4.5, fill: 'var(--status-cancelled)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
