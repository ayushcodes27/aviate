export default function Loading() {
  return (
    <div className="container animate-fade-in">
      {/* Header Skeleton */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className="skeleton" style={{ height: '28px', width: '240px' }} />
          <div className="skeleton" style={{ height: '16px', width: '340px' }} />
        </div>
        <div className="skeleton" style={{ height: '32px', width: '180px' }} />
      </div>

      {/* Hero KPI Strip Skeleton */}
      <div className="hero-kpi-strip">
        {[0, 1, 2].map(i => (
          <div key={i} className="hero-kpi-item" style={{ gap: '0.625rem' }}>
            <div className="skeleton" style={{ height: '14px', width: '110px' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <div className="skeleton" style={{ height: '36px', width: '96px' }} />
              <div className="skeleton" style={{ height: '32px', width: '104px' }} />
            </div>
            <div className="skeleton" style={{ height: '12px', width: '130px' }} />
          </div>
        ))}
      </div>

      {/* Chart Panels Skeleton */}
      <div className="grid grid-cols-2" style={{ marginBottom: '1.5rem' }}>
        {[0, 1].map(i => (
          <div key={i} className="panel" style={{ gap: '1rem' }}>
            <div>
              <div className="skeleton" style={{ height: '18px', width: '180px', marginBottom: '6px' }} />
              <div className="skeleton" style={{ height: '13px', width: '260px' }} />
            </div>
            <div className="skeleton" style={{ height: '270px', width: '100%' }} />
          </div>
        ))}
      </div>

      {/* Table Skeleton */}
      <div className="panel" style={{ gap: '0.75rem' }}>
        <div className="skeleton" style={{ height: '34px', width: '260px' }} />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '38px', width: '100%' }} />
        ))}
      </div>
    </div>
  );
}
