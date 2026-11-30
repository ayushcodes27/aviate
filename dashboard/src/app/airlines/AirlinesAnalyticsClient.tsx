'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ChartCard from '@/components/ChartCard';
import ReliabilityBarChart from '@/components/charts/ReliabilityBarChart';
import DelayVsCancelGroupedBar from '@/components/charts/DelayVsCancelGroupedBar';
import CarrierComparisonChart from '@/components/charts/CarrierComparisonChart';
import InspectorDrawer from '@/components/InspectorDrawer';
import AirlinesTable from './AirlinesTable';

export default function AirlinesAnalyticsClient({
  airlines,
  monthlyData,
}: {
  airlines: any[];
  monthlyData: any[];
}) {
  const searchParams = useSearchParams();
  const range = searchParams?.get('range');
  const [inspectedCarrier, setInspectedCarrier] = useState<any | null>(null);

  const carrierSpark = useMemo(() => {
    if (!inspectedCarrier) return [];
    return monthlyData
      .filter(r => r.carrier === inspectedCarrier.carrier && r.flight_month)
      .sort((a, b) => String(a.flight_month).localeCompare(String(b.flight_month)))
      .map(r => {
        const f = Number(r.total_flights || 0);
        const d = Number(r.delayed_flights || 0);
        const c = Number(r.cancelled_flights || 0);
        return {
          month: String(r.flight_month).slice(0, 7),
          rate: f > 0 ? ((f - d - c) / f) * 100 : 0,
        };
      });
  }, [inspectedCarrier, monthlyData]);

  const buildRoutesHref = (carrier: string) => {
    const p = new URLSearchParams();
    if (range && range !== 'all') p.set('range', range);
    p.set('carrier', carrier);
    return `/routes?${p.toString()}`;
  };

  const renderSparkSvg = () => {
    if (carrierSpark.length < 2) return null;
    const w = 360;
    const h = 72;
    const vals = carrierSpark.map(d => d.rate);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const pts = vals.map((v, i) => [
      4 + (i / (vals.length - 1)) * (w - 8),
      8 + (1 - (v - min) / span) * (h - 16),
    ]);
    const path = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const area = `${path} L ${pts[pts.length - 1][0].toFixed(1)} ${h} L ${pts[0][0].toFixed(1)} ${h} Z`;

    return (
      <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
          <span>Monthly on-time trend</span>
          <span style={{ fontFamily: 'var(--font-plex-mono), monospace' }}>
            {min.toFixed(1)}% – {max.toFixed(1)}%
          </span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 68, display: 'block' }}>
          <path d={area} fill="var(--data-primary)" fillOpacity={0.14} />
          <path d={path} fill="none" stroke="var(--data-primary)" strokeWidth={2} strokeLinecap="round" />
        </svg>
      </div>
    );
  };

  return (
    <>
      <div className="grid grid-cols-2" style={{ marginBottom: '1.5rem' }}>
        <ChartCard
          title="Reliability scores (top 10)"
          subtitle="Percentage of scheduled flights arriving on time without cancellation."
        >
          <ReliabilityBarChart data={airlines} />
        </ChartCard>

        <ChartCard
          title="Delays vs cancellations"
          subtitle="Toggle between total disrupted flight count and % share across top carriers."
        >
          <DelayVsCancelGroupedBar data={airlines} />
        </ChartCard>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <ChartCard
          title="Head-to-head carrier comparison"
          subtitle="Select up to 4 carriers to compare monthly on-time, delay, and cancellation trajectories."
        >
          <CarrierComparisonChart monthlyData={monthlyData} carriers={airlines} />
        </ChartCard>
      </div>

      <AirlinesTable data={airlines} onInspect={setInspectedCarrier} />

      <InspectorDrawer
        open={Boolean(inspectedCarrier)}
        onClose={() => setInspectedCarrier(null)}
        badge={inspectedCarrier?.rank ? `Rank #${inspectedCarrier.rank}` : 'Carrier'}
        title={inspectedCarrier?.carrier || ''}
        subtitle="Carrier operational reliability summary"
        metrics={
          inspectedCarrier
            ? [
                {
                  label: 'Reliability score',
                  value: `${Number(inspectedCarrier.reliability_score || 0).toFixed(1)}%`,
                  color: inspectedCarrier.reliability_score >= 84 ? 'var(--status-ontime)' : 'var(--status-delayed)',
                },
                {
                  label: 'Total flights',
                  value: Number(inspectedCarrier.total_flights || 0).toLocaleString(),
                },
                {
                  label: 'Delayed flights',
                  value: Number(inspectedCarrier.delayed_flights || 0).toLocaleString(),
                  color: 'var(--status-delayed)',
                },
                {
                  label: 'Cancellation rate',
                  value: `${Number(inspectedCarrier.cancellation_rate || 0).toFixed(1)}%`,
                  color: 'var(--status-cancelled)',
                },
                {
                  label: 'Avg arrival delay',
                  value: `${Number(inspectedCarrier.avg_delay_minutes || 0).toFixed(1)} min`,
                },
                {
                  label: 'Diverted flights',
                  value: Number(inspectedCarrier.diverted_flights || 0).toLocaleString(),
                },
              ]
            : []
        }
        actions={
          inspectedCarrier
            ? [
                {
                  label: `Inspect ${inspectedCarrier.carrier} routes`,
                  href: buildRoutesHref(inspectedCarrier.carrier),
                  primary: true,
                },
              ]
            : []
        }
      >
        {renderSparkSvg()}
      </InspectorDrawer>
    </>
  );
}
