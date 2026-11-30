'use client';

import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { shortenCarrierName } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

const SERIES_COLORS = ['#0EA5E9', '#F59E0B', '#10B981', '#EC4899'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type MetricKey = 'ontime' | 'avg_delay' | 'cancel';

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

function CustomComparisonTooltip({ active, payload, label, metric }: any) {
  if (!active || !payload?.length) return null;
  const rows = payload.map((p: any) => ({
    label: shortenCarrierName(p.name),
    value:
      metric === 'avg_delay'
        ? `${Number(p.value || 0).toFixed(1)} min`
        : `${Number(p.value || 0).toFixed(1)}%`,
    color: p.stroke,
    bold: true,
  }));
  return <ChartTooltipCard title={label} rows={rows} />;
}

export default function CarrierComparisonChart({
  monthlyData,
  carriers,
}: {
  monthlyData: any[];
  carriers: any[];
}) {
  const [metric, setMetric] = useState<MetricKey>('ontime');

  const topByVolume = useMemo(
    () =>
      [...carriers]
        .sort((a, b) => Number(b.total_flights || 0) - Number(a.total_flights || 0))
        .slice(0, 12)
        .map(c => c.carrier as string),
    [carriers]
  );

  const [selectedCarriers, setSelectedCarriers] = useState<string[]>(() => topByVolume.slice(0, 3));

  const activeCarriers = useMemo(() => {
    const valid = selectedCarriers.filter(c => topByVolume.includes(c));
    return valid.length > 0 ? valid : topByVolume.slice(0, 3);
  }, [selectedCarriers, topByVolume]);

  const chartData = useMemo(() => {
    const monthMap = new Map<string, any>();
    monthlyData.forEach(row => {
      if (!row.flight_month || !activeCarriers.includes(row.carrier)) return;
      const month = String(row.flight_month).slice(0, 7);
      if (!monthMap.has(month)) monthMap.set(month, { month });
      const entry = monthMap.get(month);

      const total = Number(row.total_flights || 0);
      const delayed = Number(row.delayed_flights || 0);
      const cancelled = Number(row.cancelled_flights || 0);

      let val = 0;
      if (metric === 'ontime') {
        val = total > 0 ? ((total - delayed - cancelled) / total) * 100 : 0;
      } else if (metric === 'cancel') {
        val = total > 0 ? (cancelled / total) * 100 : 0;
      } else {
        val = Number(row.avg_delay_minutes || 0);
      }
      entry[row.carrier] = Number(val.toFixed(2));
    });

    return Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [monthlyData, activeCarriers, metric]);

  const toggleCarrier = (carrier: string) => {
    setSelectedCarriers(prev => {
      if (prev.includes(carrier)) {
        if (prev.length === 1) return prev;
        return prev.filter(c => c !== carrier);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), carrier];
      }
      return [...prev, carrier];
    });
  };

  if (topByVolume.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
        No monthly carrier records available for comparison.
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        {/* Carrier Selector Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
          {topByVolume.map(carrier => {
            const idx = activeCarriers.indexOf(carrier);
            const isSelected = idx !== -1;
            const color = isSelected ? SERIES_COLORS[idx % SERIES_COLORS.length] : 'var(--text-subtle)';
            return (
              <button
                key={carrier}
                type="button"
                onClick={() => toggleCarrier(carrier)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: isSelected ? 600 : 500,
                  border: `1px solid ${isSelected ? color : 'var(--border-hairline)'}`,
                  backgroundColor: isSelected ? 'var(--bg-panel)' : 'var(--bg-subtle)',
                  color: isSelected ? 'var(--text-ink)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: color }} />
                {shortenCarrierName(carrier)}
              </button>
            );
          })}
        </div>

        {/* Metric Toggle */}
        <div className="segmented-control" role="group" aria-label="Comparison metric">
          <button
            type="button"
            className={`segmented-btn ${metric === 'ontime' ? 'active' : ''}`}
            onClick={() => setMetric('ontime')}
          >
            On-Time %
          </button>
          <button
            type="button"
            className={`segmented-btn ${metric === 'avg_delay' ? 'active' : ''}`}
            onClick={() => setMetric('avg_delay')}
          >
            Avg Delay
          </button>
          <button
            type="button"
            className={`segmented-btn ${metric === 'cancel' ? 'active' : ''}`}
            onClick={() => setMetric('cancel')}
          >
            Cancel Rate %
          </button>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={295}>
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 6, bottom: 18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11, angle: -32, textAnchor: 'end' }}
            tickMargin={8}
            minTickGap={22}
            tickFormatter={formatMonthTick}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            domain={metric === 'ontime' ? ['auto', 100] : [0, 'auto']}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickFormatter={v => (metric === 'avg_delay' ? `${Number(v).toFixed(0)}m` : `${Number(v).toFixed(0)}%`)}
          />
          <Tooltip content={<CustomComparisonTooltip metric={metric} />} />
          {activeCarriers.map((carrier, idx) => (
            <Line
              key={carrier}
              type="monotone"
              dataKey={carrier}
              name={carrier}
              stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
              strokeWidth={2.25}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 4.5, stroke: 'var(--bg-panel)', strokeWidth: 2 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
