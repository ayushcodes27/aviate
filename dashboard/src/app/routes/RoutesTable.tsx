'use client';

import React from 'react';
import Link from 'next/link';
import { PanelRightOpen } from 'lucide-react';
import DataTable from '@/components/DataTable';
import { getAirportName } from '@/lib/airports';

export default function RoutesTable({
  data,
  onInspect,
}: {
  data: any[];
  onInspect?: (route: any) => void;
}) {
  const renderDelayBar = (rate: number) => {
    if (!rate && rate !== 0) return '-';
    let color = 'var(--data-primary)';
    let bg = 'transparent';
    let border = 'transparent';
    let isPill = false;

    if (rate >= 30.0) {
      color = 'var(--status-cancelled)';
      bg = 'var(--pill-cancelled-bg)';
      border = 'var(--pill-cancelled-border)';
      isPill = true;
    } else if (rate >= 20.0) {
      color = 'var(--status-delayed)';
      bg = 'var(--pill-delayed-bg)';
      border = 'var(--pill-delayed-border)';
      isPill = true;
    }

    const barPct = Math.max(0, Math.min(100, (rate / 50) * 100));

    return (
      <div className="micro-bar-wrap">
        <div className="micro-bar-track">
          <div className="micro-bar-fill" style={{ width: `${barPct}%`, backgroundColor: color }} />
        </div>
        {isPill ? (
          <span
            style={{
              display: 'inline-flex',
              padding: '2px 7px',
              borderRadius: '4px',
              backgroundColor: bg,
              color,
              border: `1px solid ${border}`,
              fontSize: '0.75rem',
              fontWeight: 600,
              fontFamily: 'var(--font-plex-mono), monospace',
              minWidth: '54px',
              justifyContent: 'center',
            }}
          >
            {rate.toFixed(1)}%
          </span>
        ) : (
          <span style={{ minWidth: '54px', textAlign: 'right' }}>{rate.toFixed(1)}%</span>
        )}
      </div>
    );
  };

  const renderCancelPill = (rate: number) => {
    if (!rate && rate !== 0) return '-';
    if (rate >= 5.0) {
      return (
        <span
          style={{
            display: 'inline-flex',
            padding: '2px 7px',
            borderRadius: '4px',
            backgroundColor: 'var(--pill-cancelled-bg)',
            color: 'var(--status-cancelled)',
            border: '1px solid var(--pill-cancelled-border)',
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
      header: "Origin",
      accessorKey: "origin",
      render: (row: any) => (
        <span
          title={getAirportName(row.origin)}
          style={{
            fontWeight: 600,
            fontFamily: 'var(--font-plex-mono), monospace',
            cursor: 'help',
          }}
        >
          <Link
            href={`/airports?airport=${encodeURIComponent(row.origin)}`}
            style={{ color: 'var(--data-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            {row.origin}
          </Link>
        </span>
      ),
    },
    {
      header: "Destination",
      accessorKey: "dest",
      render: (row: any) => (
        <span
          title={getAirportName(row.dest)}
          style={{
            fontWeight: 600,
            fontFamily: 'var(--font-plex-mono), monospace',
            cursor: 'help',
          }}
        >
          <Link
            href={`/airports?airport=${encodeURIComponent(row.dest)}`}
            style={{ color: 'var(--data-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            {row.dest}
          </Link>
        </span>
      ),
    },
    { header: "Total flights", accessorKey: "route_flights", isNumeric: true, render: (row: any) => row.route_flights?.toLocaleString() },
    {
      header: "Delay rate",
      accessorKey: "delay_rate",
      isNumeric: true,
      render: (row: any) => renderDelayBar(row.delay_rate),
    },
    {
      header: "Cancellation rate",
      accessorKey: "cancellation_rate",
      isNumeric: true,
      render: (row: any) => renderCancelPill(row.cancellation_rate),
    },
    { header: "Avg route delay (min)", accessorKey: "avg_route_delay", isNumeric: true, render: (row: any) => (row.avg_route_delay ? row.avg_route_delay.toFixed(1) : '-') },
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
                title={`Inspect ${row.origin} → ${row.dest}`}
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

  return <DataTable columns={columns} data={data} exportFilename="aviate-routes.csv" />;
}
