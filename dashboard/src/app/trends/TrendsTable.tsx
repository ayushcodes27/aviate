'use client';

import React from 'react';
import DataTable from '@/components/DataTable';

export default function TrendsTable({ data }: { data: any[] }) {
  const columns = [
    {
      header: "Date",
      accessorKey: "flight_date",
      render: (row: any) => (
        <span style={{ fontFamily: 'var(--font-plex-mono), monospace', fontWeight: 500 }}>
          {row.flight_date}
        </span>
      ),
    },
    {
      header: "Total flights",
      accessorKey: "total_flights",
      isNumeric: true,
      render: (row: any) => (row.total_flights ? Number(row.total_flights).toLocaleString() : '-'),
    },
    {
      header: "Delayed flights",
      accessorKey: "total_delayed_flights",
      isNumeric: true,
      render: (row: any) => (row.total_delayed_flights ? Number(row.total_delayed_flights).toLocaleString() : '-'),
    },
    {
      header: "Cancelled flights",
      accessorKey: "total_cancelled_flights",
      isNumeric: true,
      render: (row: any) => (row.total_cancelled_flights ? Number(row.total_cancelled_flights).toLocaleString() : '-'),
    },
    {
      header: "Avg daily delay (min)",
      accessorKey: "avg_daily_delay",
      isNumeric: true,
      render: (row: any) => {
        if (!row.avg_daily_delay && row.avg_daily_delay !== 0) return '-';
        const val = Number(row.avg_daily_delay);
        let color = 'var(--text-ink)';
        if (val >= 20) color = 'var(--status-cancelled)';
        else if (val >= 10) color = 'var(--status-delayed)';
        else if (val < 0) color = 'var(--status-ontime)';
        return <span style={{ color, fontWeight: val >= 15 ? 600 : 400 }}>{val.toFixed(1)}</span>;
      },
    },
  ];

  return <DataTable columns={columns} data={data} exportFilename="aviate-trends.csv" />;
}
