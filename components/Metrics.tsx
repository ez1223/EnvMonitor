import React from 'react';
import { TrendingUp, TrendingDown, Minus, Thermometer, Droplets } from 'lucide-react';

interface MetricProps {
  value: number;
  unit: string;
  label: string;
  trend?: number; // difference from previous reading
  min?: number;
  max?: number;
  color: 'temp' | 'hum';
  loading: boolean;
}

export const MetricCard: React.FC<MetricProps> = ({ value, unit, label, trend = 0, min, max, color, loading }) => {
  if (loading) {
    return (
      <div className="h-full flex flex-col justify-between animate-pulse">
        <div className="h-4 bg-slate-700 rounded w-1/3 mb-4"></div>
        <div className="h-12 bg-slate-700 rounded w-2/3 mb-4"></div>
        <div className="flex gap-2">
           <div className="h-8 bg-slate-700 rounded w-full"></div>
           <div className="h-8 bg-slate-700 rounded w-full"></div>
        </div>
      </div>
    );
  }

  const isTemp = color === 'temp';
  const mainColorClass = isTemp ? 'text-white' : 'text-white';
  const accentColorClass = isTemp ? 'text-rose-400' : 'text-sky-400';
  const icon = isTemp ? <Thermometer className="w-5 h-5 text-rose-500" /> : <Droplets className="w-5 h-5 text-sky-500" />;

  const trendIcon = trend > 0 ? <TrendingUp className="w-4 h-4" /> : trend < 0 ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />;
  const trendColor = trend > 0 ? 'text-emerald-400' : trend < 0 ? 'text-rose-400' : 'text-slate-400';

  return (
    <div className="flex flex-col h-full justify-between">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-2 text-dashboard-muted text-sm font-medium uppercase tracking-wide">
          {icon}
          {label}
        </div>
        {trend !== 0 && (
          <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full bg-slate-900/50 border border-slate-700 ${trendColor}`}>
            {trendIcon}
            {Math.abs(trend).toFixed(1)}{unit}
          </div>
        )}
      </div>

      <div className="mt-4 mb-6">
        <div className={`text-5xl md:text-6xl font-bold tracking-tighter ${mainColorClass}`}>
          {value.toFixed(1)}
          <span className={`text-2xl md:text-3xl font-medium text-slate-500 ml-1`}>{unit}</span>
        </div>
      </div>

      {/* Mini sparkline visualization could go here, replacing with Min/Max boxes for now as per design */}
      <div className="grid grid-cols-2 gap-3 mt-auto">
        <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/50">
          <p className="text-xs text-slate-400 mb-1">Min (24h)</p>
          <p className="text-lg font-semibold text-slate-200">{min?.toFixed(1) ?? '--'}{unit}</p>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/50">
          <p className="text-xs text-slate-400 mb-1">Max (24h)</p>
          <p className="text-lg font-semibold text-slate-200">{max?.toFixed(1) ?? '--'}{unit}</p>
        </div>
      </div>

      {/* Visual Bar Graph simulation */}
      <div className="flex items-end gap-1 h-8 mt-4 opacity-40">
        {[...Array(10)].map((_, i) => (
           <div key={i} className={`w-full rounded-sm ${isTemp ? 'bg-gradient-to-t from-rose-900 to-rose-500' : 'bg-gradient-to-t from-sky-900 to-sky-500'}`} style={{ height: `${Math.random() * 80 + 20}%` }}></div>
        ))}
      </div>
    </div>
  );
};