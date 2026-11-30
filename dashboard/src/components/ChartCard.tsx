import React from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export default function ChartCard({ title, subtitle, action, children, style }: ChartCardProps) {
  return (
    <div className="panel" style={style}>
      <div className="chart-header">
        <div>
          <h2>{title}</h2>
          {subtitle && <div className="chart-subtitle">{subtitle}</div>}
        </div>
        {action && <div style={{ flexShrink: 0 }}>{action}</div>}
      </div>
      {children}
    </div>
  );
}
