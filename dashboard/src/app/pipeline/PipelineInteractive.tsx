'use client';

import React, { useState } from 'react';
import { Database, Server, Cog, DatabaseZap, Workflow, Activity, CheckCircle2, Terminal } from 'lucide-react';

interface PipelineStage {
  id: string;
  title: string;
  description: string;
  role: string;
  stats: string[];
  details: string;
  color: string;
  snippetLabel: string;
  snippet: string;
}

const STAGES: PipelineStage[] = [
  {
    id: 'source',
    title: 'Raw Data',
    description: 'Bureau of Transportation Statistics',
    role: 'Monthly CSV archives containing carrier, airport, tail, and delay-cause fields.',
    stats: ['2019–2023 CSVs', '614 MB raw sample'],
    details: 'Ingests official US DOT / BTS On-Time Performance partitions covering 3.0M flight legs across 18 carriers and 380 airports.',
    color: 'var(--border-strong)',
    snippetLabel: 'Source schema',
    snippet: 'FL_DATE, OP_UNIQUE_CARRIER, ORIGIN, DEST, DEP_DELAY, ARR_DELAY, CANCELLED, DIVERTED, CARRIER_DELAY, WEATHER_DELAY, NAS_DELAY, SECURITY_DELAY, LATE_AIRCRAFT_DELAY',
  },
  {
    id: 'airflow',
    title: 'Airflow',
    description: 'daily_flight_sync DAG',
    role: 'Orchestrates incremental ingestion, validation, and mart refreshes.',
    stats: ['Schedule: @daily', 'Avg runtime: 4m 12s'],
    details: 'Coordinates extract → DuckDB vectorized cleaning → Postgres bulk load → dbt build & test execution with automatic retry guards.',
    color: 'var(--data-primary)',
    snippetLabel: 'DAG task graph',
    snippet: 'extract_bts_csv >> duckdb_clean_cast >> postgres_copy_load >> dbt_run_marts >> dbt_test_suite',
  },
  {
    id: 'duckdb',
    title: 'DuckDB',
    description: 'Data cleaning & validation',
    role: 'In-process vectorized SQL transformation and schema casting.',
    stats: ['Vectorized engine', '3.0M rows processed'],
    details: 'Executes vectorized SQL cleaning, casts BTS schemas, filters corrupt rows, and streams directly into PostgreSQL via COPY.',
    color: 'var(--status-delayed)',
    snippetLabel: 'Vectorized SQL',
    snippet: "SELECT TRY_CAST(FL_DATE AS DATE) AS flight_date, TRIM(ORIGIN) AS origin, COALESCE(ARR_DELAY, 0) AS arr_delay FROM read_csv_auto('flights_*.csv') WHERE ORIGIN IS NOT NULL;",
  },
  {
    id: 'postgres',
    title: 'PostgreSQL',
    description: 'Analytical warehouse',
    role: 'Central relational store backing dbt staging and mart models.',
    stats: ['Fast COPY ingestion', '2.1 GB warehouse'],
    details: 'Stores normalized raw flight partitions indexed on flight_date, carrier, and origin/destination pairs for fast aggregation.',
    color: 'var(--data-primary)',
    snippetLabel: 'Warehouse indexes',
    snippet: 'CREATE INDEX idx_flights_month_carrier ON raw.flights (flight_month, carrier); CREATE INDEX idx_flights_route ON raw.flights (origin, dest);',
  },
  {
    id: 'dbt',
    title: 'dbt Core',
    description: 'Mart transformations',
    role: 'Materializes 5 analytical marts with automated schema & data tests.',
    stats: ['5 Mart models', '8/8 Tests passed'],
    details: 'Builds airline, airport, route, daily trend, and delay-cause marts. Validates uniqueness, non-null constraints, and positive flight counts.',
    color: 'var(--status-delayed)',
    snippetLabel: 'dbt test suite',
    snippet: 'dbt test --select mart_airline_performance mart_airport_performance mart_route_reliability mart_delay_trends mart_delay_causes  # 8/8 PASS',
  },
  {
    id: 'supabase',
    title: 'Supabase API',
    description: 'Cloud data layer',
    role: 'PostgREST API serving server-rendered Next.js analytics pages.',
    stats: ['PostgREST API', 'Row level security'],
    details: 'Exposes read-only analytical marts over HTTPS with connection pooling and hourly ISR caching inside the Aviate dashboard.',
    color: 'var(--status-ontime)',
    snippetLabel: 'Next.js query',
    snippet: "supabase.from('mart_airline_performance').select('*').gte('flight_month', '2022-01-01');",
  },
];

