import Link from 'next/link';
import PipelineInteractive from './PipelineInteractive';

export const metadata = {
  title: 'Pipeline Architecture - Aviate',
};

export default function Pipeline() {
  return (
    <div className="container animate-fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1>Pipeline Architecture</h1>
        <p>End-to-end data pipeline orchestrating raw BTS flights through DuckDB, PostgreSQL, dbt, and Supabase.</p>
      </div>

      <PipelineInteractive />

      {/* Marts Lineage Section */}
      <h2 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Data marts & lineage</h2>
      <div className="grid grid-cols-3" style={{ gap: '1.5rem' }}>
        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.8125rem', fontWeight: 600 }}>mart_airline_performance</h3>
            <span style={{ fontSize: '0.6875rem', padding: '2px 6px', background: 'var(--pill-ontime-bg)', border: '1px solid var(--pill-ontime-border)', color: 'var(--status-ontime)', borderRadius: '4px', fontWeight: 600 }}>2 tests pass</span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.4 }}>
            Aggregates flights, delays, and cancellations by carrier per month. Validates uniqueness on carrier-month.
          </p>
          <Link href="/airlines" style={{ color: 'var(--data-primary)', fontSize: '0.8125rem', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            View airlines analytics &rarr;
          </Link>
        </div>

        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.8125rem', fontWeight: 600 }}>mart_airport_performance</h3>
            <span style={{ fontSize: '0.6875rem', padding: '2px 6px', background: 'var(--pill-ontime-bg)', border: '1px solid var(--pill-ontime-border)', color: 'var(--status-ontime)', borderRadius: '4px', fontWeight: 600 }}>2 tests pass</span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.4 }}>
            Calculates departure and arrival delay metrics by airport hub. Validates airport code keys and volume metrics.
          </p>
          <Link href="/airports" style={{ color: 'var(--data-primary)', fontSize: '0.8125rem', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            View airports analytics &rarr;
          </Link>
        </div>

        <div className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.8125rem', fontWeight: 600 }}>mart_route_reliability</h3>
            <span style={{ fontSize: '0.6875rem', padding: '2px 6px', background: 'var(--pill-ontime-bg)', border: '1px solid var(--pill-ontime-border)', color: 'var(--status-ontime)', borderRadius: '4px', fontWeight: 600 }}>1 test pass</span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '1rem', lineHeight: 1.4 }}>
            Computes reliability and delay frequency between origin-destination corridors across all domestic routes.
          </p>
          <Link href="/routes" style={{ color: 'var(--data-primary)', fontSize: '0.8125rem', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            View routes analytics &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
