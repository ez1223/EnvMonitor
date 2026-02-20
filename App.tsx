import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { fetchThingSpeakData } from './services/api';
import { 
  fetchSettings, 
  saveSettings, 
  logReading, 
  fetchAlertHistory, 
  createAlertLog, 
  clearAlertHistory,
  DEFAULT_SETTINGS 
} from './services/supabase';
import { ThingSpeakFeed, Alert, TimeRange, AppSettings } from './types';
import { DashboardCard } from './components/DashboardCard';
import { MetricCard } from './components/Metrics';
import { HistoryChart } from './components/HistoryChart';
import { AlertPanel } from './components/StatusCards';
import { AnalyticsSection } from './components/AnalyticsSection';
import { SettingsModal } from './components/SettingsModal';
import { TimeRangeSelector } from './components/TimeRangeSelector';
import { NotificationBanner } from './components/NotificationBanner';
import { playAlertSound } from './services/sound';
import { sendTelegramAlert } from './services/telegram';
import { LayoutDashboard, Bell, Settings, User, Download, RefreshCw, Leaf, Volume2, VolumeX } from 'lucide-react';

// Constants
const REFRESH_INTERVAL = 15000; // 15 seconds

const App: React.FC = () => {
  const [data, setData] = useState<ThingSpeakFeed[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [tempRange, setTempRange] = useState<TimeRange>('24h');
  const [humRange, setHumRange] = useState<TimeRange>('24h');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastSavedEntryId, setLastSavedEntryId] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [prevActiveAlertIds, setPrevActiveAlertIds] = useState<string[]>([]);
  const [alertHistory, setAlertHistory] = useState<Alert[]>([]);
  const [activeNotification, setActiveNotification] = useState<{message: string, type: 'critical' | 'warning' | 'info'} | null>(null);
  
  // Alert Management State
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<string[]>([]);
  const lastNotificationTimes = useRef<Record<string, number>>({});

  // Settings State
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Derived state
  const currentFeed = data.length > 0 ? data[data.length - 1] : null;
  const previousFeed = data.length > 1 ? data[data.length - 2] : null;

  // Load settings and history on mount
  useEffect(() => {
    fetchSettings().then(setSettings);
    fetchAlertHistory().then(setAlertHistory);

    // Check for acknowledgment from URL
    const params = new URLSearchParams(window.location.search);
    const ackId = params.get('ack');
    if (ackId) {
      setAcknowledgedAlertIds(prev => prev.includes(ackId) ? prev : [...prev, ackId]);
      // Also stop notifications for this alert immediately
      delete lastNotificationTimes.current[ackId];
      
      // Clean up URL without reloading
      window.history.replaceState({}, '', window.location.pathname);
      
      // Show toast
      setActiveNotification({
        message: `Alert acknowledged via link`,
        type: 'info'
      });
      setTimeout(() => setActiveNotification(null), 3000);
    }
  }, []);

  // Alerts logic
  const alerts: Alert[] = useMemo(() => {
    const activeAlerts: Alert[] = [];
    if (!currentFeed) return [];

    const temp = parseFloat(currentFeed.field1);
    const hum = parseFloat(currentFeed.field2);

    if (temp > settings.tempHigh) {
      activeAlerts.push({
        id: 'temp-high',
        type: 'high_temp',
        message: `Zone A sensor reporting abnormally high values (${temp.toFixed(1)}°C). Threshold: ${settings.tempHigh}°C`,
        timestamp: new Date(currentFeed.created_at),
        severity: 'critical',
        active: true
      });
    } else if (temp < settings.tempLow) {
      activeAlerts.push({
        id: 'temp-low',
        type: 'low_temp',
        message: `Zone A sensor reporting low values (${temp.toFixed(1)}°C). Threshold: ${settings.tempLow}°C`,
        timestamp: new Date(currentFeed.created_at),
        severity: 'warning',
        active: true
      });
    }

    if (hum > settings.humHigh) {
      activeAlerts.push({
        id: 'hum-high',
        type: 'high_hum',
        message: `Humidity levels (${hum.toFixed(1)}%) exceed recommended limit of ${settings.humHigh}%.`,
        timestamp: new Date(currentFeed.created_at),
        severity: 'warning',
        active: true
      });
    } else if (hum < settings.humLow) {
      activeAlerts.push({
        id: 'hum-low',
        type: 'low_hum',
        message: `Humidity levels (${hum.toFixed(1)}%) are below recommended limit of ${settings.humLow}%.`,
        timestamp: new Date(currentFeed.created_at),
        severity: 'warning',
        active: true
      });
    }
    
    // Check for packet loss/stale data
    const lastTime = new Date(currentFeed.created_at).getTime();
    const now = new Date().getTime();
    if (now - lastTime > 1000 * 60 * 60) { // 1 hour
        activeAlerts.push({
            id: 'conn-loss',
            type: 'connection',
            message: 'No data received for > 1 hour. Check sensor connectivity.',
            timestamp: new Date(),
            severity: 'warning',
            active: true
        });
    }

    // Add acknowledged status
    return activeAlerts.map(alert => ({
      ...alert,
      acknowledged: acknowledgedAlertIds.includes(alert.id)
    }));
  }, [currentFeed, settings, acknowledgedAlertIds]);

  // Sound Effect, History, and Notification logic
  useEffect(() => {
    const currentActiveIds = alerts.filter(a => a.active).map(a => a.id);
    const now = Date.now();
    
    // 1. Cleanup: Remove acknowledged IDs for alerts that are no longer active
    setAcknowledgedAlertIds(prev => {
      const validIds = prev.filter(id => currentActiveIds.includes(id));
      // Only update state if the array actually changed to prevent re-renders
      if (validIds.length !== prev.length) {
        return validIds;
      }
      return prev;
    });

    // Cleanup notification times (Ref)
    const times = lastNotificationTimes.current;
    Object.keys(times).forEach(id => {
        if (!currentActiveIds.includes(id)) {
            delete times[id];
        }
    });

    // 2. Handle Notifications (New & Periodic)
    const alertsToNotify: Alert[] = [];

    alerts.forEach(alert => {
      if (alert.active && !alert.acknowledged) {
        const lastTime = times[alert.id];
        // Send if never sent OR sent > 15 mins ago
        if (!lastTime || (now - lastTime) >= 15 * 60 * 1000) {
          alertsToNotify.push(alert);
          times[alert.id] = now; // Update ref immediately
        }
      }
    });

    if (alertsToNotify.length > 0) {
      // Play sound
      if (!isMuted) playAlertSound(settings.alertSound, settings.alertVolume);
      
      // Show in-app notification for the most severe one
      const mostSevere = alertsToNotify.find(a => a.severity === 'critical') || alertsToNotify[0];
      setActiveNotification({
        message: mostSevere.message,
        type: mostSevere.severity
      });

      // Auto dismiss notification after 8 seconds
      const timer = setTimeout(() => {
        setActiveNotification(null);
      }, 8000);

      // Send Telegram alerts and persist to DB
      const processAlerts = async () => {
        for (const alert of alertsToNotify) {
          // Only log to DB if it's a "fresh" alert (not just a periodic reminder)
          // We check if it was already in prevActiveAlertIds to distinguish
          if (!prevActiveAlertIds.includes(alert.id)) {
             await createAlertLog(alert);
          }
          
          // Always send Telegram alert (periodic)
          await sendTelegramAlert(
            `🚨 ${alert.type.toUpperCase().replace('_', ' ')}: ${alert.message}`, 
            alert.id,
            settings.telegramBotToken,
            settings.telegramChatId
          );
        }
        
        // Refresh history if we logged anything
        const history = await fetchAlertHistory();
        setAlertHistory(history);
      };
      processAlerts();
      
      return () => clearTimeout(timer);
    }

    // Update previous IDs state
    if (JSON.stringify(currentActiveIds) !== JSON.stringify(prevActiveAlertIds)) {
      setPrevActiveAlertIds(currentActiveIds);
    }
  }, [alerts, isMuted, prevActiveAlertIds]);

  const handleClearHistory = async () => {
      const success = await clearAlertHistory();
      if (success) {
          setAlertHistory([]);
      }
  };

  const fetchData = useCallback(async () => {
    try {
      // Determine the widest range needed based on active chart views
      // Priority: 30d > 7d > 24h
      let effectiveRange: TimeRange = '24h';
      if (tempRange === '30d' || humRange === '30d') {
        effectiveRange = '30d';
      } else if (tempRange === '7d' || humRange === '7d') {
        effectiveRange = '7d';
      }

      // Fetch data from ThingSpeak
      const response = await fetchThingSpeakData(effectiveRange); 
      setData(response.feeds);
      setLastUpdate(new Date());
      setIsConnected(true);
      setLoading(false);

      // Sync latest reading to Supabase if it's new
      const latest = response.feeds[response.feeds.length - 1];
      if (latest) {
        if (latest.entry_id > lastSavedEntryId) {
             // Fire and forget log to Supabase
             logReading(latest);
             setLastSavedEntryId(latest.entry_id);
        }
      }

    } catch (error) {
      setIsConnected(false);
      console.error(error);
    }
  }, [lastSavedEntryId, tempRange, humRange]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleSaveSettings = async (newSettings: AppSettings) => {
    const success = await saveSettings(newSettings);
    if (success) {
      setSettings(newSettings);
    }
  };

  const handleAcknowledge = (alertId: string) => {
    setAcknowledgedAlertIds(prev => [...prev, alertId]);
    // Also stop notifications for this alert immediately
    delete lastNotificationTimes.current[alertId];
  };

  // Calculations
  const currentTemp = currentFeed ? parseFloat(currentFeed.field1) : 0;
  const currentHum = currentFeed ? parseFloat(currentFeed.field2) : 0;
  
  const prevTemp = previousFeed ? parseFloat(previousFeed.field1) : 0;
  const prevHum = previousFeed ? parseFloat(previousFeed.field2) : 0;

  const tempTrend = currentTemp - prevTemp;
  const humTrend = currentHum - prevHum;

  // Statistics based on available data
  const temps = data.map(f => parseFloat(f.field1)).filter(n => !isNaN(n));
  const hums = data.map(f => parseFloat(f.field2)).filter(n => !isNaN(n));
  
  const minTemp = temps.length ? Math.min(...temps) : 0;
  const maxTemp = temps.length ? Math.max(...temps) : 0;

  const dewPoint = currentTemp - ((100 - currentHum) / 5);

  const downloadCSV = () => {
    if (data.length === 0) return;
    
    // Define headers
    const headers = ['Entry ID', 'Timestamp', 'Temperature (C)', 'Humidity (%)'];
    
    // Create CSV rows
    const csvRows = [headers.join(',')];
    
    data.forEach(feed => {
      // Ensure values are strings and handle potential commas in timestamps if needed (ISO doesn't have commas usually, but good practice)
      const row = [
        feed.entry_id,
        `"${feed.created_at}"`,
        feed.field1,
        feed.field2
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute("download", `env_monitor_data_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-dashboard-bg p-4 md:p-6 text-dashboard-text font-sans relative">
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={settings}
        onSave={handleSaveSettings}
      />

      {activeNotification && (
        <NotificationBanner 
          message={activeNotification.message}
          type={activeNotification.type}
          onClose={() => setActiveNotification(null)}
        />
      )}

      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-2.5 rounded-xl shadow-lg shadow-emerald-900/20">
                <Leaf className="text-white w-6 h-6" />
            </div>
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">EnvMonitor Dashboard</h1>
                <p className="text-xs text-slate-400">germination room Unit 01</p>
            </div>
        </div>
        
        <div className="flex items-center gap-3">
            <div className="bg-sky-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-sky-900/20">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {lastUpdate ? `Last update: ${Math.floor((new Date().getTime() - lastUpdate.getTime())/1000)}s ago` : 'Fetching...'}
            </div>
            
            <button 
                onClick={() => setIsMuted(!isMuted)} 
                className={`p-2 rounded-lg border transition-colors ${isMuted ? 'bg-rose-900/30 border-rose-800 text-rose-400' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'}`}
                title={isMuted ? "Unmute Alerts" : "Mute Alerts"}
            >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button 
                onClick={downloadCSV} 
                className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors text-slate-300 text-sm font-medium" 
                title="Export Data as CSV"
            >
                <Download className="w-4 h-4" />
                <span className="hidden md:inline">Export CSV</span>
            </button>
            <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors text-slate-300 relative">
                <Bell className="w-5 h-5" />
                {alerts.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>}
            </button>
            <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors text-slate-300"
                title="Configure Thresholds"
            >
                <Settings className="w-5 h-5" />
            </button>
            <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors text-slate-300">
                <User className="w-5 h-5" />
            </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Column: Metrics */}
        <div className="space-y-6 lg:col-span-1">
          <DashboardCard className="h-[280px]">
            <MetricCard 
                value={currentTemp} 
                unit="°C" 
                label="Temperature" 
                trend={tempTrend} 
                min={minTemp}
                max={maxTemp}
                color="temp"
                loading={loading && !currentTemp}
            />
          </DashboardCard>
          
          <DashboardCard className="h-[280px]">
            <MetricCard 
                value={currentHum} 
                unit="%" 
                label="Humidity" 
                trend={humTrend}
                min={Math.min(...hums)} // Simple min calculation for display
                max={Math.max(...hums)} 
                color="hum"
                loading={loading && !currentHum}
            />
          </DashboardCard>

          <div className="grid grid-cols-2 gap-4">
              <DashboardCard className="bg-slate-800/50">
                  <div className="flex flex-col">
                      <span className="text-xs text-slate-400 uppercase font-bold mb-2">Dew Point</span>
                      <span className="text-2xl font-bold text-slate-200">{dewPoint.toFixed(1)}°C</span>
                  </div>
              </DashboardCard>
              <DashboardCard className="bg-slate-800/50">
                  <div className="flex flex-col">
                      <span className="text-xs text-slate-400 uppercase font-bold mb-2">Comfort</span>
                      <span className="text-2xl font-bold text-emerald-400">Good</span>
                  </div>
              </DashboardCard>
          </div>
        </div>

        {/* Middle Column: Charts */}
        <div className="space-y-6 lg:col-span-2">
            {/* Temperature Chart */}
            <DashboardCard 
                title="Temperature Trend" 
                className="min-h-[400px]"
                headerAction={
                    <TimeRangeSelector range={tempRange} onRangeChange={setTempRange} />
                }
            >
                <HistoryChart data={data} type="temp" range={tempRange} />
                {currentTemp > settings.tempHigh && (
                     <div className="absolute top-5 right-5 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded text-right">
                        <p className="text-xs text-rose-400 font-bold uppercase">Current Value High</p>
                        <p className="text-lg font-bold text-rose-200">{currentTemp.toFixed(1)}°C</p>
                     </div>
                )}
            </DashboardCard>

            {/* Humidity Chart */}
            <DashboardCard 
                title="Humidity History" 
                className="min-h-[400px]"
                headerAction={
                    <TimeRangeSelector range={humRange} onRangeChange={setHumRange} />
                }
            >
                <HistoryChart data={data} type="hum" range={humRange} />
                 {/* Tooltip simulation for design matching */}
                 <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-0">
                    <div className="bg-slate-800 p-2 rounded border border-slate-600 shadow-xl">
                        <p className="text-xs text-slate-400">10:00 AM</p>
                        <p className="font-bold text-sky-400">58%</p>
                    </div>
                 </div>
            </DashboardCard>
        </div>

        {/* Right Column: Status & Stats */}
        <div className="space-y-6 lg:col-span-1 flex flex-col">
            
            <AlertPanel 
                alerts={alerts} 
                history={alertHistory} 
                onClearHistory={handleClearHistory}
                onAcknowledge={handleAcknowledge}
            />
        </div>

      </div>

      {/* Analytics Section */}
      <AnalyticsSection data={data} />
    </div>
  );
};

export default App;