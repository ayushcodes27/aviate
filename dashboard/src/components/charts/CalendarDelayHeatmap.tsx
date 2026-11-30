'use client';

import { useMemo, useState } from 'react';
import { ChartTooltipCard } from './ChartTooltip';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = [
  { row: 1, label: 'Mon' },
  { row: 3, label: 'Wed' },
  { row: 5, label: 'Fri' },
];

type MetricKey = 'delay_rate' | 'cancel_rate' | 'avg_delay';

interface DayPoint {
  date: string;
  total: number;
  delayed: number;
  cancelled: number;
  delay_rate: number;
  cancel_rate: number;
  avg_delay: number;
}

function getLevel(value: number, metric: MetricKey): number {
  if (metric === 'delay_rate') {
    if (value <= 10) return 0;
    if (value <= 18) return 1;
    if (value <= 26) return 2;
    if (value <= 36) return 3;
    return 4;
  }
  if (metric === 'cancel_rate') {
    if (value <= 0.8) return 0;
    if (value <= 2.0) return 1;
    if (value <= 4.5) return 2;
    if (value <= 9.0) return 3;
    return 4;
  }
  // avg_delay (min)
  if (value <= 0) return 0;
  if (value <= 5) return 1;
  if (value <= 12) return 2;
  if (value <= 22) return 3;
  return 4;
}

const HEATMAP_FILLS = [
  'var(--heatmap-0)',
  'var(--heatmap-1)',
  'var(--heatmap-2)',
  'var(--heatmap-3)',
  'var(--heatmap-4)',
];

