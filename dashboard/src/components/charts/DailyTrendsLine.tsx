'use client';

import { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Brush,
} from 'recharts';
import { ChartTooltipCard } from './ChartTooltip';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDateTick(val: string) {
  if (!val || typeof val !== 'string') return val;
  const parts = val.split('-');
  if (parts.length >= 2) {
    const year = parts[0].slice(2);
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${MONTHS_SHORT[monthIndex] || ''} '${year}`;
  }
  return val;
}

function CustomDailyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <ChartTooltipCard
      title={label}
      subtitle={`${Number(item.total_flights || 0).toLocaleString()} flights`}
      rows={[
        { label: 'Delay rate (day)', value: `${item.delay_rate.toFixed(1)}%`, color: 'var(--status-delayed)', bold: true },
        { label: 'Delay rate (14d avg)', value: `${item.delay_ma.toFixed(1)}%` },
        { label: 'Cancel rate (day)', value: `${item.cancel_rate.toFixed(1)}%`, color: 'var(--status-cancelled)', bold: true },
        { label: 'Cancel rate (14d avg)', value: `${item.cancel_ma.toFixed(1)}%` },
      ]}
    />
  );
}

export default function DailyTrendsLine({ data }: { data: any[] }) {
  const [smoothing, setSmoothing] = useState<'ma' | 'raw'>('ma');

  const chartData = useMemo(() => {
    const asc = [...data]
      .sort((a, b) => String(a.flight_date || '').localeCompare(String(b.flight_date || '')))
      .map(row => ({
        ...row,
        date: row.flight_date,
        delay_rate: row.total_flights > 0 ? (row.total_delayed_flights / row.total_flights) * 100 : 0,
        cancel_rate: row.total_flights > 0 ? (row.total_cancelled_flights / row.total_flights) * 100 : 0,
      }));

    // 14-day trailing rolling average
    const window = 14;
    let delaySum = 0;
    let cancelSum = 0;
    return asc.map((item, idx) => {
      delaySum += item.delay_rate;
      cancelSum += item.cancel_rate;
      if (idx >= window) {
        delaySum -= asc[idx - window].delay_rate;
        cancelSum -= asc[idx - window].cancel_rate;
      }
      const denom = Math.min(idx + 1, window);
      return {
        ...item,
        delay_ma: delaySum / denom,
        cancel_ma: cancelSum / denom,
      };
    });
  }, [data]);

  const covidDate =
    chartData.find(d => d.date && d.date.startsWith('2020-03-15'))?.date ||
    chartData.find(d => d.date && d.date.startsWith('2020-03'))?.date;
  const stormDate = chartData.find(d => d.date && d.date.startsWith('2022-12-23'))?.date;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 12, height: 2.5, backgroundColor: 'var(--status-delayed)', borderRadius: 2 }} />
            Delay rate
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 12, height: 2.5, backgroundColor: 'var(--status-cancelled)', borderRadius: 2 }} />
            Cancellation rate
          </span>
        </div>

        <div className="segmented-control" role="group" aria-label="Smoothing">
          <button
            type="button"
            className={`segmented-btn ${smoothing === 'ma' ? 'active' : ''}`}
            onClick={() => setSmoothing('ma')}
          >
            14-Day Smoothed
          </button>
          <button
            type="button"
            className={`segmented-btn ${smoothing === 'raw' ? 'active' : ''}`}
            onClick={() => setSmoothing('raw')}
          >
            Raw Daily
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={335}>
        <LineChart data={chartData} margin={{ top: 18, right: 24, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickMargin={8}
            minTickGap={40}
            tickFormatter={formatDateTick}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={(value) => `${Number(value).toFixed(0)}%`}
          />
          <Tooltip content={<CustomDailyTooltip />} />

          {covidDate && (
            <ReferenceLine
              x={covidDate}
              stroke="var(--text-subtle)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              label={{ value: "Mar '20: COVID-19", position: 'insideTopLeft', fill: 'var(--text-ink)', fontSize: 11, fontWeight: 600, offset: 8 }}
            />
          )}
          {stormDate && (
            <ReferenceLine
              x={stormDate}
              stroke="var(--text-subtle)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
              label={{ value: "Dec '22: Storm Elliott", position: 'insideTopLeft', fill: 'var(--text-ink)', fontSize: 11, fontWeight: 600, offset: 8 }}
            />
          )}

          {smoothing === 'ma' ? (
            <>
              <Line
                type="monotone"
                dataKey="delay_rate"
                stroke="var(--status-delayed)"
                strokeWidth={1}
                strokeOpacity={0.22}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="cancel_rate"
                stroke="var(--status-cancelled)"
                strokeWidth={1}
                strokeOpacity={0.22}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="delay_ma"
                name="Delay rate (14d avg)"
                stroke="var(--status-delayed)"
                strokeWidth={2.25}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 4.5, fill: 'var(--status-delayed)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="cancel_ma"
                name="Cancel rate (14d avg)"
                stroke="var(--status-cancelled)"
                strokeWidth={2.25}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 4.5, fill: 'var(--status-cancelled)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
              />
            </>
          ) : (
            <>
              <Line
                type="monotone"
                dataKey="delay_rate"
                name="Delay rate"
                stroke="var(--status-delayed)"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 4.5, fill: 'var(--status-delayed)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="cancel_rate"
                name="Cancellation rate"
                stroke="var(--status-cancelled)"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
                activeDot={{ r: 4.5, fill: 'var(--status-cancelled)', stroke: 'var(--bg-panel)', strokeWidth: 2 }}
              />
            </>
          )}

          {chartData.length > 30 && (
            <Brush
              dataKey="date"
              height={24}
              stroke="var(--border-strong)"
              fill="var(--bg-subtle)"
              travellerWidth={8}
              tickFormatter={formatDateTick}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
