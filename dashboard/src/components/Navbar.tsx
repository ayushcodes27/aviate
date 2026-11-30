'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useDashboardContext } from './DashboardContext';
import styles from './Navbar.module.css';

const NAV_ITEMS = [
  { href: '/', label: 'Overview' },
  { href: '/airlines', label: 'Airlines' },
  { href: '/airports', label: 'Airports' },
  { href: '/routes', label: 'Routes' },
  { href: '/trends', label: 'Trends' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRange = searchParams?.get('range') || 'all';
  const { theme, toggleTheme } = useDashboardContext();
  const [mobileOpen, setMobileOpen] = useState(false);

  const buildHref = (path: string) => {
    if (currentRange === 'all') return path;
    return `${path}?range=${encodeURIComponent(currentRange)}`;
  };

  const handleRangeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRange = e.target.value;
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (newRange === 'all') {
      params.delete('range');
    } else {
      params.set('range', newRange);
    }
    const qs = params.toString();
    router.push(qs ? `?${qs}` : pathname || '/');
    setMobileOpen(false);
  };

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('aviate-open-cmd'));
    setMobileOpen(false);
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.container}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem' }}>
          <Link href={buildHref('/')} className={styles.brand}>
            <span
              style={{
                display: 'inline-block',
                width: '9px',
                height: '9px',
                borderRadius: '2px',
                background: 'var(--data-primary)',
                boxShadow: '0 0 0 2px var(--data-primary-soft)',
              }}
            />
            Aviate
          </Link>
          <div className={styles.links}>
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={buildHref(item.href)}
                  className={`${styles.link} ${isActive ? styles.linkActive : ''}`}
                  style={isActive ? { color: 'var(--data-primary)' } : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          {/* Trust indicator in header */}
          <div className={styles.trustBadge}>
            <div
              style={{ position: 'relative' }}
              onMouseEnter={(e) => {
                const tooltip = e.currentTarget.querySelector('.sync-tooltip') as HTMLElement;
                if (tooltip) tooltip.style.display = 'block';
              }}
              onMouseLeave={(e) => {
                const tooltip = e.currentTarget.querySelector('.sync-tooltip') as HTMLElement;
                if (tooltip) tooltip.style.display = 'none';
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  padding: '3px 8px',
                  borderRadius: '4px',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: 'var(--status-ontime)',
                    display: 'inline-block',
                  }}
                />
                Synced
              </span>

              <div
                className="sync-tooltip"
                style={{
                  display: 'none',
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '8px',
                  width: '300px',
                  backgroundColor: 'var(--bg-panel)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '8px',
                  padding: '14px',
                  boxShadow: 'var(--shadow-tooltip)',
                  zIndex: 50,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong style={{ fontSize: '13px', color: 'var(--text-ink)' }}>Warehouse Status</strong>
                  <span style={{ fontSize: '12px', color: 'var(--status-ontime)', fontWeight: 600 }}>Verified</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Pipeline:</span>
                    <span style={{ color: 'var(--text-ink)' }}>DuckDB &rarr; dbt &rarr; Supabase</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Data scale:</span>
                    <span style={{ color: 'var(--text-ink)' }}>3.0M flight records</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Data marts:</span>
                    <span style={{ color: 'var(--text-ink)' }}>5 marts &middot; dbt tests passing</span>
                  </div>
                </div>
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--border-hairline)' }}>
                  <Link
                    href="/pipeline"
                    style={{ color: 'var(--data-primary)', fontSize: '12px', textDecoration: 'none', fontWeight: 500 }}
                  >
                    View Pipeline Health &rarr;
                  </Link>
                </div>
              </div>
            </div>

            <span className={styles.dbtMeta}>
              <CheckCircle2 size={13} color="var(--status-ontime)" />
              5 marts &middot; 8 dbt tests
            </span>
          </div>

          <div className={styles.desktopControls} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={openCommandPalette}
              className={styles.cmdBtn}
              title="Quick search (Ctrl+K / Cmd+K)"
            >
              <Search size={13} />
              <kbd style={{ fontFamily: 'var(--font-plex-mono), monospace', fontSize: '0.6875rem', opacity: 0.8 }}>
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className={styles.themeBtn}
              title={theme === 'dark' ? 'Switch to Editorial Light mode' : 'Switch to Flight Deck Dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span className={styles.themeLabel}>{theme === 'dark' ? 'Light' : 'Flight Deck'}</span>
            </button>

            <select
              value={currentRange}
              onChange={handleRangeChange}
              style={{
                fontSize: '0.8125rem',
                color: 'var(--text-ink)',
                padding: '0.375rem 0.625rem',
                border: '1px solid var(--border-hairline)',
                borderRadius: '6px',
                background: 'var(--bg-panel)',
                outline: 'none',
                cursor: 'pointer',
                height: '32px',
              }}
            >
              <option value="all">All time (2019 - 2023)</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
              <option value="2019">2019</option>
            </select>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className={styles.mobileMenuBtn}
            onClick={() => setMobileOpen(v => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className={styles.mobileMenu}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {NAV_ITEMS.map(item => {
              const isActive = item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={buildHref(item.href)}
                  onClick={() => setMobileOpen(false)}
                  className={`${styles.link} ${isActive ? styles.linkActive : ''}`}
                  style={isActive ? { color: 'var(--data-primary)' } : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/pipeline"
              onClick={() => setMobileOpen(false)}
              className={`${styles.link} ${pathname?.startsWith('/pipeline') ? styles.linkActive : ''}`}
            >
              Pipeline Architecture
            </Link>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '0.5rem', borderTop: '1px solid var(--border-hairline)' }}>
            <button type="button" onClick={openCommandPalette} className={styles.cmdBtn}>
              <Search size={13} /> Search ⌘K
            </button>
            <button type="button" onClick={toggleTheme} className={styles.themeBtn}>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Flight Deck'}</span>
            </button>
            <select
              value={currentRange}
              onChange={handleRangeChange}
              style={{
                flex: 1,
                fontSize: '0.8125rem',
                color: 'var(--text-ink)',
                padding: '0.375rem 0.625rem',
                border: '1px solid var(--border-hairline)',
                borderRadius: '6px',
                background: 'var(--bg-panel)',
                height: '32px',
              }}
            >
              <option value="all">All time (2019 - 2023)</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
              <option value="2019">2019</option>
            </select>
          </div>
        </div>
      )}
    </nav>
  );
}
