'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import usStates from 'us-atlas/states-10m.json';
import { getAirportCoords, getAirportName, getAirportCity } from '@/lib/airports';
import { getSeverityColor } from './AirportDelayScatter';
import { ChartTooltipCard } from './ChartTooltip';

type RegionKey = 'all' | 'northeast' | 'midwest' | 'south' | 'west';

const REGIONS: { key: RegionKey; label: string; viewBox: [number, number, number, number] }[] = [
  { key: 'all', label: 'All US', viewBox: [0, 0, 960, 520] },
  { key: 'northeast', label: 'Northeast', viewBox: [650, 85, 270, 195] },
  { key: 'midwest', label: 'Midwest', viewBox: [425, 95, 295, 215] },
  { key: 'south', label: 'South', viewBox: [385, 235, 425, 235] },
  { key: 'west', label: 'West', viewBox: [60, 75, 375, 285] },
];

interface USFlightMapProps {
  mode: 'airports' | 'routes';
  airports?: any[];
  routes?: any[];
  highlightedCode?: string | null;
  onHoverAirport?: (code: string | null) => void;
  onSelectAirport?: (airport: any) => void;
  onSelectRoute?: (route: any) => void;
}

function getRouteArcColor(rate: number) {
  if (rate >= 35) return 'var(--status-cancelled)';
  if (rate >= 24) return 'var(--status-delayed)';
  return 'var(--status-ontime)';
}

