import Link from 'next/link';
import { Award, Building2, AlertTriangle, CalendarClock, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import FlightStatusDonut from '@/components/charts/FlightStatusDonut';
import MonthlyDelayArea from '@/components/charts/MonthlyDelayArea';
import ContextBanner from '@/components/ContextBanner';
import DataStatusBanner from '@/components/DataStatusBanner';
import MetricStrip, { MetricProps } from '@/components/MetricStrip';
import ChartCard from '@/components/ChartCard';
import { getAirportCity, shortenCarrierName } from '@/lib/airports';

export const revalidate = 3600;

function calcMetrics(data: any[]) {
  let totalFlights = 0;
  let totalDelayed = 0;
  let totalCancelled = 0;
  let totalDelayMins = 0;

  data.forEach(row => {
    totalFlights += Number(row.total_flights || 0);
    totalDelayed += Number(row.delayed_flights || 0);
    totalCancelled += Number(row.cancelled_flights || 0);
    totalDelayMins += Number(row.avg_delay_minutes || 0) * Number(row.delayed_flights || 0);
  });

  const onTimeRate = totalFlights > 0 ? ((totalFlights - totalDelayed - totalCancelled) / totalFlights) * 100 : 0;
  const cancelRate = totalFlights > 0 ? (totalCancelled / totalFlights) * 100 : 0;
  const avgDelay = totalDelayed > 0 ? totalDelayMins / totalDelayed : 0;

  return { totalFlights, onTimeRate, cancelRate, avgDelay };
}

export default async function Home({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = (await searchParams)?.range || 'all';
  let trendData: any[] = [];
  let airlineData: any[] = [];
  let priorAirlineData: any[] = [];
  let airportData: any[] = [];
  let routeData: any[] = [];
  let fetchFailed = false;

  try {
    let trendQuery = supabase.from('mart_delay_trends').select('*').order('flight_date', { ascending: true });
    let airlineQuery = supabase.from('mart_airline_performance').select('*');
    let priorAirlineQuery = supabase.from('mart_airline_performance').select('*');
    let airportQuery = supabase.from('mart_airport_performance').select('*');
    let routeQuery = supabase.from('mart_route_reliability').select('*').order('route_flights', { ascending: false }).limit(800);

    if (range !== 'all') {
      trendQuery = trendQuery.gte('flight_date', `${range}-01-01`).lte('flight_date', `${range}-12-31`);
      airlineQuery = airlineQuery.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
      airportQuery = airportQuery.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
      routeQuery = routeQuery.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
      const priorYear = parseInt(range) - 1;
      priorAirlineQuery = priorAirlineQuery.gte('flight_month', `${priorYear}-01-01`).lte('flight_month', `${priorYear}-12-31`);
    } else {
      priorAirlineQuery = priorAirlineQuery.gte('flight_month', '2021-01-01').lte('flight_month', '2021-12-31');
    }

    const [trendRes, airlineRes, priorAirlineRes, airportRes, routeRes] = await Promise.all([
      trendQuery,
      airlineQuery,
      priorAirlineQuery,
      airportQuery,
      routeQuery,
    ]);

    if (trendRes.error || airlineRes.error) fetchFailed = true;
    if (trendRes.data) trendData = trendRes.data;
    if (airlineRes.data) airlineData = airlineRes.data;
    if (priorAirlineRes.data) priorAirlineData = priorAirlineRes.data;
    if (airportRes.data) airportData = airportRes.data;
    if (routeRes.data) routeData = routeRes.data;
  } catch (err) {
    fetchFailed = true;
    console.error("Supabase fetch error:", err);
  }

  const currStats = calcMetrics(airlineData);
  const priorStats = priorAirlineData.length > 0 ? calcMetrics(priorAirlineData) : null;

  // Build monthly sparklines from trendData
  const monthlySparkMap = new Map<string, { f: number; d: number; c: number; delaySum: number; count: number }>();
  trendData.forEach(row => {
    if (!row.flight_date) return;
    const m = String(row.flight_date).slice(0, 7);
    if (!monthlySparkMap.has(m)) {
      monthlySparkMap.set(m, { f: 0, d: 0, c: 0, delaySum: 0, count: 0 });
    }
    const entry = monthlySparkMap.get(m)!;
    entry.f += Number(row.total_flights || 0);
    entry.d += Number(row.total_delayed_flights || 0);
    entry.c += Number(row.total_cancelled_flights || 0);
    entry.delaySum += Number(row.avg_daily_delay || 0);
    entry.count += 1;
  });

  const sortedMonths = Array.from(monthlySparkMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const onTimeSpark = sortedMonths.map(([, v]) => (v.f > 0 ? ((v.f - v.d - v.c) / v.f) * 100 : 0));
  const cancelSpark = sortedMonths.map(([, v]) => (v.f > 0 ? (v.c / v.f) * 100 : 0));
  const delaySpark = sortedMonths.map(([, v]) => (v.count > 0 ? v.delaySum / v.count : 0));

  // Compute Operational Highlights
  const carrierAgg = new Map<string, { f: number; d: number; c: number }>();
  airlineData.forEach(r => {
    const cur = carrierAgg.get(r.carrier) || { f: 0, d: 0, c: 0 };
    cur.f += Number(r.total_flights || 0);
    cur.d += Number(r.delayed_flights || 0);
    cur.c += Number(r.cancelled_flights || 0);
    carrierAgg.set(r.carrier, cur);
  });
  const topCarrier = Array.from(carrierAgg.entries())
    .map(([carrier, v]) => ({
      carrier,
      flights: v.f,
      score: v.f > 0 ? ((v.f - v.d - v.c) / v.f) * 100 : 0,
    }))
    .filter(c => c.flights > 0)
    .sort((a, b) => b.score - a.score)[0] || null;

  const hubAgg = new Map<string, number>();
  airportData.forEach(r => {
    hubAgg.set(r.airport_code, (hubAgg.get(r.airport_code) || 0) + Number(r.total_departures || 0) + Number(r.total_arrivals || 0));
  });
  const busiestHub = Array.from(hubAgg.entries())
    .map(([code, flights]) => ({ code, flights }))
    .sort((a, b) => b.flights - a.flights)[0] || null;

  const routeAgg = new Map<string, { origin: string; dest: string; f: number; dr: number }>();
  routeData.forEach(r => {
    const key = `${r.origin}-${r.dest}`;
    const cur = routeAgg.get(key) || { origin: r.origin, dest: r.dest, f: 0, dr: 0 };
    const fl = Number(r.route_flights || r.total_flights || 0);
    cur.dr += Number(r.delay_rate || 0) * fl;
    cur.f += fl;
    routeAgg.set(key, cur);
  });
  const worstRoute = Array.from(routeAgg.values())
    .filter(r => r.f >= 20)
    .map(r => ({ ...r, delayRate: r.f > 0 ? r.dr / r.f : 0 }))
    .sort((a, b) => b.delayRate - a.delayRate)[0] || null;

  const peakDay = trendData.reduce<{ date: string; rate: number } | null>((best, r) => {
    const f = Number(r.total_flights || 0);
    const d = Number(r.total_delayed_flights || 0);
    const c = Number(r.total_cancelled_flights || 0);
    if (f <= 0) return best;
    const rate = ((d + c) / f) * 100;
    if (!best || rate > best.rate) return { date: String(r.flight_date), rate };
    return best;
  }, null);

  // Context banner
  let contextTitle = "";
  let contextText = "";
  let contextTrend: 'up' | 'down' | 'flat' | undefined = undefined;

  if (range === 'all') {
    const data2022 = airlineData.filter(r => r.flight_month && r.flight_month.startsWith('2022'));
    const stats2022 = data2022.length > 0 ? calcMetrics(data2022) : null;
    if (stats2022 && priorStats && priorStats.totalFlights > 0) {
      const diff = stats2022.onTimeRate - priorStats.onTimeRate;
      contextTrend = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
      contextTitle = "2022 vs 2021 Performance";
      contextText = `${stats2022.onTimeRate.toFixed(1)}% on-time in 2022 — ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)}pts from 2021 (${priorStats.onTimeRate.toFixed(1)}%)`;
    }
  } else if (range !== '2019' && priorStats && priorStats.totalFlights > 0) {
    const diff = currStats.onTimeRate - priorStats.onTimeRate;
    contextTrend = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
    const priorYear = parseInt(range) - 1;
    contextTitle = `${range} Performance`;
    contextText = `${currStats.onTimeRate.toFixed(1)}% on-time — ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)}pts from ${priorYear} (${priorStats.onTimeRate.toFixed(1)}%)`;
  }

  const showYoYDelta = range !== 'all' && range !== '2019' && priorStats && priorStats.totalFlights > 0;
  const priorYearLabel = range !== 'all' ? String(parseInt(range) - 1) : '';

  const onTimeDiff = showYoYDelta ? currStats!.onTimeRate - priorStats!.onTimeRate : 0;
  const cancelDiff = showYoYDelta ? currStats!.cancelRate - priorStats!.cancelRate : 0;
  const delayDiff = showYoYDelta ? currStats!.avgDelay - priorStats!.avgDelay : 0;

  const metrics: MetricProps[] = [
    {
      label: "On-time performance",
      value: `${currStats.onTimeRate.toFixed(1)}%`,
      subtext: "System-wide average",
      color: "var(--status-ontime)",
      sparkline: onTimeSpark,
      delta: showYoYDelta
        ? {
            label: `${onTimeDiff >= 0 ? '+' : ''}${onTimeDiff.toFixed(1)}pts vs ${priorYearLabel}`,
            direction: onTimeDiff > 0.05 ? 'up' : onTimeDiff < -0.05 ? 'down' : 'flat',
            sentiment: onTimeDiff > 0.05 ? 'good' : onTimeDiff < -0.05 ? 'bad' : 'neutral',
          }
        : undefined,
    },
    {
      label: "Total cancellations",
      value: `${currStats.cancelRate.toFixed(1)}%`,
      subtext: "System-wide cancel rate",
      color: "var(--status-cancelled)",
      sparkline: cancelSpark,
      delta: showYoYDelta
        ? {
            label: `${cancelDiff >= 0 ? '+' : ''}${cancelDiff.toFixed(1)}pts vs ${priorYearLabel}`,
            direction: cancelDiff > 0.05 ? 'up' : cancelDiff < -0.05 ? 'down' : 'flat',
            sentiment: cancelDiff < -0.05 ? 'good' : cancelDiff > 0.05 ? 'bad' : 'neutral',
          }
        : undefined,
    },
    {
      label: "Average delay",
      value: `${currStats.avgDelay.toFixed(0)} min`,
      subtext: "Per delayed flight",
      color: "var(--status-delayed)",
      sparkline: delaySpark,
      delta: showYoYDelta
        ? {
            label: `${delayDiff >= 0 ? '+' : ''}${delayDiff.toFixed(1)}m vs ${priorYearLabel}`,
            direction: delayDiff > 0.1 ? 'up' : delayDiff < -0.1 ? 'down' : 'flat',
            sentiment: delayDiff < -0.1 ? 'good' : delayDiff > 0.1 ? 'bad' : 'neutral',
          }
        : undefined,
    },
  ];

  const rangeSuffix = range !== 'all' ? `?range=${encodeURIComponent(range)}` : '';

  const highlights = [
    {
      label: 'Most reliable carrier',
      value: topCarrier ? shortenCarrierName(topCarrier.carrier) : '—',
      detail: topCarrier ? `${topCarrier.score.toFixed(1)}% on-time` : 'No carrier data',
      color: 'var(--status-ontime)',
      icon: <Award size={15} />,
      href: `/airlines${rangeSuffix}`,
    },
    {
      label: 'Busiest airport hub',
      value: busiestHub ? busiestHub.code : '—',
      detail: busiestHub
        ? `${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(busiestHub.flights)} flights${getAirportCity(busiestHub.code) ? ` · ${getAirportCity(busiestHub.code)}` : ''}`
        : 'No airport data',
      color: 'var(--data-primary)',
      icon: <Building2 size={15} />,
      href: busiestHub
        ? `/airports?${range !== 'all' ? `range=${encodeURIComponent(range)}&` : ''}airport=${encodeURIComponent(busiestHub.code)}`
        : `/airports${rangeSuffix}`,
    },
    {
      label: 'Most disrupted corridor',
      value: worstRoute ? `${worstRoute.origin} → ${worstRoute.dest}` : '—',
      detail: worstRoute ? `${worstRoute.delayRate.toFixed(1)}% delay rate` : 'No route data',
      color: 'var(--status-delayed)',
      icon: <AlertTriangle size={15} />,
      href: `/routes${rangeSuffix}`,
    },
    {
      label: 'Peak disruption day',
      value: peakDay ? peakDay.date : '—',
      detail: peakDay ? `${peakDay.rate.toFixed(1)}% delayed or cancelled` : 'No trend data',
      color: 'var(--status-cancelled)',
      icon: <CalendarClock size={15} />,
      href: `/trends${rangeSuffix}`,
    },
  ];

  return (
    <div className="container animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1>Flight Operations Overview</h1>
          <p>Key operational reliability metrics across US commercial aviation.</p>
        </div>

        {/* Scale Callout */}
        <div style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-muted)' }}>
          <div style={{ fontWeight: 600, color: 'var(--text-ink)' }}>
            3.0M flights &middot; 18 carriers &middot; 380 airports
          </div>
          <div style={{ fontFamily: 'var(--font-plex-mono), monospace', marginTop: '2px', color: 'var(--text-subtle)' }}>
            DuckDB SQL ETL &middot; 614 MB raw sample
          </div>
        </div>
      </div>

      <DataStatusBanner
        isOffline={fetchFailed}
        isEmpty={!fetchFailed && airlineData.length === 0 && trendData.length === 0}
        resetHref={range !== 'all' ? '/' : undefined}
      />

      {contextText && (
        <ContextBanner title={contextTitle} comparisonText={contextText} trend={contextTrend} />
      )}

      <MetricStrip metrics={metrics} />

      <div className="grid grid-cols-2" style={{ marginBottom: '1.75rem' }}>
        <ChartCard
          title="Flight status breakdown"
          subtitle="Hover a slice or status row to inspect exact volume and share."
        >
          <FlightStatusDonut data={airlineData} />
        </ChartCard>

        <ChartCard
          title="Monthly delay trend"
          subtitle="Delayed and cancelled flight counts with key industry disruption markers."
        >
          <MonthlyDelayArea data={trendData} />
        </ChartCard>
      </div>

      {/* Operational Highlights Bento */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.75rem' }}>
          <h2 style={{ marginBottom: 0 }}>Operational highlights</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Click any card to drill down
          </span>
        </div>

        <div className="bento-grid-4">
          {highlights.map(item => (
            <Link key={item.label} href={item.href} className="bento-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  {item.label}
                </span>
                <span style={{ color: item.color, display: 'inline-flex' }}>{item.icon}</span>
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-plex-mono), monospace',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  color: 'var(--text-ink)',
                  letterSpacing: '-0.02em',
                }}
              >
                {item.value}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>{item.detail}</span>
                <ArrowUpRight size={13} color="var(--data-primary)" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