function StageIcon({ id }: { id: string }) {
  switch (id) {
    case 'source':
      return <Database size={20} color="var(--text-muted)" />;
    case 'airflow':
      return <Workflow size={20} color="var(--data-primary)" />;
    case 'duckdb':
      return <Cog size={20} color="var(--status-delayed)" />;
    case 'postgres':
      return <DatabaseZap size={20} color="var(--data-primary)" />;
    case 'dbt':
      return <Activity size={20} color="var(--status-delayed)" />;
    default:
      return <Server size={20} color="var(--status-ontime)" />;
  }
}

export default function PipelineInteractive() {
  const [selectedId, setSelectedId] = useState<string>('duckdb');
  const activeStage = STAGES.find(s => s.id === selectedId) || STAGES[0];

  return (
    <div className="panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-ink)' }}>
          Interactive ETL & Mart Flow
        </span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Click any stage below to inspect schema, SQL, and throughput details
        </span>
      </div>

      {/* Architecture Flowchart */}
      <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', minWidth: '980px' }}>
          {STAGES.map((node, index) => {
            const isSelected = node.id === selectedId;
            return (
              <React.Fragment key={node.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  style={{
                    flex: '1',
                    minWidth: '150px',
                    textAlign: 'left',
                    border: `1px solid ${isSelected ? 'var(--data-primary)' : 'var(--border-hairline)'}`,
                    borderRadius: '8px',
                    padding: '0.875rem',
                    backgroundColor: isSelected ? 'var(--bg-subtle)' : 'var(--bg-page)',
                    boxShadow: isSelected ? '0 0 0 2px var(--data-primary-soft)' : 'none',
                    position: 'relative',
                    cursor: 'pointer',
                    transition: 'all 0.16s ease',
                    fontFamily: 'inherit',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '3px',
                      backgroundColor: node.color,
                      borderTopLeftRadius: '8px',
                      borderTopRightRadius: '8px',
                    }}
                  />

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', marginTop: '0.25rem' }}>
                    <StageIcon id={node.id} />
                    <h3 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-ink)' }}>
                      {node.title}
                    </h3>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '0.625rem', minHeight: '2.1em' }}>
                    {node.description}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {node.stats.map((stat, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                        <CheckCircle2 size={11} color="var(--status-ontime)" />
                        <span style={{ fontFamily: stat.match(/\d/) ? 'var(--font-plex-mono), monospace' : 'inherit' }}>
                          {stat}
                        </span>
                      </div>
                    ))}
                  </div>
                </button>

                {/* Animated SVG Flow Connector */}
                {index < STAGES.length - 1 && (
                  <svg width="28" height="20" viewBox="0 0 28 20" style={{ flexShrink: 0 }} aria-hidden="true">
                    <line
                      x1="0"
                      y1="10"
                      x2="21"
                      y2="10"
                      stroke="var(--data-primary)"
                      strokeWidth="1.75"
                      className="pipeline-flow-line"
                    />
                    <polygon points="20,6 27,10 20,14" fill="var(--data-primary)" />
                  </svg>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Selected Stage Inspector */}
      <div
        style={{
          marginTop: '1.25rem',
          padding: '1rem 1.25rem',
          borderRadius: '8px',
          backgroundColor: 'var(--bg-subtle)',
          border: '1px solid var(--border-hairline)',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr)',
          gap: '1.25rem',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
            <StageIcon id={activeStage.id} />
            <strong style={{ fontSize: '0.9375rem', color: 'var(--text-ink)' }}>{activeStage.title}</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>&middot; {activeStage.description}</span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '0.5rem' }}>
            {activeStage.details}
          </p>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>{activeStage.role}</div>
        </div>

        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '6px',
            backgroundColor: 'var(--bg-panel)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
            <Terminal size={12} color="var(--data-primary)" />
            <span>{activeStage.snippetLabel}</span>
          </div>
          <code
            style={{
              display: 'block',
              fontFamily: 'var(--font-plex-mono), monospace',
              fontSize: '0.75rem',
              color: 'var(--text-ink)',
              lineHeight: 1.5,
              wordBreak: 'break-word',
            }}
          >
            {activeStage.snippet}
          </code>
        </div>
      </div>
    </div>
  );
}
