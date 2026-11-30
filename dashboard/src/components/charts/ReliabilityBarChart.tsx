'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import { shortenCarrierName } from '@/lib/airports';
import { ChartTooltipCard } from './ChartTooltip';

function CustomReliabilityTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <ChartTooltipCard
      title={item.carrier}
      subtitle={`Rank #${item.rank} overall`}
      rows={[
        {
          label: 'Reliability score',
          value: `${Number(item.reliability_score).toFixed(1)}%`,
          color: item.rank === 1 ? 'var(--status-ontime)' : 'var(--data-primary)',
          bold: true,
        },
        { label: 'Total flights', value: Number(item.total_flights || 0).toLocaleString() },
        { label: 'Avg arrival delay', value: `${Number(item.avg_delay_minutes || 0).toFixed(1)} min` },
      ]}
    />
  );
}

export default function ReliabilityBarChart({ data }: { data: any[] }) {
  const chartData = [...data]
    .sort((a, b) => b.reliability_score - a.reliability_score)
    .slice(0, 10)
    .map((d, index) => ({
      ...d,
      rank: index + 1,
      shortName: shortenCarrierName(d.carrier),
      scoreLabel: `${Number(d.reliability_score).toFixed(1)}%`,
    }));

  const minScore = chartData.length > 0 ? Math.min(...chartData.map(d => d.reliability_score)) : 0;
  const maxScore = chartData.length > 0 ? Math.max(...chartData.map(d => d.reliability_score)) : 100;

  return (
    <ResponsiveContainer width="100%" height={310}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 6, right: 48, left: 4, bottom: 6 }}>
        <defs>
          <linearGradient id="reliabilityGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--data-primary)" stopOpacity={0.78} />
            <stop offset="100%" stopColor="var(--data-primary)" stopOpacity={1} />
          </linearGradient>
          <linearGradient id="reliabilityLeaderGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--status-ontime)" stopOpacity={0.82} />
            <stop offset="100%" stopColor="var(--status-ontime)" stopOpacity={1} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} vertical={true} />
        <XAxis
          type="number"
          domain={[Math.max(0, Math.floor(minScore - 3)), Math.min(100, Math.ceil(maxScore + 1))]}
          tickFormatter={(value) => `${value}%`}
          axisLine={false}
          tickLine={false}
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
        />
        <YAxis
          type="category"
          dataKey="shortName"
          axisLine={false}
          tickLine={false}
          tick={{ fill: 'var(--text-ink)', fontSize: 12, fontWeight: 500 }}
          width={98}
        />
        <Tooltip cursor={{ fill: 'var(--bg-subtle)', opacity: 0.6 }} content={<CustomReliabilityTooltip />} />
        <Bar
          dataKey="reliability_score"
          radius={[0, 4, 4, 0]}
          barSize={16}
          isAnimationActive={false}
          background={{ fill: 'var(--bg-subtle)', radius: 4 }}
        >
          {chartData.map((entry, idx) => (
            <Cell
              key={`cell-${idx}`}
              fill={idx === 0 ? 'url(#reliabilityLeaderGrad)' : 'url(#reliabilityGrad)'}
            />
          ))}
          <LabelList
            dataKey="scoreLabel"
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
  );
}
