import React from 'react';

interface DashboardCardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({ title, children, className = '', headerAction }) => {
  return (
    <div className={`bg-dashboard-card rounded-xl border border-slate-700/50 shadow-lg overflow-hidden flex flex-col ${className}`}>
      {(title || headerAction) && (
        <div className="px-5 py-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/50">
          {title && <h3 className="text-dashboard-text font-semibold text-sm uppercase tracking-wider">{title}</h3>}
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div className="p-5 flex-1 relative">
        {children}
      </div>
    </div>
  );
};