import { supabase } from '@/lib/supabase';
import DailyTrendsLine from '@/components/charts/DailyTrendsLine';
import DelayCausesStackedArea from '@/components/charts/DelayCausesStackedArea';
import CalendarDelayHeatmap from '@/components/charts/CalendarDelayHeatmap';
import ChartCard from '@/components/ChartCard';
import DataStatusBanner from '@/components/DataStatusBanner';
import TrendsTable from './TrendsTable';

export const revalidate = 3600;

export default async function Trends({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = (await searchParams)?.range || 'all';
  let trends: any[] = [];
  let causes: any[] = [];
  let fetchFailed = false;

  try {
    let trendQuery = supabase.from('mart_delay_trends').select('*').order('flight_date', { ascending: false });
    if (range !== 'all') {
      trendQuery = trendQuery.gte('flight_date', `${range}-01-01`).lte('flight_date', `${range}-12-31`);
    }
    const trendRes = await trendQuery;
    if (trendRes.error) fetchFailed = true;
    if (trendRes.data) trends = trendRes.data;

    let allCauses: any[] = [];
    let offset = 0;
    while (true) {
      let q = supabase
        .from('mart_delay_causes')
        .select('*')
        .order('flight_month', { ascending: true })
        .range(offset, offset + 999);
      if (range !== 'all') {
        q = q.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
      }
      const { data, error } = await q;
      if (error || !data || data.length === 0) break;
      allCauses.push(...data);
      offset += 1000;
      if (offset >= 20000) break;
    }
    causes = allCauses;
  } catch (err) {
    fetchFailed = true;
    console.error("Supabase fetch error:", err);
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1>Delay Trends</h1>
        <p>Daily operational disruptions, seasonal intensity, and root-cause attribution.</p>
      </div>

      <DataStatusBanner
        isOffline={fetchFailed}
        isEmpty={!fetchFailed && trends.length === 0}
        resetHref={range !== 'all' ? '/trends' : undefined}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <ChartCard
          title="Daily disruption calendar"
          subtitle="Day-by-day intensity heatmap revealing summer peaks, holidays, and severe weather shocks."
        >
          <CalendarDelayHeatmap data={trends} range={range} />
        </ChartCard>

        <ChartCard
          title="Daily delays & cancellations"
          subtitle="14-day rolling average overlaid on raw daily rates — drag the bottom scrubber to zoom."
        >
          <DailyTrendsLine data={trends} />
        </ChartCard>

        <ChartCard
          title="Delay cause breakdown"
          subtitle="Monthly delay minutes attributed across BTS root causes — hover a category to isolate."
        >
          <DelayCausesStackedArea data={causes} />
        </ChartCard>
      </div>

      <TrendsTable data={trends} />
    </div>
  );
}
