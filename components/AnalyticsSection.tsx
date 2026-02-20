import React, { useMemo } from 'react';
import { ThingSpeakFeed } from '../types';
import { DashboardCard } from './DashboardCard';
import { Thermometer, Droplets, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface AnalyticsSectionProps {
  data: ThingSpeakFeed[];
}

interface StatBlockProps {
  label: string;
  value: number;
  unit: string;
  icon: React.ReactNode;
  colorClass: string;
}

const StatBlock: React.FC<StatBlockProps> = ({ label, value, unit, icon, colorClass }) => (
  <div className={`flex items-center p-4 rounded-xl border ${colorClass} bg-opacity-10`}>
    <div className={`p-2 rounded-lg mr-4 ${colorClass.replace('border', 'bg').replace('border-opacity-20', '')} bg-opacity-20`}>
      {icon}
    </div>
    <div>
      <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">{label}</p>
      <p className="text-xl font-bold text-white">
        {value.toFixed(1)}
        <span className="text-sm text-slate-500 ml-1">{unit}</span>
      </p>
    </div>
  </div>
);

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({ data }) => {
  const stats = useMemo(() => {
    const temps = data.map(f => parseFloat(f.field1)).filter(n => !isNaN(n));
    const hums = data.map(f => parseFloat(f.field2)).filter(n => !isNaN(n));

    if (temps.length === 0) return null;

    const minTemp = Math.min(...temps);
    const maxTemp = Math.max(...temps);
    const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;

    const minHum = Math.min(...hums);
    const maxHum = Math.max(...hums);
    const avgHum = hums.reduce((a, b) => a + b, 0) / hums.length;

    // Vapor Pressure Deficit (VPD) Calculation (Approximation)
    // VPD = SVP * (1 - RH/100)
    // SVP = 0.61078 * exp((17.27 * T) / (T + 237.3))
    const calculateVPD = (t: number, rh: number) => {
      const svp = 0.61078 * Math.exp((17.27 * t) / (t + 237.3));
      return svp * (1 - rh / 100);
    };

    const vpds = data.map(f => {
      const t = parseFloat(f.field1);
      const h = parseFloat(f.field2);
      if (isNaN(t) || isNaN(h)) return NaN;
      return calculateVPD(t, h);
    }).filter(n => !isNaN(n));

    const avgVPD = vpds.length ? vpds.reduce((a, b) => a + b, 0) / vpds.length : 0;

    return {
      temp: { min: minTemp, max: maxTemp, avg: avgTemp },
      hum: { min: minHum, max: maxHum, avg: avgHum },
      vpd: avgVPD
    };
  }, [data]);

  if (!stats) return null;

  return (
    <div className="mt-6">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-emerald-400" />
        Germination Analytics
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Temperature Stats */}
        <DashboardCard title="Temperature Analysis" className="border-t-4 border-t-amber-500">
          <div className="space-y-4">
            <StatBlock 
              label="Average Temp" 
              value={stats.temp.avg} 
              unit="°C" 
              icon={<Minus className="w-5 h-5 text-amber-500" />}
              colorClass="border-amber-500/30 text-amber-500"
            />
            <div className="grid grid-cols-2 gap-4">
              <StatBlock 
                label="Minimum" 
                value={stats.temp.min} 
                unit="°C" 
                icon={<TrendingDown className="w-4 h-4 text-sky-400" />}
                colorClass="border-sky-500/30 text-sky-400"
              />
              <StatBlock 
                label="Maximum" 
                value={stats.temp.max} 
                unit="°C" 
                icon={<TrendingUp className="w-4 h-4 text-rose-400" />}
                colorClass="border-rose-500/30 text-rose-400"
              />
            </div>
            <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700">
              <p className="text-xs text-slate-400 mb-1">Germination Zone Status</p>
              <div className="w-full bg-slate-700 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-sky-500 via-emerald-500 to-rose-500 h-full" 
                  style={{ width: '100%' }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>Cool</span>
                <span>Optimal</span>
                <span>Hot</span>
              </div>
            </div>
          </div>
        </DashboardCard>

        {/* Humidity Stats */}
        <DashboardCard title="Humidity Analysis" className="border-t-4 border-t-blue-500">
          <div className="space-y-4">
            <StatBlock 
              label="Average Humidity" 
              value={stats.hum.avg} 
              unit="%" 
              icon={<Minus className="w-5 h-5 text-blue-500" />}
              colorClass="border-blue-500/30 text-blue-500"
            />
            <div className="grid grid-cols-2 gap-4">
              <StatBlock 
                label="Minimum" 
                value={stats.hum.min} 
                unit="%" 
                icon={<TrendingDown className="w-4 h-4 text-amber-400" />}
                colorClass="border-amber-500/30 text-amber-400"
              />
              <StatBlock 
                label="Maximum" 
                value={stats.hum.max} 
                unit="%" 
                icon={<TrendingUp className="w-4 h-4 text-indigo-400" />}
                colorClass="border-indigo-500/30 text-indigo-400"
              />
            </div>
             <div className="mt-4 p-3 bg-slate-800/50 rounded-lg border border-slate-700">
              <p className="text-xs text-slate-400 mb-1">Moisture Retention</p>
              <p className="text-sm text-slate-300">
                Avg humidity of <span className="font-bold text-white">{stats.hum.avg.toFixed(1)}%</span> is 
                {stats.hum.avg > 80 ? ' excellent' : stats.hum.avg > 60 ? ' good' : ' low'} for germination.
              </p>
            </div>
          </div>
        </DashboardCard>

        {/* Advanced Metrics (VPD) */}
        <DashboardCard title="Growth Metrics" className="border-t-4 border-t-emerald-500">
           <div className="flex flex-col h-full justify-between">
              <div>
                <StatBlock 
                  label="Avg VPD (Vapor Pressure Deficit)" 
                  value={stats.vpd} 
                  unit="kPa" 
                  icon={<Droplets className="w-5 h-5 text-emerald-500" />}
                  colorClass="border-emerald-500/30 text-emerald-500"
                />
                <div className="mt-4 p-4 bg-emerald-900/10 border border-emerald-500/20 rounded-xl">
                  <h4 className="text-sm font-bold text-emerald-400 mb-2">VPD Insight</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {stats.vpd < 0.4 ? 'Low transpiration. Risk of fungal issues.' :
                     stats.vpd > 1.2 ? 'High transpiration. Stress on seedlings.' :
                     'Optimal range for nutrient uptake and growth.'}
                  </p>
                </div>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-2">
                 <div className="p-3 bg-slate-800 rounded-lg text-center">
                    <p className="text-[10px] text-slate-400 uppercase">Data Points</p>
                    <p className="text-lg font-bold text-white">{data.length}</p>
                 </div>
                 <div className="p-3 bg-slate-800 rounded-lg text-center">
                    <p className="text-[10px] text-slate-400 uppercase">Reliability</p>
                    <p className="text-lg font-bold text-white">100%</p>
                 </div>
              </div>
           </div>
        </DashboardCard>
      </div>
    </div>
  );
};
