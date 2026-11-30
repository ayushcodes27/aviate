'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ChartCard from '@/components/ChartCard';
import USFlightMap from '@/components/charts/USFlightMap';
import AirportDelayScatter, { getSeverityColor } from '@/components/charts/AirportDelayScatter';
import BusiestAirportsBar from '@/components/charts/BusiestAirportsBar';
import InspectorDrawer from '@/components/InspectorDrawer';
import { getAirportName } from '@/lib/airports';
import AirportsTable from './AirportsTable';

function getZoneLabel(dep: number, arr: number) {
  if (dep > 0 && arr > 0) return 'Systemic Bottleneck';
  if (dep <= 0 && arr > 0) return 'Destination Congestion';
  if (dep > 0 && arr <= 0) return 'En-Route Recovery';
  return 'Baseline Efficiency';
}

export default function AirportsAnalyticsClient({ airports }: { airports: any[] }) {
  const searchParams = useSearchParams();
  const range = searchParams?.get('range');
  const [highlightedCode, setHighlightedCode] = useState<string | null>(null);
  const [inspectedAirport, setInspectedAirport] = useState<any | null>(null);

  const buildAirportFilterHref = (code: string) => {
    const p = new URLSearchParams();
    if (range && range !== 'all') p.set('range', range);
    p.set('airport', code);
    return `/airports?${p.toString()}`;
  };

  const buildRoutesOriginHref = (code: string) => {
    const p = new URLSearchParams();
    if (range && range !== 'all') p.set('range', range);
    p.set('origin', code);
    return `/routes?${p.toString()}`;
  };

  const depDelay = Number(inspectedAirport?.avg_departure_delay || 0);
  const arrDelay = Number(inspectedAirport?.avg_arrival_delay || 0);
  const netDelay = depDelay + arrDelay;

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
        <ChartCard
          title="US hub delay map"
          subtitle="Hover any hub to cross-highlight across charts, zoom by region, or click to inspect."
        >
          <Suspense fallback={<div style={{ height: 420 }} />}>
            <USFlightMap
              mode="airports"
              airports={airports}
              highlightedCode={highlightedCode}
              onHoverAirport={setHighlightedCode}
              onSelectAirport={setInspectedAirport}
            />
          </Suspense>
        </ChartCard>

        <ChartCard
          title="Departure vs arrival delay"
          subtitle="Operational matrix highlighting airport efficiency, delay accumulation, and en-route recovery."
        >
          <AirportDelayScatter
            data={airports}
            highlightedCode={highlightedCode}
            onHoverAirport={setHighlightedCode}
            onSelectAirport={setInspectedAirport}
          />
        </ChartCard>

        <ChartCard
          title="Busiest airports by volume"
          subtitle="Total flight departures and arrivals across primary hubs."
        >
          <BusiestAirportsBar
            data={airports}
            highlightedCode={highlightedCode}
            onHoverAirport={setHighlightedCode}
            onSelectAirport={setInspectedAirport}
          />
        </ChartCard>
      </div>

      <AirportsTable data={airports} onInspect={setInspectedAirport} />

      <InspectorDrawer
        open={Boolean(inspectedAirport)}
        onClose={() => setInspectedAirport(null)}
        badge={inspectedAirport ? getZoneLabel(depDelay, arrDelay) : undefined}
        title={inspectedAirport?.airport_code || ''}
        subtitle={inspectedAirport ? getAirportName(inspectedAirport.airport_code) : undefined}
        metrics={
          inspectedAirport
            ? [
                {
                  label: 'Total flights',
                  value: Number(inspectedAirport.total_flights || 0).toLocaleString(),
                },
                {
                  label: 'Net delay (dep + arr)',
                  value: `${netDelay > 0 ? '+' : ''}${netDelay.toFixed(1)} min`,
                  color: getSeverityColor(depDelay, arrDelay),
                },
                {
                  label: 'Avg departure delay',
                  value: `${depDelay > 0 ? '+' : ''}${depDelay.toFixed(1)} min`,
                },
                {
                  label: 'Avg arrival delay',
                  value: `${arrDelay > 0 ? '+' : ''}${arrDelay.toFixed(1)} min`,
                },
                {
                  label: 'Departures / Arrivals',
                  value: `${Number(inspectedAirport.total_departures || 0).toLocaleString()} / ${Number(inspectedAirport.total_arrivals || 0).toLocaleString()}`,
                },
                {
                  label: 'Total cancellations',
                  value: Number(inspectedAirport.total_cancellations || 0).toLocaleString(),
                  color: 'var(--status-cancelled)',
                },
              ]
            : []
        }
        actions={
          inspectedAirport
            ? [
                {
                  label: `View outbound routes from ${inspectedAirport.airport_code}`,
                  href: buildRoutesOriginHref(inspectedAirport.airport_code),
                  primary: true,
                },
                {
                  label: `Isolate ${inspectedAirport.airport_code} on Airports page`,
                  href: buildAirportFilterHref(inspectedAirport.airport_code),
                },
              ]
            : []
        }
      />
    </>
  );
}
