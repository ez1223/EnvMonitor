import React, { useState } from 'react';
import { X, Save, Loader2, Volume2, Play } from 'lucide-react';
import { AppSettings } from '../types';
import { playAlertSound } from '../services/sound';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: AppSettings;
  onSave: (newSettings: AppSettings) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, currentSettings, onSave }) => {
  const [formData, setFormData] = useState<AppSettings>(currentSettings);
  const [saving, setSaving] = useState(false);

  // Sync form data with current settings when modal opens or settings change
  React.useEffect(() => {
    if (isOpen) {
      setFormData(currentSettings);
    }
  }, [isOpen, currentSettings]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (formData.tempLow >= formData.tempHigh) {
      alert("Temperature Low limit must be less than High limit");
      return;
    }
    if (formData.humLow >= formData.humHigh) {
      alert("Humidity Low limit must be less than High limit");
      return;
    }

    setSaving(true);
    await onSave(formData);
    setSaving(false);
    onClose();
  };

  const handleTestSound = () => {
    playAlertSound(formData.alertSound, formData.alertVolume);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-dashboard-card w-full max-w-md rounded-xl border border-slate-700 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex justify-between items-center p-4 border-b border-slate-700/50 bg-slate-800/50 sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-white">Alert Configuration</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Temperature Thresholds</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">Low Limit (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.tempLow}
                  onChange={(e) => setFormData({...formData, tempLow: parseFloat(e.target.value)})}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">High Limit (°C)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.tempHigh}
                  onChange={(e) => setFormData({...formData, tempHigh: parseFloat(e.target.value)})}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">Alerts trigger outside this range.</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Humidity Thresholds</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">Low Limit (%)</label>
                <input
                  type="number"
                  step="1"
                  value={formData.humLow}
                  onChange={(e) => setFormData({...formData, humLow: parseFloat(e.target.value)})}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">High Limit (%)</label>
                <input
                  type="number"
                  step="1"
                  value={formData.humHigh}
                  onChange={(e) => setFormData({...formData, humHigh: parseFloat(e.target.value)})}
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">Alerts trigger outside this range.</p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Sound Configuration</h3>
            <div className="space-y-4 bg-slate-900/30 p-4 rounded-lg border border-slate-700/50">
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">Alert Tone</label>
                <div className="flex gap-2">
                  <select
                    value={formData.alertSound || 'beep'}
                    onChange={(e) => setFormData({...formData, alertSound: e.target.value as any})}
                    className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all"
                  >
                    <option value="beep">Double Beep (Default)</option>
                    <option value="alarm">Siren Alarm</option>
                    <option value="chime">Soft Chime</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleTestSound}
                    className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sky-400 transition-colors"
                    title="Test Sound"
                  >
                    <Play className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="block text-sm text-slate-300">Volume</label>
                  <span className="text-xs text-slate-400">{Math.round((formData.alertVolume || 0.5) * 100)}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <Volume2 className="w-4 h-4 text-slate-500" />
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={formData.alertVolume || 0.5}
                    onChange={(e) => setFormData({...formData, alertVolume: parseFloat(e.target.value)})}
                    className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-dashboard-accent"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Telegram Configuration</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">Bot Token</label>
                <input
                  type="text"
                  value={formData.telegramBotToken || ''}
                  onChange={(e) => setFormData({...formData, telegramBotToken: e.target.value})}
                  placeholder="e.g. 123456789:ABCdef..."
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all placeholder-slate-600"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm text-slate-300">Chat ID</label>
                <input
                  type="text"
                  value={formData.telegramChatId || ''}
                  onChange={(e) => setFormData({...formData, telegramChatId: e.target.value})}
                  placeholder="e.g. 123456789"
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-dashboard-accent focus:ring-1 focus:ring-dashboard-accent transition-all placeholder-slate-600"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">Leave empty to use default environment variables.</p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/50 sticky bottom-0 bg-dashboard-card pb-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-dashboard-accent hover:bg-sky-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};