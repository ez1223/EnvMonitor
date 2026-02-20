import React from 'react';
import { TimeRange } from '../types';

interface TimeRangeSelectorProps {
  range: TimeRange;
  onRangeChange: (range: TimeRange) => void;
}

export const TimeRangeSelector: React.FC<TimeRangeSelectorProps> = ({ range, onRangeChange }) => {
  const ranges: TimeRange[] = ['24h', '7d', '30d'];
  
  return (
    <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
      {ranges.map(r => (
        <button 
          key={r}
          onClick={() => onRangeChange(r)}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${range === r ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
        >
          {r}
        </button>
      ))}
    </div>
  );
};