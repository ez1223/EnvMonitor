export interface ThingSpeakFeed {
  created_at: string;
  entry_id: number;
  field1: string; // Temperature
  field2: string; // Humidity
}

export interface ThingSpeakChannel {
  id: number;
  name: string;
  description: string;
  latitude: string;
  longitude: string;
  field1: string;
  field2: string;
  created_at: string;
  updated_at: string;
  last_entry_id: number;
}

export interface ThingSpeakResponse {
  channel: ThingSpeakChannel;
  feeds: ThingSpeakFeed[];
}

export interface Alert {
  id: string;
  type: 'high_temp' | 'low_temp' | 'high_hum' | 'low_hum' | 'connection';
  message: string;
  timestamp: Date;
  severity: 'critical' | 'warning' | 'info';
  active: boolean;
  acknowledged?: boolean;
}

export interface DashboardStats {
  avgTemp: number;
  maxTemp: number;
  minTemp: number;
  avgHum: number;
  uptime: number; // Percentage (mocked for this demo based on successful fetches)
  events: number;
}

export interface AppSettings {
  tempHigh: number;
  tempLow: number;
  humHigh: number;
  humLow: number;
  telegramBotToken?: string;
  telegramChatId?: string;
  alertSound?: 'beep' | 'alarm' | 'chime';
  alertVolume?: number; // 0.0 to 1.0
}

export type TimeRange = '24h' | '7d' | '30d';