export default function CalendarDelayHeatmap({ data, range }: { data: any[]; range: string }) {
  const [metric, setMetric] = useState<MetricKey>('delay_rate');
  const [hoveredCell, setHoveredCell] = useState<{ day: DayPoint; x: number; y: number } | null>(null);

  const { dayMap, years } = useMemo(() => {
    const map = new Map<string, DayPoint>();
    const yearSet = new Set<string>();

    data.forEach(row => {
      if (!row.flight_date) return;
      const dateStr = String(row.flight_date).slice(0, 10);
      yearSet.add(dateStr.slice(0, 4));
      const total = Number(row.total_flights || 0);
      const delayed = Number(row.total_delayed_flights || 0);
      const cancelled = Number(row.total_cancelled_flights || 0);
      map.set(dateStr, {
        date: dateStr,
        total,
        delayed,
        cancelled,
        delay_rate: total > 0 ? (delayed / total) * 100 : 0,
        cancel_rate: total > 0 ? (cancelled / total) * 100 : 0,
        avg_delay: Number(row.avg_daily_delay || 0),
      });
    });

    const sortedYears = Array.from(yearSet).sort((a, b) => b.localeCompare(a));
    return { dayMap: map, years: sortedYears };
  }, [data]);

  const [selectedYear, setSelectedYear] = useState<string>(() => {
    if (range !== 'all' && years.includes(range)) return range;
    return years[0] || '2023';
  });

  const activeYear = range !== 'all' && years.includes(range) ? range : years.includes(selectedYear) ? selectedYear : years[0] || '2023';

  const { weeks, monthLabels, peakDay } = useMemo(() => {
    const yearNum = parseInt(activeYear, 10);
    if (isNaN(yearNum)) return { weeks: [], monthLabels: [], peakDay: null as DayPoint | null };

    const start = new Date(Date.UTC(yearNum, 0, 1));
    const end = new Date(Date.UTC(yearNum, 11, 31));
    const startDow = start.getUTCDay(); // 0=Sun..6=Sat

    const gridStart = new Date(start);
    gridStart.setUTCDate(start.getUTCDate() - startDow);

    const gridWeeks: { date: string; inYear: boolean; point: DayPoint | null }[][] = [];
    const mLabels: { col: number; label: string }[] = [];
    let lastMonth = -1;
    let bestPeak: DayPoint | null = null;

    const cursor = new Date(gridStart);
    let col = 0;

    while (cursor <= end || col < 53) {
      if (col >= 54) break;
      const week: { date: string; inYear: boolean; point: DayPoint | null }[] = [];

      for (let row = 0; row < 7; row++) {
        const y = cursor.getUTCFullYear();
        const m = cursor.getUTCMonth();
        const d = cursor.getUTCDate();
        const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const inYear = y === yearNum;
        const pt = inYear ? dayMap.get(iso) || null : null;

        if (inYear && row === 0 && m !== lastMonth) {
          mLabels.push({ col, label: MONTHS[m] });
          lastMonth = m;
        }
        if (inYear && row === 0 && col === 0 && m === 0 && mLabels.length === 0) {
          mLabels.push({ col: 0, label: MONTHS[0] });
          lastMonth = 0;
        }

        if (pt) {
          if (!bestPeak || pt[metric] > bestPeak[metric]) {
            bestPeak = pt;
          }
        }

        week.push({ date: iso, inYear, point: pt });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      gridWeeks.push(week);
      col++;
      if (cursor > end && cursor.getUTCDay() === 0) break;
    }

    return { weeks: gridWeeks, monthLabels: mLabels, peakDay: bestPeak };
  }, [activeYear, dayMap, metric]);

  const cellSize = 13;
  const cellGap = 3.5;
  const step = cellSize + cellGap;
  const leftPad = 32;
  const topPad = 22;
  const svgWidth = leftPad + weeks.length * step + 8;
  const svgHeight = topPad + 7 * step + 6;

  const formatMetricVal = (pt: DayPoint) => {
    if (metric === 'avg_delay') return `${pt.avg_delay.toFixed(1)} min`;
    return `${pt[metric].toFixed(1)}%`;
  };

  return (
    <div>
      {/* Controls Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.875rem',
        }}
      >
        {/* Year selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {years.length > 1 && range === 'all' && (
            <div className="segmented-control" role="group" aria-label="Calendar year">
              {years.map(yr => (
                <button
                  key={yr}
                  type="button"
                  className={`segmented-btn ${activeYear === yr ? 'active' : ''}`}
                  onClick={() => setSelectedYear(yr)}
                >
                  {yr}
                </button>
              ))}
            </div>
          )}

          {peakDay && (
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Peak disruption:{' '}
              <strong style={{ color: 'var(--text-ink)', fontFamily: 'var(--font-plex-mono), monospace' }}>
                {peakDay.date}
              </strong>{' '}
              ({formatMetricVal(peakDay)})
            </span>
          )}
        </div>

        {/* Metric selector */}
        <div className="segmented-control" role="group" aria-label="Heatmap metric">
          <button
            type="button"
            className={`segmented-btn ${metric === 'delay_rate' ? 'active' : ''}`}
            onClick={() => setMetric('delay_rate')}
          >
            Delay Rate %
          </button>
          <button
            type="button"
            className={`segmented-btn ${metric === 'cancel_rate' ? 'active' : ''}`}
            onClick={() => setMetric('cancel_rate')}
          >
            Cancel Rate %
          </button>
          <button
            type="button"
            className={`segmented-btn ${metric === 'avg_delay' ? 'active' : ''}`}
            onClick={() => setMetric('avg_delay')}
          >
            Avg Delay (min)
          </button>
        </div>
      </div>

      {/* Calendar SVG Grid */}
      <div style={{ position: 'relative', overflowX: 'auto', paddingBottom: '4px' }}>
        <svg
          viewBox={`0 0 ${Math.max(svgWidth, 700)} ${svgHeight}`}
          style={{ width: '100%', minWidth: '680px', height: 'auto', display: 'block' }}
        >
          {/* Month Headers */}
          {monthLabels.map((m, idx) => (
            <text
              key={`${m.label}-${idx}`}
              x={leftPad + m.col * step}
              y={13}
              fill="var(--text-muted)"
              fontSize={10.5}
              fontWeight={500}
            >
              {m.label}
            </text>
          ))}

          {/* Weekday Labels */}
          {DAY_LABELS.map(d => (
            <text
              key={d.label}
              x={0}
              y={topPad + d.row * step + cellSize - 2}
              fill="var(--text-subtle)"
              fontSize={10}
            >
              {d.label}
            </text>
          ))}

          {/* Day Cells */}
          {weeks.map((week, wIdx) =>
            week.map((cell, dIdx) => {
              if (!cell.inYear) return null;
              const x = leftPad + wIdx * step;
              const y = topPad + dIdx * step;
              const hasData = cell.point !== null;
              const level = hasData ? getLevel(cell.point![metric], metric) : 0;
              const fill = hasData ? HEATMAP_FILLS[level] : 'var(--bg-subtle)';
              const isHovered = hoveredCell?.day.date === cell.date;

              return (
                <rect
                  key={cell.date}
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={2.5}
                  fill={fill}
                  fillOpacity={hasData ? 1 : 0.45}
                  stroke={isHovered ? 'var(--text-ink)' : 'transparent'}
                  strokeWidth={1.5}
                  style={{ cursor: hasData ? 'pointer' : 'default' }}
                  onMouseEnter={(e) => {
                    if (!cell.point) return;
                    const svgRect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                    const cellRect = e.currentTarget.getBoundingClientRect();
                    if (svgRect) {
                      setHoveredCell({
                        day: cell.point,
                        x: cellRect.left - svgRect.left + cellRect.width / 2,
                        y: cellRect.top - svgRect.top,
                      });
                    }
                  }}
                  onMouseLeave={() => setHoveredCell(null)}
                />
              );
            })
          )}
        </svg>

        {/* Floating Tooltip */}
        {hoveredCell && (
          <div
            style={{
              position: 'absolute',
              left: Math.min(Math.max(hoveredCell.x - 95, 8), 640),
              top: Math.max(0, hoveredCell.y - 120),
              pointerEvents: 'none',
              zIndex: 20,
            }}
          >
            <ChartTooltipCard
              title={hoveredCell.day.date}
              subtitle={`${hoveredCell.day.total.toLocaleString()} flights`}
              rows={[
                {
                  label: 'Delay rate',
                  value: `${hoveredCell.day.delay_rate.toFixed(1)}%`,
                  color: 'var(--status-delayed)',
                  bold: metric === 'delay_rate',
                },
                {
                  label: 'Cancel rate',
                  value: `${hoveredCell.day.cancel_rate.toFixed(1)}%`,
                  color: 'var(--status-cancelled)',
                  bold: metric === 'cancel_rate',
                },
                {
                  label: 'Avg delay',
                  value: `${hoveredCell.day.avg_delay.toFixed(1)} min`,
                  bold: metric === 'avg_delay',
                },
              ]}
            />
          </div>
        )}
      </div>

      {/* Color Scale Legend */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '5px',
          marginTop: '0.5rem',
          fontSize: '0.6875rem',
          color: 'var(--text-muted)',
        }}
      >
        <span>Less</span>
        {HEATMAP_FILLS.map((fill, idx) => (
          <span
            key={idx}
            style={{
              width: 11,
              height: 11,
              borderRadius: 2.5,
              backgroundColor: fill,
              display: 'inline-block',
            }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
