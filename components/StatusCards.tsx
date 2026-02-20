import React, { useState } from 'react';
import { AlertCircle, History, Trash2, CheckCircle } from 'lucide-react';
import { DashboardCard } from './DashboardCard';
import { Alert } from '../types';

interface AlertPanelProps {
  alerts: Alert[];
  history: Alert[];
  onClearHistory: () => void;
  onAcknowledge: (id: string) => void;
}

export const AlertPanel: React.FC<AlertPanelProps> = ({ alerts, history, onClearHistory, onAcknowledge }) => {
  const [view, setView] = useState<'active' | 'history'>('active');
  const activeAlerts = alerts.filter(a => a.active);
  const count = activeAlerts.length;

  return (
    <DashboardCard 
      title={view === 'active' ? "Active Alerts" : "Alert Log"} 
      headerAction={
        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
             <button onClick={() => setView('active')} className={`px-2 py-0.5 text-xs font-medium rounded transition-all ${view === 'active' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                Active {count > 0 && `(${count})`}
             </button>
             <button onClick={() => setView('history')} className={`px-2 py-0.5 text-xs font-medium rounded transition-all ${view === 'history' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                History
             </button>
        </div>
      }
      className="flex-1 min-h-[250px] max-h-[400px]"
    >
      <div className="overflow-y-auto h-full pr-1 max-h-[320px] custom-scrollbar">
        {view === 'active' ? (
          <>
          {count === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60 min-h-[150px]">
              <div className="p-4 bg-slate-800 rounded-full mb-3">
                <AlertCircle className="w-8 h-8" />
              </div>
              <p className="text-sm">No active alerts</p>
              <p className="text-xs">System operating normally</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeAlerts.map(alert => {
                const isAcknowledged = alert.acknowledged;
                const containerClass = isAcknowledged 
                    ? "bg-slate-800/40 border-l-4 border-slate-600" 
                    : "bg-rose-900/20 border-l-4 border-rose-500 animate-pulse";
                const iconClass = isAcknowledged ? "text-slate-500" : "text-rose-500";
                const titleClass = isAcknowledged ? "text-slate-400" : "text-rose-100";
                const messageClass = isAcknowledged ? "text-slate-500" : "text-rose-300";
                const timeClass = isAcknowledged ? "text-slate-600" : "text-rose-400/60";

                return (
                <div key={alert.id} className={`p-3 rounded-r-lg flex gap-3 items-start ${containerClass}`}>
                  <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${iconClass}`} />
                  <div className="flex-1">
                    <h4 className={`text-sm font-bold ${titleClass}`}>{alert.type === 'high_temp' ? 'Temperature High' : alert.type === 'low_temp' ? 'Temperature Low' : 'Alert'}</h4>
                    <p className={`text-xs mt-1 leading-relaxed ${messageClass}`}>{alert.message}</p>
                    <div className="flex justify-between items-center mt-2">
                        <p className={`text-[10px] uppercase tracking-wide ${timeClass}`}>{alert.timestamp.toLocaleTimeString()}</p>
                        {!isAcknowledged ? (
                            <button 
                                onClick={() => onAcknowledge(alert.id)}
                                className="flex items-center gap-1 px-2 py-1 bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold uppercase rounded transition-colors"
                            >
                                <CheckCircle className="w-3 h-3" /> Acknowledge
                            </button>
                        ) : (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-500">
                                <CheckCircle className="w-3 h-3" /> Acknowledged
                            </span>
                        )}
                    </div>
                  </div>
                </div>
              )})}
            </div>
          )}
          </>
        ) : (
          <div className="space-y-3">
              {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-60 min-h-[150px]">
                     <History className="w-8 h-8 mb-2" />
                     <p className="text-sm">Log is empty</p>
                  </div>
              ) : (
                  <>
                  <div className="flex justify-end mb-2 sticky top-0 bg-dashboard-card z-10 pb-2 border-b border-slate-700/30">
                      <button onClick={onClearHistory} className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400 transition-colors">
                        <Trash2 className="w-3 h-3" /> Clear Log
                      </button>
                  </div>
                  {history.map((alert, idx) => {
                      const isHighSeverity = alert.severity === 'critical';
                      const colorClass = isHighSeverity ? 'border-rose-500/50 bg-rose-900/10' : 'border-amber-500/50 bg-amber-900/10';
                      const textClass = isHighSeverity ? 'text-rose-200' : 'text-amber-200';
                      
                      return (
                        <div key={`${alert.id}-${idx}-${alert.timestamp.getTime()}`} className={`p-3 border-l-2 rounded-r-lg flex gap-3 items-start ${colorClass}`}>
                            <div className="mt-0.5">
                                <History className={`w-4 h-4 ${isHighSeverity ? 'text-rose-500' : 'text-amber-500'}`} />
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-start">
                                    <h4 className={`text-sm font-semibold ${textClass}`}>{alert.type.replace('_', ' ').toUpperCase()}</h4>
                                    <span className="text-[10px] text-slate-500 whitespace-nowrap">{alert.timestamp.toLocaleTimeString()}</span>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">{alert.message}</p>
                                <p className="text-[10px] text-slate-600 mt-1">{alert.timestamp.toLocaleDateString()}</p>
                            </div>
                        </div>
                      );
                  })}
                  </>
              )}
          </div>
        )}
      </div>
    </DashboardCard>
  );
};