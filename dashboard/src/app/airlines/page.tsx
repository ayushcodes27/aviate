import { Suspense } from 'react';
import { supabase } from '@/lib/supabase';
import ContextBanner from '@/components/ContextBanner';
import DataStatusBanner from '@/components/DataStatusBanner';
import AirlinesAnalyticsClient from './AirlinesAnalyticsClient';

export default async function Airlines({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range = (await searchParams)?.range || 'all';
  let airlines: any[] = [];
  let priorAirlines: any[] = [];
  let monthlyData: any[] = [];
  let bannerData: { currentList: any[]; priorList: any[] } | null = null;
  let fetchFailed = false;

  try {
    let query = supabase.from('mart_airline_performance').select('*');
    let priorQuery = supabase.from('mart_airline_performance').select('*');

    if (range !== 'all') {
      query = query.gte('flight_month', `${range}-01-01`).lte('flight_month', `${range}-12-31`);
      const priorYear = parseInt(range) - 1;
      priorQuery = priorQuery.gte('flight_month', `${priorYear}-01-01`).lte('flight_month', `${priorYear}-12-31`);
    } else {
      priorQuery = priorQuery.gte('flight_month', '2021-01-01').lte('flight_month', '2021-12-31');
    }

    const [currRes, priorRes] = await Promise.all([query, priorQuery]);
    if (currRes.error) fetchFailed = true;

    const aggregateData = (data: any[]) => {
      const agg = new Map<string, any>();
      data.forEach(row => {
        if (!agg.has(row.carrier)) {
          agg.set(row.carrier, {
            carrier: row.carrier,
            total_flights: 0,
            delayed_flights: 0,
            cancelled_flights: 0,
            diverted_flights: 0,
            avg_delay_minutes: 0,
          });
        }
        const curr = agg.get(row.carrier);
        curr.total_flights += Number(row.total_flights || 0);
        curr.delayed_flights += Number(row.delayed_flights || 0);
        curr.cancelled_flights += Number(row.cancelled_flights || 0);
        curr.diverted_flights += Number(row.diverted_flights || 0);
        curr.avg_delay_minutes += Number(row.avg_delay_minutes || 0) * Number(row.delayed_flights || 0);
      });
      return Array.from(agg.values())
        .map(row => {
          row.avg_delay_minutes = row.delayed_flights > 0 ? row.avg_delay_minutes / row.delayed_flights : 0;
          row.reliability_score =
            row.total_flights > 0
              ? ((row.total_flights - row.delayed_flights - row.cancelled_flights) / row.total_flights) * 100
              : 0;
          row.cancellation_rate = row.total_flights > 0 ? (row.cancelled_flights / row.total_flights) * 100 : 0;
          return row;
        })
        .sort((a, b) => b.reliability_score - a.reliability_score);
    };

    if (currRes.data) {
      monthlyData = currRes.data;
      airlines = aggregateData(currRes.data).map((row, idx) => ({ ...row, rank: idx + 1 }));
      priorAirlines = aggregateData(priorRes.data || []);
      if (range === 'all') {
        const data2022 = currRes.data.filter(r => r.flight_month && r.flight_month.startsWith('2022'));
        bannerData = { currentList: aggregateData(data2022), priorList: priorAirlines };
      }
    }
  } catch (err) {
    fetchFailed = true;
    console.error("Supabase fetch error:", err);
  }

  let contextTitle = "";
  let contextText = "";
  let contextTrend: 'up' | 'down' | 'flat' | undefined = undefined;

  const calculateRankContext = (currentList: any[], priorList: any[], isAllTime = false) => {
    if (currentList.length > 0 && priorList.length > 0) {
      const topCarrier = currentList[0];
      const priorRankIndex = priorList.findIndex(a => a.carrier === topCarrier.carrier);

      if (priorRankIndex !== -1) {
        const rankDiff = priorRankIndex - 0;
        contextTrend = rankDiff > 0 ? 'up' : rankDiff < 0 ? 'down' : 'flat';

        const changeText =
          rankDiff > 0
            ? `up ${rankDiff} spots`
            : rankDiff < 0
            ? `down ${Math.abs(rankDiff)} spots`
            : `holding steady`;
        const priorYearText = isAllTime ? '2021' : `${parseInt(range) - 1}`;
        const yearTitle = isAllTime ? '2022 vs 2021' : `${range}`;

        contextTitle = `${yearTitle} Leaderboard`;
        contextText = `${topCarrier.carrier} leads at ${topCarrier.reliability_score.toFixed(1)}%, ${changeText} from ${priorYearText}`;
      }
    }
  };

  if (range === 'all' && bannerData) {
    calculateRankContext(bannerData.currentList, bannerData.priorList, true);
  } else if (range !== '2019') {
    calculateRankContext(airlines, priorAirlines);
  }

  return (
    <div className="container animate-fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1>Airline Performance</h1>
        <p>Operational reliability rankings and delay metrics across major US carriers.</p>
      </div>

      <DataStatusBanner
        isOffline={fetchFailed}
        isEmpty={!fetchFailed && airlines.length === 0}
        resetHref={range !== 'all' ? '/airlines' : undefined}
      />

      {contextText && (
        <ContextBanner title={contextTitle} comparisonText={contextText} trend={contextTrend} />
      )}

      <Suspense fallback={null}>
        <AirlinesAnalyticsClient airlines={airlines} monthlyData={monthlyData} />
      </Suspense>
    </div>
  );
}
