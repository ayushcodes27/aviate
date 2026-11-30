'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';

export interface DrawerMetric {
  label: string;
  value: string;
  color?: string;
}

export interface DrawerAction {
  label: string;
  href: string;
  primary?: boolean;
}

interface InspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  badge?: string;
  title: string;
  subtitle?: string;
  metrics: DrawerMetric[];
  children?: React.ReactNode;
  actions?: DrawerAction[];
}

export default function InspectorDrawer({
  open,
  onClose,
  badge,
  title,
  subtitle,
  metrics,
  children,
  actions,
}: InspectorDrawerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <aside className="drawer-panel" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
          <div>
            {badge && (
              <span
                style={{
                  display: 'inline-block',
                  fontSize: '0.6875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-plex-mono), monospace',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--data-primary-soft)',
                  color: 'var(--data-primary)',
                  marginBottom: '0.5rem',
                }}
              >
                {badge}
              </span>
            )}
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.125rem', color: 'var(--text-ink)' }}>
              {title}
            </h2>
            {subtitle && (
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            style={{
              width: 30,
              height: 30,
              borderRadius: '6px',
              border: '1px solid var(--border-hairline)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Metrics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.75rem' }}>
          {metrics.map((m, i) => (
            <div
              key={i}
              style={{
                padding: '0.75rem',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: '2px' }}>
                {m.label}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-plex-mono), monospace',
                  fontSize: '1.0625rem',
                  fontWeight: 700,
                  color: m.color || 'var(--text-ink)',
                }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Custom Slot */}
        {children}

        {/* Actions */}
        {actions && actions.length > 0 && (
          <div style={{ paddingTop: '0.875rem', borderTop: '1px solid var(--border-hairline)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {actions.map((act, idx) => (
              <Link
                key={idx}
                href={act.href}
                onClick={onClose}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.625rem 0.875rem',
                  borderRadius: '6px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  backgroundColor: act.primary ? 'var(--data-primary)' : 'var(--bg-subtle)',
                  color: act.primary ? '#FFFFFF' : 'var(--text-ink)',
                  border: `1px solid ${act.primary ? 'var(--data-primary)' : 'var(--border-hairline)'}`,
                }}
              >
                <span>{act.label}</span>
                <ArrowRight size={14} />
              </Link>
            ))}
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
