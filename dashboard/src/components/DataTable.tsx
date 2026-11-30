'use client';

import React, { useState, useMemo } from 'react';
import { Search, ChevronUp, ChevronDown, List, AlignJustify, Download } from 'lucide-react';
import { useDashboardContext } from './DashboardContext';

export type ColumnDef = {
  header: string;
  accessorKey: string;
  isNumeric?: boolean;
  render?: (row: any) => React.ReactNode;
};

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function DataTable({
  columns,
  data,
  emptyMessage = "No data available.",
  showSearch = true,
  exportFilename,
}: {
  columns: ColumnDef[];
  data: any[];
  emptyMessage?: string;
  showSearch?: boolean;
  exportFilename?: string;
}) {
  const { density, setDensity } = useDashboardContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    const lowerSearch = searchTerm.toLowerCase();
    return data.filter(row => {
      return columns.some(col => {
        const val = row[col.accessorKey];
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(lowerSearch);
      });
    });
  }, [data, searchTerm, columns]);

  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig(prev => {
      if (prev?.key === key) {
        if (prev.direction === 'asc') return { key, direction: 'desc' };
        return null;
      }
      return { key, direction: 'asc' };
    });
  };

  const handleExportCsv = () => {
    if (!sortedData || sortedData.length === 0) return;
    const exportCols = columns.filter(c => c.accessorKey !== '_actions');
    const headerRow = exportCols.map(c => escapeCsvCell(c.header)).join(',');
    const bodyRows = sortedData.map(row =>
      exportCols.map(c => escapeCsvCell(row[c.accessorKey])).join(',')
    );
    const csv = [headerRow, ...bodyRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', exportFilename || 'aviate-export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const rowPadding = density === 'compact' ? '0.35rem 0.875rem' : '0.625rem 1rem';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
      {showSearch && data && data.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
            <div style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
              <Search size={14} />
            </div>
            <input
              type="text"
              placeholder="Search table..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.35rem 0.75rem 0.35rem 2rem',
                border: '1px solid var(--border-hairline)',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-panel)',
                color: 'var(--text-ink)',
                fontSize: '0.8125rem',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {exportFilename && (
              <button
                type="button"
                onClick={handleExportCsv}
                title="Download filtered rows as CSV"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-hairline)',
                  backgroundColor: 'var(--bg-panel)',
                  color: 'var(--text-ink)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  height: '28px',
                }}
              >
                <Download size={13} />
                <span>Export CSV</span>
              </button>
            )}

            <div style={{ display: 'flex', gap: '0.25rem' }}>
              <button
                type="button"
                title="Compact View"
                onClick={() => setDensity('compact')}
                style={{
                  background: density === 'compact' ? 'var(--bg-subtle)' : 'var(--bg-panel)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '6px',
                  padding: '4px 7px',
                  cursor: 'pointer',
                  color: 'var(--text-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  height: '28px',
                }}
              >
                <AlignJustify size={14} />
              </button>
              <button
                type="button"
                title="Comfortable View"
                onClick={() => setDensity('comfortable')}
                style={{
                  background: density === 'comfortable' ? 'var(--bg-subtle)' : 'var(--bg-panel)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '6px',
                  padding: '4px 7px',
                  cursor: 'pointer',
                  color: 'var(--text-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  height: '28px',
                }}
              >
                <List size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="table-container" style={{ maxHeight: '560px' }}>
        <table>
          <thead style={{ position: 'sticky', top: 0, backgroundColor: 'var(--table-header-bg)', zIndex: 10 }}>
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() => col.accessorKey !== '_actions' && handleSort(col.accessorKey)}
                  style={{
                    padding: '0.625rem 1rem',
                    borderBottom: '1px solid var(--border-hairline)',
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    fontSize: '0.75rem',
                    textTransform: 'none',
                    textAlign: col.isNumeric ? 'right' : 'left',
                    cursor: col.accessorKey !== '_actions' ? 'pointer' : 'default',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: col.isNumeric ? 'flex-end' : 'flex-start', gap: '4px' }}>
                    {col.header}
                    {sortConfig?.key === col.accessorKey && (
                      <span style={{ color: 'var(--text-ink)' }}>
                        {sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData && sortedData.length > 0 ? (
              sortedData.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      style={{
                        padding: rowPadding,
                        borderBottom: rowIdx === sortedData.length - 1 ? 'none' : '1px solid var(--border-hairline)',
                        textAlign: col.isNumeric ? 'right' : 'left',
                        fontFamily: col.isNumeric ? 'var(--font-plex-mono), monospace' : 'inherit',
                        fontVariantNumeric: 'tabular-nums',
                        color: 'var(--text-ink)',
                        fontSize: '0.8125rem',
                      }}
                    >
                      {col.render ? col.render(row) : row[col.accessorKey]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '0.9375rem', color: 'var(--text-ink)', marginBottom: '0.25rem', fontWeight: 500 }}>No records found</div>
                  {searchTerm ? 'No data matches this filter — try widening your date range or adjusting your search.' : emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && data.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Showing {sortedData.length.toLocaleString()} of {data.length.toLocaleString()} rows
        </div>
      )}
    </div>
  );
}
