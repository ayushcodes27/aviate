import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ContextBannerProps {
  title: string;
  comparisonText: string;
  trend?: 'up' | 'down' | 'flat';
}

export default function ContextBanner({ title, comparisonText, trend }: ContextBannerProps) {
  const accentColor =
    trend === 'up'
      ? 'var(--status-ontime)'
      : trend === 'down'
      ? 'var(--status-cancelled)'
      : 'var(--text-muted)';

  const pillBg =
    trend === 'up'
      ? 'var(--pill-ontime-bg)'
      : trend === 'down'
      ? 'var(--pill-cancelled-bg)'
      : 'var(--bg-subtle)';

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.75rem 1rem',
        backgroundColor: 'var(--bg-panel)',
        border: '1px solid var(--border-hairline)',
        borderLeft: `3px solid ${accentColor}`,
        borderRadius: '8px',
        boxShadow: 'var(--shadow-card)',
        marginBottom: '1.25rem',
        fontSize: '0.875rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '26px',
          height: '26px',
          borderRadius: '50%',
          backgroundColor: pillBg,
          color: accentColor,
          flexShrink: 0,
        }}
      >
        {trend === 'up' && <TrendingUp size={14} />}
        {trend === 'down' && <TrendingDown size={14} />}
        {trend === 'flat' && <Minus size={14} />}
      </div>
      <div>
        <strong style={{ color: 'var(--text-ink)', fontWeight: 600 }}>{title}</strong>
        <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{comparisonText}</span>
      </div>
    </div>
  );
}
