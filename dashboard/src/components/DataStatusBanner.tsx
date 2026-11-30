import Link from 'next/link';
import { WifiOff, Info } from 'lucide-react';

interface DataStatusBannerProps {
  isOffline?: boolean;
  isEmpty?: boolean;
  resetHref?: string;
}

export default function DataStatusBanner({ isOffline, isEmpty, resetHref }: DataStatusBannerProps) {
  if (!isOffline && !isEmpty) return null;

  const isError = Boolean(isOffline);
  const accent = isError ? 'var(--status-delayed)' : 'var(--data-primary)';
  const bg = isError ? 'var(--pill-delayed-bg)' : 'var(--data-primary-soft)';
  const border = isError ? 'var(--pill-delayed-border)' : 'var(--border-hairline)';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.875rem',
        flexWrap: 'wrap',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        backgroundColor: bg,
        border: `1px solid ${border}`,
        borderLeft: `3px solid ${accent}`,
        marginBottom: '1.25rem',
        fontSize: '0.8125rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
        <span style={{ color: accent, display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
          {isError ? <WifiOff size={15} /> : <Info size={15} />}
        </span>
        <div>
          <strong style={{ color: 'var(--text-ink)', fontWeight: 600 }}>
            {isError ? 'Warehouse unreachable — showing empty state' : 'No matching flight records'}
          </strong>
          <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
            {isError
              ? 'Could not connect to the Supabase analytics endpoint. Verify network access or .env.local credentials.'
              : 'The active year or filter selection returned zero rows.'}
          </span>
        </div>
      </div>

      {resetHref && (
        <Link
          href={resetHref}
          style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--data-primary)',
            padding: '0.25rem 0.625rem',
            borderRadius: '6px',
            backgroundColor: 'var(--bg-panel)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          Reset filters
        </Link>
      )}
    </div>
  );
}
