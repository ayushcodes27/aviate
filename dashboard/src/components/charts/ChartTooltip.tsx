'use client';

import React from 'react';

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
  bold?: boolean;
}

interface ChartTooltipCardProps {
  title: string;
  subtitle?: string;
  rows: TooltipRow[];
  footer?: string;
}

export function ChartTooltipCard({ title, subtitle, rows, footer }: ChartTooltipCardProps) {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-tooltip)',
        backdropFilter: 'blur(8px)',
        border: '1px solid var(--border-hairline)',
        borderRadius: '8px',
        padding: '0.625rem 0.875rem',
        boxShadow: 'var(--shadow-tooltip)',
        minWidth: '175px',
        maxWidth: '280px',
        color: 'var(--text-ink)',
        fontSize: '0.8125rem',
        lineHeight: 1.4,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--text-ink)' }}>
        {title}
      </div>
      {subtitle && (
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1px' }}>
          {subtitle}
        </div>
      )}
      {rows.length > 0 && (
        <div
          style={{
            marginTop: '0.5rem',
            paddingTop: '0.5rem',
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
          }}
        >
          {rows.map((row, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                fontSize: '0.75rem',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                {row.color && (
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: row.color,
                      flexShrink: 0,
                    }}
                  />
                )}
                <span>{row.label}</span>
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-plex-mono), monospace',
                  fontVariantNumeric: 'tabular-nums',
                  fontWeight: row.bold ? 700 : 500,
                  color: 'var(--text-ink)',
                }}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}
      {footer && (
        <div
          style={{
            marginTop: '0.5rem',
            paddingTop: '0.375rem',
            borderTop: '1px solid var(--border-hairline)',
            fontSize: '0.6875rem',
            color: 'var(--text-subtle)',
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