function buildCurvedPath(x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const nx = -dy / (dist || 1);
  const ny = dx / (dist || 1);
  const curvature = Math.min(85, dist * 0.22);
  const sign = ny < 0 ? 1 : -1;
  const cx = mx + nx * curvature * sign;
  const cy = my + ny * curvature * sign;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export default function USFlightMap({
  mode,
  airports = [],
  routes = [],
  highlightedCode,
  onHoverAirport,
  onSelectAirport,
  onSelectRoute,
}: USFlightMapProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentRange = searchParams?.get('range');

  const [region, setRegion] = useState<RegionKey>('all');
  const [hubScope, setHubScope] = useState<'top60' | 'all'>('top60');
  const [routeMode, setRouteMode] = useState<'worst' | 'busiest'>('worst');
  const [hoveredAirport, setHoveredAirport] = useState<any | null>(null);
  const [hoveredRoute, setHoveredRoute] = useState<any | null>(null);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const activeRegion = REGIONS.find(r => r.key === region) || REGIONS[0];
  const zoomScale = activeRegion.viewBox[2] / 960; // < 1 when zoomed in

  const { stateFeatures, projection, pathGenerator } = useMemo(() => {
    const geo: any = feature(usStates as any, (usStates as any).objects.states);
    const proj = geoAlbersUsa().fitExtent(
      [
        [24, 16],
        [936, 504],
      ],
      geo
    );
    const pGen = geoPath(proj);
    return {
      stateFeatures: geo.features || [],
      projection: proj,
      pathGenerator: pGen,
    };
  }, []);

  const mappedAirports = useMemo(() => {
    if (mode !== 'airports') return [];
    const list = airports
      .map(a => {
        const coords = getAirportCoords(a.airport_code);
        if (!coords) return null;
        const projected = projection(coords);
        if (!projected) return null;
        const volume = Number(a.total_departures || 0) + Number(a.total_arrivals || 0);
        const depDelay = Number(a.avg_departure_delay || 0);
        const arrDelay = Number(a.avg_arrival_delay || 0);
        return {
          raw: a,
          code: a.airport_code,
          x: projected[0],
          y: projected[1],
          volume,
          depDelay,
          arrDelay,
          cancellations: Number(a.total_cancellations || 0),
          color: getSeverityColor(depDelay, arrDelay),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.volume - a.volume);

    const subset = hubScope === 'top60' ? list.slice(0, 60) : list;
    const maxVol = subset.length > 0 ? Math.max(...subset.map(d => d.volume)) : 1;
    return subset.map((d, idx) => ({
      ...d,
      radius: (3.5 + Math.sqrt(d.volume / maxVol) * 11.5) * Math.max(0.45, zoomScale),
      isTopLabel: idx < (region === 'all' ? 12 : 30),
    }));
  }, [mode, airports, hubScope, projection, zoomScale, region]);

  const mappedRoutes = useMemo(() => {
    if (mode !== 'routes') return { arcs: [], endpoints: [] };
    const sorted = [...routes]
      .filter(r => getAirportCoords(r.origin) && getAirportCoords(r.dest))
      .sort((a, b) =>
        routeMode === 'worst'
          ? (Number(b.delay_rate) || 0) - (Number(a.delay_rate) || 0)
          : (Number(b.route_flights) || 0) - (Number(a.route_flights) || 0)
      )
      .slice(0, 32);

    const maxFlights = sorted.length > 0 ? Math.max(...sorted.map(r => Number(r.route_flights || 1))) : 1;
    const endpointMap = new Map<string, { code: string; x: number; y: number; count: number }>();

    const arcs = sorted
      .map((r, idx) => {
        const c1 = getAirportCoords(r.origin);
        const c2 = getAirportCoords(r.dest);
        if (!c1 || !c2) return null;
        const p1 = projection(c1);
        const p2 = projection(c2);
        if (!p1 || !p2) return null;

        [
          { code: r.origin, p: p1 },
          { code: r.dest, p: p2 },
        ].forEach(pt => {
          if (!endpointMap.has(pt.code)) {
            endpointMap.set(pt.code, { code: pt.code, x: pt.p[0], y: pt.p[1], count: 0 });
          }
          endpointMap.get(pt.code)!.count += 1;
        });

        const flights = Number(r.route_flights || 0);
        const delayRate = Number(r.delay_rate || 0);
        const cancelRate = Number(r.cancellation_rate || 0);
        const avgDelay = Number(r.avg_route_delay || 0);

        return {
          raw: r,
          index: idx,
          key: `${r.origin}-${r.dest}`,
          origin: r.origin,
          dest: r.dest,
          x1: p1[0],
          y1: p1[1],
          x2: p2[0],
          y2: p2[1],
          d: buildCurvedPath(p1[0], p1[1], p2[0], p2[1]),
          flights,
          delayRate,
          cancelRate,
          avgDelay,
          strokeWidth: (1.2 + Math.sqrt(flights / maxFlights) * 2.8) * Math.max(0.5, zoomScale),
          color: getRouteArcColor(delayRate),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      arcs,
      endpoints: Array.from(endpointMap.values()),
    };
  }, [mode, routes, routeMode, projection, zoomScale]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointerPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleAirportClick = (airport: any) => {
    setHoveredAirport(null);
    onHoverAirport?.(null);
    if (onSelectAirport) {
      onSelectAirport(airport.raw);
      return;
    }
    const params = new URLSearchParams();
    if (currentRange && currentRange !== 'all') params.set('range', currentRange);
    params.set('airport', airport.code);
    router.push(`/airports?${params.toString()}`);
  };

  const labelFontSize = 10 * Math.max(0.45, zoomScale);

  return (
    <div style={{ width: '100%' }}>
      {/* Top Map Controls & Region Zoom */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
          <div className="segmented-control" role="group" aria-label="Region zoom">
            {REGIONS.map(r => (
              <button
                key={r.key}
                type="button"
                className={`segmented-btn ${region === r.key ? 'active' : ''}`}
                onClick={() => setRegion(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>

          {mode === 'airports' ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--text-ink)',
                backgroundColor: 'var(--bg-subtle)',
                padding: '0.25rem 0.625rem',
                borderRadius: '6px',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <span>Net Delay:</span>
              <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>Ahead</span>
              <div
                style={{
                  width: 50,
                  height: 7,
                  borderRadius: '4px',
                  background: 'linear-gradient(90deg, rgb(14,165,233) 0%, rgb(148,163,184) 35%, rgb(220,38,38) 100%)',
                }}
              />
              <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>Delayed</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 9, height: 3, borderRadius: 2, backgroundColor: 'var(--status-ontime)' }} />
                &lt;24%
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 9, height: 3, borderRadius: 2, backgroundColor: 'var(--status-delayed)' }} />
                24–35%
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 9, height: 3, borderRadius: 2, backgroundColor: 'var(--status-cancelled)' }} />
                35%+
              </span>
            </div>
          )}
        </div>

        {mode === 'airports' ? (
          <div className="segmented-control" role="group" aria-label="Hub visibility">
            <button
              type="button"
              className={`segmented-btn ${hubScope === 'top60' ? 'active' : ''}`}
              onClick={() => setHubScope('top60')}
            >
              Top 60 Hubs
            </button>
            <button
              type="button"
              className={`segmented-btn ${hubScope === 'all' ? 'active' : ''}`}
              onClick={() => setHubScope('all')}
            >
              All Mapped ({mappedAirports.length})
            </button>
          </div>
        ) : (
          <div className="segmented-control" role="group" aria-label="Corridor filter">
            <button
              type="button"
              className={`segmented-btn ${routeMode === 'worst' ? 'active' : ''}`}
              onClick={() => setRouteMode('worst')}
            >
              Worst Delay Corridors
            </button>
            <button
              type="button"
              className={`segmented-btn ${routeMode === 'busiest' ? 'active' : ''}`}
              onClick={() => setRouteMode('busiest')}
            >
              Busiest Corridors
            </button>
          </div>
        )}
      </div>

      {/* Map Canvas */}
      <div
        onMouseMove={handleMouseMove}
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: 'var(--map-bg)',
          border: '1px solid var(--border-hairline)',
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <svg
          viewBox={activeRegion.viewBox.join(' ')}
          style={{ width: '100%', height: 'auto', display: 'block', transition: 'all 0.25s ease' }}
        >
          {/* US States */}
          <g>
            {stateFeatures.map((feat: any, i: number) => (
              <path
                key={feat.id || i}
                d={pathGenerator(feat) || ''}
                fill="var(--map-land)"
                stroke="var(--map-stroke)"
                strokeWidth={0.75 * Math.max(0.45, zoomScale)}
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Airports Mode */}
          {mode === 'airports' && (
            <g>
              {mappedAirports.map(airport => {
                const isHovered = hoveredAirport?.code === airport.code || highlightedCode === airport.code;
                const dimmed = highlightedCode && highlightedCode !== airport.code && !hoveredAirport;
                return (
                  <g
                    key={airport.code}
                    onMouseEnter={() => {
                      setHoveredAirport(airport);
                      onHoverAirport?.(airport.code);
                    }}
                    onMouseLeave={() => {
                      setHoveredAirport(null);
                      onHoverAirport?.(null);
                    }}
                    onClick={() => handleAirportClick(airport)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isHovered && (
                      <circle
                        cx={airport.x}
                        cy={airport.y}
                        r={airport.radius + 6 * Math.max(0.45, zoomScale)}
                        fill={airport.color}
                        fillOpacity={0.24}
                        stroke={airport.color}
                        strokeWidth={1.25 * Math.max(0.45, zoomScale)}
                      />
                    )}
                    <circle
                      cx={airport.x}
                      cy={airport.y}
                      r={isHovered ? airport.radius + 1.5 * Math.max(0.45, zoomScale) : airport.radius}
                      fill={airport.color}
                      fillOpacity={isHovered ? 0.96 : dimmed ? 0.25 : 0.75}
                      stroke="var(--bg-panel)"
                      strokeWidth={(isHovered ? 1.75 : 1) * Math.max(0.45, zoomScale)}
                    />
                    {(airport.isTopLabel || isHovered) && (
                      <text
                        x={airport.x}
                        y={airport.y - airport.radius - 4 * Math.max(0.45, zoomScale)}
                        textAnchor="middle"
                        fill="var(--text-ink)"
                        fontSize={labelFontSize}
                        fontWeight={700}
                        fontFamily="var(--font-plex-mono), monospace"
                        style={{
                          pointerEvents: 'none',
                          paintOrder: 'stroke',
                          stroke: 'var(--map-bg)',
                          strokeWidth: 3 * Math.max(0.45, zoomScale),
                          strokeLinejoin: 'round',
                        }}
                      >
                        {airport.code}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Routes Mode */}
          {mode === 'routes' && (
            <g>
              {mappedRoutes.arcs.map(arc => {
                const isHovered = hoveredRoute?.key === arc.key;
                const dimmed = hoveredRoute !== null && !isHovered;
                const showPulse = isHovered || (hoveredRoute === null && arc.index < 6);

                return (
                  <g
                    key={arc.key}
                    onMouseEnter={() => setHoveredRoute(arc)}
                    onMouseLeave={() => setHoveredRoute(null)}
                    onClick={() => {
                      setHoveredRoute(null);
                      onSelectRoute?.(arc.raw);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <path d={arc.d} fill="none" stroke="transparent" strokeWidth={12 * Math.max(0.5, zoomScale)} />
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={isHovered ? arc.strokeWidth + 1.5 * Math.max(0.5, zoomScale) : arc.strokeWidth}
                      strokeOpacity={isHovered ? 0.95 : dimmed ? 0.14 : 0.52}
                      strokeLinecap="round"
                      style={{ transition: 'stroke-opacity 0.15s ease, stroke-width 0.15s ease' }}
                    />
                    {showPulse && (
                      <path
                        d={arc.d}
                        fill="none"
                        stroke="var(--text-ink)"
                        strokeOpacity={isHovered ? 0.9 : 0.45}
                        strokeWidth={Math.max(1.2, arc.strokeWidth * 0.7)}
                        strokeLinecap="round"
                        className="flight-arc-pulse"
                      />
                    )}
                  </g>
                );
              })}

              {mappedRoutes.endpoints.map(ep => {
                const isEndpointHovered =
                  hoveredRoute && (hoveredRoute.origin === ep.code || hoveredRoute.dest === ep.code);
                const rScale = Math.max(0.5, zoomScale);
                return (
                  <g key={ep.code} style={{ pointerEvents: 'none' }}>
                    <circle
                      cx={ep.x}
                      cy={ep.y}
                      r={(isEndpointHovered ? 5 : 3.2) * rScale}
                      fill={isEndpointHovered ? 'var(--text-ink)' : 'var(--data-primary)'}
                      stroke="var(--bg-panel)"
                      strokeWidth={1.25 * rScale}
                    />
                    {(ep.count >= 2 || isEndpointHovered || region !== 'all') && (
                      <text
                        x={ep.x}
                        y={ep.y - 7 * rScale}
                        textAnchor="middle"
                        fill="var(--text-ink)"
                        fontSize={9.5 * rScale}
                        fontWeight={700}
                        fontFamily="var(--font-plex-mono), monospace"
                        style={{
                          paintOrder: 'stroke',
                          stroke: 'var(--map-bg)',
                          strokeWidth: 3 * rScale,
                          strokeLinejoin: 'round',
                        }}
                      >
                        {ep.code}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {/* Floating Tooltip */}
        {(hoveredAirport || hoveredRoute) && (
          <div
            style={{
              position: 'absolute',
              left: Math.min(pointerPos.x + 14, 680),
              top: Math.max(10, pointerPos.y - 16),
              pointerEvents: 'none',
              zIndex: 20,
            }}
          >
            {hoveredAirport && (
              <ChartTooltipCard
                title={hoveredAirport.code}
                subtitle={getAirportName(hoveredAirport.code)}
                rows={[
                  { label: 'Total flights', value: hoveredAirport.volume.toLocaleString() },
                  { label: 'Avg dep delay', value: `${hoveredAirport.depDelay.toFixed(1)} min` },
                  { label: 'Avg arr delay', value: `${hoveredAirport.arrDelay.toFixed(1)} min` },
                  {
                    label: 'Net delay',
                    value: `${(hoveredAirport.depDelay + hoveredAirport.arrDelay) > 0 ? '+' : ''}${(hoveredAirport.depDelay + hoveredAirport.arrDelay).toFixed(1)} min`,
                    color: hoveredAirport.color,
                    bold: true,
                  },
                ]}
                footer="Click hub to inspect details"
              />
            )}
            {hoveredRoute && (
              <ChartTooltipCard
                title={`${hoveredRoute.origin} → ${hoveredRoute.dest}`}
                subtitle={`${getAirportCity(hoveredRoute.origin) || hoveredRoute.origin} to ${getAirportCity(hoveredRoute.dest) || hoveredRoute.dest}`}
                rows={[
                  {
                    label: 'Delay rate',
                    value: `${hoveredRoute.delayRate.toFixed(1)}%`,
                    color: hoveredRoute.color,
                    bold: true,
                  },
                  { label: 'Cancel rate', value: `${hoveredRoute.cancelRate.toFixed(1)}%` },
                  { label: 'Avg route delay', value: `${hoveredRoute.avgDelay.toFixed(1)} min` },
                  { label: 'Total flights', value: hoveredRoute.flights.toLocaleString() },
                ]}
                footer={onSelectRoute ? 'Click corridor to inspect' : undefined}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
