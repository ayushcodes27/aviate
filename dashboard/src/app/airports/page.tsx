import { Suspense } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import DataStatusBanner from '@/components/DataStatusBanner';
import AirportsAnalyticsClient from './AirportsAnalyticsClient';

export default async function Airports({ searchParams }: { searchParams: Promise<{ range?: string; airport?: string }> }) {
  const params = await searchParams;
  const range = params?.range || 'all';
  const airport = params?.airport;
  let airports: any[] = [];
  let fetchFailed = false;

  try {
    let query = supabase.from('mart_airport_performance').select('*');
    if (range !== 'all') {
      query = query.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
    }
    if (airport) {
      query = query.eq('airport_code', airport);
    }
    const { data, error } = await query;
    if (error) {
      fetchFailed = true;
    }
    if (data) {
      const agg = new Map<string, any>();
      data.forEach(row => {
        if (!agg.has(row.airport_code)) {
          agg.set(row.airport_code, {
            airport_code: row.airport_code,
            total_departures: 0,
            total_arrivals: 0,
            avg_departure_delay: 0,
            avg_arrival_delay: 0,
            total_cancellations: 0,
          });
        }
        const curr = agg.get(row.airport_code);
        const total_dep = Number(row.total_departures || 0);
        const total_arr = Number(row.total_arrivals || 0);

        curr.avg_departure_delay += Number(row.avg_departure_delay || 0) * total_dep;
        curr.avg_arrival_delay += Number(row.avg_arrival_delay || 0) * total_arr;
        curr.total_departures += total_dep;
        curr.total_arrivals += total_arr;
        curr.total_cancellations += Number(row.total_cancellations || 0);
      });
      airports = Array.from(agg.values())
        .map(row => {
          row.avg_departure_delay = row.total_departures > 0 ? row.avg_departure_delay / row.total_departures : 0;
          row.avg_arrival_delay = row.total_arrivals > 0 ? row.avg_arrival_delay / row.total_arrivals : 0;
          row.total_flights = row.total_departures + row.total_arrivals;
          return row;
        })
        .sort((a, b) => b.total_flights - a.total_flights);
    }
  } catch (err) {
    fetchFailed = true;
    console.error("Supabase fetch error:", err);
  }

  const clearFilterHref = range !== 'all' ? `/airports?range=${range}` : `/airports`;

  return (
    <div className="container animate-fade-in">
      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <h1>Airport Operations</h1>
            {airport && (
              <Link
                href={clearFilterHref}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  padding: '0.2rem 0.6rem',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                  fontFamily: 'var(--font-plex-mono), monospace',
                  fontWeight: 600,
                  color: 'var(--data-primary)',
                  backgroundColor: 'var(--data-primary-soft)',
                }}
              >
                {airport} <span style={{ color: 'var(--text-muted)' }}>&times;</span>
              </Link>
            )}
          </div>
          <p>
            Departure and arrival volume and average delay offsets across US airports.
          </p>
        </div>
      </div>

      <DataStatusBanner
        isOffline={fetchFailed}
        isEmpty={!fetchFailed && airports.length === 0}
        resetHref={airport || range !== 'all' ? '/airports' : undefined}
      />

      <Suspense fallback={null}>
        <AirportsAnalyticsClient airports={airports} />
      </Suspense>
    </div>
  );
}
