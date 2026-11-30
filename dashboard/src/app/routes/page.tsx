import { Suspense } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import DataStatusBanner from '@/components/DataStatusBanner';
import RoutesAnalyticsClient from './RoutesAnalyticsClient';

export default async function Routes({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; carrier?: string; origin?: string }>;
}) {
  const params = await searchParams;
  const range = params?.range || 'all';
  const carrier = params?.carrier;
  const origin = params?.origin;
  let routes: any[] = [];
  let fetchFailed = false;

  try {
    let query = supabase
      .from('mart_route_reliability')
      .select('*')
      .order('route_flights', { ascending: false })
      .limit(3000);

    if (range !== 'all') {
      query = query.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
    }
    if (carrier) {
      query = query.eq('carrier', carrier);
    }
    if (origin) {
      query = query.eq('origin', origin);
    }

    const { data, error } = await query;
    if (error) {
      fetchFailed = true;
      console.error("Supabase route error:", error);
    }
    if (data && data.length > 0) {
      const agg = new Map<string, any>();
      data.forEach(row => {
        const key = `${row.origin}-${row.dest}`;
        if (!agg.has(key)) {
          agg.set(key, {
            origin: row.origin,
            dest: row.dest,
            carrier: row.carrier,
            route_flights: 0,
            delay_rate: 0,
            cancellation_rate: 0,
            avg_route_delay: 0,
          });
        }
        const curr = agg.get(key);
        const flights = Number(row.route_flights || row.total_flights || 0);

        curr.delay_rate += Number(row.delay_rate || 0) * flights;
        curr.cancellation_rate += Number(row.cancellation_rate || 0) * flights;
        curr.avg_route_delay += Number(row.avg_route_delay || 0) * flights;
        curr.route_flights += flights;
      });
      routes = Array.from(agg.values())
        .filter(row => row.route_flights > 0)
        .map(row => {
          row.delay_rate = row.route_flights > 0 ? row.delay_rate / row.route_flights : 0;
          row.cancellation_rate = row.route_flights > 0 ? row.cancellation_rate / row.route_flights : 0;
          row.avg_route_delay = row.route_flights > 0 ? row.avg_route_delay / row.route_flights : 0;
          return row;
        })
        .sort((a, b) => b.delay_rate - a.delay_rate);
    }
  } catch (err) {
    fetchFailed = true;
    console.error("Supabase fetch error:", err);
  }

  const buildClearHref = (omit: 'carrier' | 'origin') => {
    const q = new URLSearchParams();
    if (range !== 'all') q.set('range', range);
    if (omit !== 'carrier' && carrier) q.set('carrier', carrier);
    if (omit !== 'origin' && origin) q.set('origin', origin);
    const qs = q.toString();
    return qs ? `/routes?${qs}` : `/routes`;
  };

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
            <h1>Route Performance</h1>
            {carrier && (
              <Link
                href={buildClearHref('carrier')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  padding: '0.2rem 0.6rem',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                  fontWeight: 500,
                  color: 'var(--data-primary)',
                  backgroundColor: 'var(--data-primary-soft)',
                }}
              >
                {carrier} <span style={{ color: 'var(--text-muted)' }}>&times;</span>
              </Link>
            )}
            {origin && (
              <Link
                href={buildClearHref('origin')}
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
                Origin: {origin} <span style={{ color: 'var(--text-muted)' }}>&times;</span>
              </Link>
            )}
          </div>
          <p>Origin-to-destination flight corridor reliability and delay rankings.</p>
        </div>
      </div>

      <DataStatusBanner
        isOffline={fetchFailed}
        isEmpty={!fetchFailed && routes.length === 0}
        resetHref={carrier || origin || range !== 'all' ? '/routes' : undefined}
      />

      <Suspense fallback={null}>
        <RoutesAnalyticsClient routes={routes} />
      </Suspense>
    </div>
  );
}
