'use client';

import React from 'react';
import Link from 'next/link';
import { PanelRightOpen } from 'lucide-react';
import DataTable from '@/components/DataTable';

export default function AirlinesTable({
  data,
  onInspect,
}: {
  data: any[];
  onInspect?: (carrier: any) => void;
}) {
  const renderScoreBar = (score: number) => {
    if (!score && score !== 0) return '-';
    let bg = 'var(--pill-ontime-bg)';
    let color = 'var(--status-ontime)';
    let border = 'var(--pill-ontime-border)';

    if (score < 80) {
      bg = 'var(--pill-cancelled-bg)';
      color = 'var(--status-cancelled)';
      border = 'var(--pill-cancelled-border)';
    } else if (score < 84.5) {
      bg = 'var(--pill-delayed-bg)';
      color = 'var(--status-delayed)';
      border = 'var(--pill-delayed-border)';
    }

    const barPct = Math.max(0, Math.min(100, ((score - 65) / 35) * 100));

    return (
      <div className="micro-bar-wrap">
        <div className="micro-bar-track">
          <div className="micro-bar-fill" style={{ width: `${barPct}%`, backgroundColor: color }} />
        </div>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '2px 8px',
            borderRadius: '4px',
            backgroundColor: bg,
            color,
            border: `1px solid ${border}`,
            fontSize: '0.75rem',
            fontWeight: 600,
            fontFamily: 'var(--font-plex-mono), monospace',
            minWidth: '58px',
            justifyContent: 'center',
          }}
        >
          {score.toFixed(1)}%
        </span>
      </div>
    );
  };

  const renderCancelRate = (rate: number) => {
    if (!rate && rate !== 0) return '-';
    if (rate >= 5.0) {
      return (
        <span
          style={{
            display: 'inline-flex',
            padding: '2px 7px',
            borderRadius: '4px',
            backgroundColor: 'var(--pill-cancelled-bg)',
            border: '1px solid var(--pill-cancelled-border)',
            color: 'var(--status-cancelled)',
            fontSize: '0.75rem',
            fontWeight: 600,
            fontFamily: 'var(--font-plex-mono), monospace',
          }}
        >
          {rate.toFixed(1)}%
        </span>
      );
    }
    return `${rate.toFixed(1)}%`;
  };

  const columns = [
    {
      header: "Carrier",
      accessorKey: "carrier",
      render: (row: any) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 500, color: 'var(--text-ink)' }}>
          {row.rank && (
            <span className={`rank-badge ${row.rank <= 3 ? 'top' : ''}`}>
              #{row.rank}
            </span>
          )}
          <Link
            href={`/routes?carrier=${encodeURIComponent(row.carrier)}`}
            style={{ color: 'var(--data-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            {row.carrier}
          </Link>
        </span>
      ),
    },
    {
      header: "Total flights",
      accessorKey: "total_flights",
      isNumeric: true,
      render: (row: any) => row.total_flights?.toLocaleString(),
    },
    {
      header: "Delayed flights",
      accessorKey: "delayed_flights",
      isNumeric: true,
      render: (row: any) => row.delayed_flights?.toLocaleString(),
    },
    {
      header: "Cancellation rate",
      accessorKey: "cancellation_rate",
      isNumeric: true,
      render: (row: any) => renderCancelRate(row.cancellation_rate),
    },
    {
      header: "Avg arrival delay (min)",
      accessorKey: "avg_delay_minutes",
      isNumeric: true,
      render: (row: any) => (row.avg_delay_minutes ? row.avg_delay_minutes.toFixed(1) : '-'),
    },
    {
      header: "Reliability score",
      accessorKey: "reliability_score",
      isNumeric: true,
      render: (row: any) => renderScoreBar(row.reliability_score),
    },
    ...(onInspect
      ? [
          {
            header: "",
            accessorKey: "_actions",
            isNumeric: true,
            render: (row: any) => (
              <button
                type="button"
                onClick={() => onInspect(row)}
                title={`Inspect ${row.carrier}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 7px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                  fontSize: '0.6875rem',
                  cursor: 'pointer',
                }}
              >
                <PanelRightOpen size={12} />
                Inspect
              </button>
            ),
          },
        ]
      : []),
  ];

  return <DataTable columns={columns} data={data} exportFilename="aviate-airlines.csv" />;
}
