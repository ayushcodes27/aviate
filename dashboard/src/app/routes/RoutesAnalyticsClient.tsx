'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ChartCard from '@/components/ChartCard';
import USFlightMap from '@/components/charts/USFlightMap';
import RouteDelayBar from '@/components/charts/RouteDelayBar';
import InspectorDrawer from '@/components/InspectorDrawer';
import { getAirportCity } from '@/lib/airports';
import RoutesTable from './RoutesTable';

export default function RoutesAnalyticsClient({ routes }: { routes: any[] }) {
  const searchParams = useSearchParams();
  const range = searchParams?.get('range');
  const [inspectedRoute, setInspectedRoute] = useState<any | null>(null);

  const buildAirportHref = (code: string) => {
    const p = new URLSearchParams();
    if (range && range !== 'all') p.set('range', range);
    p.set('airport', code);
    return `/airports?${p.toString()}`;
  };

  const delayRate = Number(inspectedRoute?.delay_rate || 0);

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <ChartCard
          title="US flight corridor map"
          subtitle="Animated flight arcs show corridor direction and delay severity — zoom by region or click any arc to inspect."
        >
          <Suspense fallback={<div style={{ height: 420 }} />}>
            <USFlightMap mode="routes" routes={routes} onSelectRoute={setInspectedRoute} />
          </Suspense>
        </ChartCard>

        <ChartCard
          title="Corridor delay rankings"
          subtitle="Compare the worst-performing corridors by delay rate or the busiest routes by volume."
        >
          <RouteDelayBar data={routes} />
        </ChartCard>
      </div>

      <RoutesTable data={routes} onInspect={setInspectedRoute} />

      <InspectorDrawer
        open={Boolean(inspectedRoute)}
        onClose={() => setInspectedRoute(null)}
        badge="Flight Corridor"
        title={inspectedRoute ? `${inspectedRoute.origin} → ${inspectedRoute.dest}` : ''}
        subtitle={
          inspectedRoute
            ? `${getAirportCity(inspectedRoute.origin) || inspectedRoute.origin} to ${getAirportCity(inspectedRoute.dest) || inspectedRoute.dest}`
            : undefined
        }
        metrics={
          inspectedRoute
            ? [
                {
                  label: 'Delay rate',
                  value: `${delayRate.toFixed(1)}%`,
                  color: delayRate >= 30 ? 'var(--status-cancelled)' : delayRate >= 20 ? 'var(--status-delayed)' : 'var(--status-ontime)',
                },
                {
                  label: 'Cancellation rate',
                  value: `${Number(inspectedRoute.cancellation_rate || 0).toFixed(1)}%`,
                  color: Number(inspectedRoute.cancellation_rate || 0) >= 5 ? 'var(--status-cancelled)' : undefined,
                },
                {
                  label: 'Total corridor flights',
                  value: Number(inspectedRoute.route_flights || 0).toLocaleString(),
                },
                {
                  label: 'Avg route delay',
                  value: `${Number(inspectedRoute.avg_route_delay || 0).toFixed(1)} min`,
                },
              ]
            : []
        }
        actions={
          inspectedRoute
            ? [
                {
                  label: `Inspect origin hub (${inspectedRoute.origin})`,
                  href: buildAirportHref(inspectedRoute.origin),
                  primary: true,
                },
                {
                  label: `Inspect destination hub (${inspectedRoute.dest})`,
                  href: buildAirportHref(inspectedRoute.dest),
                },
              ]
            : []
        }
      />
    </>
  );
}
