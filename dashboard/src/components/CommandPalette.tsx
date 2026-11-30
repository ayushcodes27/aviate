'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, Compass, Calendar, Plane, Building2, Moon, Sun, ArrowRight } from 'lucide-react';
import { AIRPORT_NAMES } from '@/lib/airports';
import { useDashboardContext } from './DashboardContext';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

const MAJOR_CARRIERS = [
  'Delta Air Lines Inc.',
  'Southwest Airlines Co.',
  'American Airlines Inc.',
  'United Air Lines Inc.',
  'SkyWest Airlines Inc.',
  'Alaska Airlines Inc.',
  'JetBlue Airways',
  'Endeavor Air Inc.',
  'Republic Airline',
  'Envoy Air',
  'Spirit Air Lines',
  'Frontier Airlines Inc.',
  'Hawaiian Airlines Inc.',
  'Allegiant Air',
  'PSA Airlines Inc.',
  'Horizon Air',
];

export default function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentRange = searchParams?.get('range') || 'all';
  const { theme, toggleTheme } = useDashboardContext();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenCustom = () => setOpen(true);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('aviate-open-cmd', onOpenCustom);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('aviate-open-cmd', onOpenCustom);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const navigateWithRange = (path: string, extra?: Record<string, string>) => {
    const params = new URLSearchParams();
    if (currentRange && currentRange !== 'all') params.set('range', currentRange);
    if (extra) {
      Object.entries(extra).forEach(([k, v]) => params.set(k, v));
    }
    const qs = params.toString();
    router.push(qs ? `${path}?${qs}` : path);
    setOpen(false);
  };

  const setYearFilter = (yr: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (yr === 'all') params.delete('range');
    else params.set('range', yr);
    const qs = params.toString();
    router.push(qs ? `${pathname || '/'}?${qs}` : pathname || '/');
    setOpen(false);
  };

  const allItems: CommandItem[] = useMemo(() => {
    const pages: CommandItem[] = [
      { id: 'pg-overview', group: 'Pages', label: 'Overview', hint: 'System KPIs & trends', icon: <Compass size={14} />, run: () => navigateWithRange('/') },
      { id: 'pg-airlines', group: 'Pages', label: 'Airlines', hint: 'Carrier rankings & head-to-head', icon: <Plane size={14} />, run: () => navigateWithRange('/airlines') },
      { id: 'pg-airports', group: 'Pages', label: 'Airports', hint: 'US hub map & delay matrix', icon: <Building2 size={14} />, run: () => navigateWithRange('/airports') },
      { id: 'pg-routes', group: 'Pages', label: 'Routes', hint: 'Corridor arc map & rankings', icon: <Compass size={14} />, run: () => navigateWithRange('/routes') },
      { id: 'pg-trends', group: 'Pages', label: 'Trends', hint: 'Calendar heatmap & causes', icon: <Calendar size={14} />, run: () => navigateWithRange('/trends') },
      { id: 'pg-pipeline', group: 'Pages', label: 'Pipeline Architecture', hint: 'DuckDB, dbt & Supabase lineage', icon: <Compass size={14} />, run: () => navigateWithRange('/pipeline') },
    ];

    const themeAction: CommandItem = {
      id: 'act-theme',
      group: 'Preferences',
      label: theme === 'dark' ? 'Switch to Editorial Light mode' : 'Switch to Flight Deck Dark mode',
      hint: 'Toggle theme',
      icon: theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />,
      run: () => {
        toggleTheme();
        setOpen(false);
      },
    };

    const years: CommandItem[] = ['all', '2023', '2022', '2021', '2020', '2019'].map(yr => ({
      id: `yr-${yr}`,
      group: 'Timeframe',
      label: yr === 'all' ? 'All time (2019 - 2023)' : `Filter year: ${yr}`,
      hint: currentRange === yr ? 'Active' : 'Apply range',
      icon: <Calendar size={14} />,
      run: () => setYearFilter(yr),
    }));

    const carriers: CommandItem[] = MAJOR_CARRIERS.map(c => ({
      id: `car-${c}`,
      group: 'Carriers',
      label: c,
      hint: 'View carrier routes',
      icon: <Plane size={14} />,
      run: () => navigateWithRange('/routes', { carrier: c }),
    }));

    const airports: CommandItem[] = Object.entries(AIRPORT_NAMES).map(([code, name]) => ({
      id: `apt-${code}`,
      group: 'Airports',
      label: `${code} — ${name}`,
      hint: 'Inspect hub',
      icon: <Building2 size={14} />,
      run: () => navigateWithRange('/airports', { airport: code }),
    }));

    return [...pages, themeAction, ...years, ...carriers, ...airports];
  }, [theme, currentRange, pathname]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Show curated defaults when query is empty
      return allItems.slice(0, 14);
    }
    return allItems
      .filter(
        item =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          (item.hint && item.hint.toLowerCase().includes(q))
      )
      .slice(0, 14);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(i => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(i => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].run();
    }
  };

  return (
    <div className="cmd-backdrop" onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Quick command palette">
      <div className="cmd-modal" onClick={e => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            padding: '0.875rem 1rem',
            borderBottom: '1px solid var(--border-hairline)',
          }}
        >
          <Search size={16} color="var(--text-muted)" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to page, airport (ORD, ATL), carrier, year, or theme..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: 'var(--text-ink)',
              fontSize: '0.875rem',
              fontFamily: 'inherit',
            }}
          />
          <kbd
            style={{
              fontSize: '0.6875rem',
              fontFamily: 'var(--font-plex-mono), monospace',
              color: 'var(--text-subtle)',
              border: '1px solid var(--border-hairline)',
              borderRadius: '4px',
              padding: '2px 6px',
            }}
          >
            ESC
          </kbd>
        </div>

        <div style={{ maxHeight: '360px', overflowY: 'auto', padding: '0.5rem' }}>
          {filtered.length > 0 ? (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.run}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isSelected ? 'var(--data-primary-soft)' : 'transparent',
                    color: isSelected ? 'var(--text-ink)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
                    <span style={{ color: isSelected ? 'var(--data-primary)' : 'var(--text-subtle)', display: 'inline-flex', flexShrink: 0 }}>
                      {item.icon}
                    </span>
                    <span
                      style={{
                        fontSize: '0.8125rem',
                        fontWeight: isSelected ? 600 : 500,
                        color: 'var(--text-ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--text-subtle)' }}>
                      {item.hint || item.group}
                    </span>
                    {isSelected && <ArrowRight size={13} color="var(--data-primary)" />}
                  </div>
                </button>
              );
            })
          ) : (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              No matching pages, airports, or carriers.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
