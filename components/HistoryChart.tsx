import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ThingSpeakFeed, TimeRange } from '../types';

interface HistoryChartProps {
  data: ThingSpeakFeed[];
  type: 'temp' | 'hum';
  range: TimeRange | string;
}

export const HistoryChart: React.FC<HistoryChartProps> = ({ data, type, range }) => {
  const isTemp = type === 'temp';
  const color = isTemp ? '#ef4444' : '#0ea5e9'; // Red-500 or Sky-500
  const gradientId = `color${type}`;
  const unit = isTemp ? '°C' : '%';

  // Filter data based on range locally
  // This is necessary because the parent app fetches the superset of data (e.g., 30d)
  // needed for *any* chart, so we must slice it down for *this* chart.
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const now = new Date().getTime();
    let duration = 24 * 60 * 60 * 1000; // default 24h

    if (range === '7d') duration = 7 * 24 * 60 * 60 * 1000;
    if (range === '30d') duration = 30 * 24 * 60 * 60 * 1000;

    const cutoffTime = now - duration;

    return data
      .filter(feed => {
        const t = new Date(feed.created_at).getTime();
        return t >= cutoffTime;
      })
      .map(feed => ({
        time: new Date(feed.created_at).getTime(),
        value: parseFloat(isTemp ? feed.field1 : feed.field2)
      }))
      .filter(d => !isNaN(d.value));
  }, [data, range, isTemp]);

  if (chartData.length === 0) {
    return <div className="h-full w-full flex items-center justify-center text-slate-500">No data available for this range</div>;
  }
  
  // Dynamic tick formatting based on range
  const formatTick = (time: number) => {
    const date = new Date(time);
    if (range === '24h') return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (range === '7d') return date.toLocaleDateString([], { month: 'numeric', day: 'numeric' });
    return date.toLocaleDateString([], { month: 'numeric', day: 'numeric' });
  };

  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.5} />
          <XAxis 
            dataKey="time" 
            tickFormatter={formatTick}
            stroke="#94a3b8" 
            fontSize={12} 
            tickMargin={10} 
            minTickGap={30}
          />
          <YAxis 
            stroke="#94a3b8" 
            fontSize={12} 
            domain={['auto', 'auto']}
            tickFormatter={(val) => `${val.toFixed(0)}`}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#f8fafc' }}
            itemStyle={{ color: '#f8fafc' }}
            labelStyle={{ color: '#94a3b8', marginBottom: '0.25rem' }}
            labelFormatter={(label) => new Date(label).toLocaleString()}
            formatter={(value: number) => [`${value.toFixed(1)}${unit}`, isTemp ? 'Temperature' : 'Humidity']}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke={color} 
            strokeWidth={2}
            fillOpacity={1} 
            fill={`url(#${gradientId})`} 
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};