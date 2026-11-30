'use client';

import React from 'react';
import Link from 'next/link';
import { PanelRightOpen } from 'lucide-react';
import DataTable from '@/components/DataTable';
import { getAirportName, getAirportCity } from '@/lib/airports';

function DelayValue({ val }: { val: number }) {
  if (val === null || val === undefined || isNaN(val)) return <>-</>;
  let color = 'var(--text-ink)';
  if (val >= 14) color = 'var(--status-cancelled)';
  else if (val >= 8) color = 'var(--status-delayed)';
  else if (val < 0) color = 'var(--status-ontime)';

  return (
    <span style={{ color, fontWeight: val >= 14 || val < 0 ? 600 : 400 }}>
      {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
    </span>
  );
}

export default function AirportsTable({
  data,
  onInspect,
}: {
  data: any[];
  onInspect?: (airport: any) => void;
}) {
  const columns = [
    {
      header: "Airport",
      accessorKey: "airport_code",
      render: (row: any) => {
        const city = getAirportCity(row.airport_code);
        return (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span
              title={getAirportName(row.airport_code)}
              style={{
                fontWeight: 600,
                fontFamily: 'var(--font-plex-mono), monospace',
                cursor: 'help',
              }}
            >
              <Link
                href={`/routes?origin=${encodeURIComponent(row.airport_code)}`}
                style={{ color: 'var(--data-primary)', textDecoration: 'underline', textUnderlineOffset: '3px' }}
              >
                {row.airport_code}
              </Link>
            </span>
            {city && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {city}
              </span>
            )}
          </div>
        );
      },
    },
    { header: "Departures", accessorKey: "total_departures", isNumeric: true, render: (row: any) => row.total_departures?.toLocaleString() },
    { header: "Arrivals", accessorKey: "total_arrivals", isNumeric: true, render: (row: any) => row.total_arrivals?.toLocaleString() },
    {
      header: "Avg dep delay (min)",
      accessorKey: "avg_departure_delay",
      isNumeric: true,
      render: (row: any) => <DelayValue val={row.avg_departure_delay} />,
    },
    {
      header: "Avg arr delay (min)",
      accessorKey: "avg_arrival_delay",
      isNumeric: true,
      render: (row: any) => <DelayValue val={row.avg_arrival_delay} />,
    },
    { header: "Total cancellations", accessorKey: "total_cancellations", isNumeric: true, render: (row: any) => row.total_cancellations?.toLocaleString() },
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
                title={`Inspect ${row.airport_code}`}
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

  return <DataTable columns={columns} data={data} exportFilename="aviate-airports.csv" />;
}
