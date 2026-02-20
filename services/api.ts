import { ThingSpeakResponse, TimeRange } from '../types';

const CHANNEL_ID = '3256279';
const READ_API_KEY = 'WAN4WA0G5KCYC0PC';
const BASE_URL = 'https://api.thingspeak.com/channels';

export const fetchThingSpeakData = async (range: TimeRange = '24h'): Promise<ThingSpeakResponse> => {
  let url = `${BASE_URL}/${CHANNEL_ID}/feeds.json?api_key=${READ_API_KEY}`;

  // Adjust query parameters based on time range
  // Note: ThingSpeak API limits 'results' to 8000 max per request.
  switch (range) {
    case '24h':
      // ~24h at 20s intervals = ~4320 points. 
      // Requesting 4500 to cover 24h fully.
      url += `&results=4500`;
      break;
    case '7d':
      // Request max results (8000). 
      // Adding days=7 ensures we don't get data older than 7 days if gaps exist.
      url += `&results=8000&days=7`;
      break;
    case '30d':
      // Request max results (8000).
      // Adding days=30 ensures strict time window.
      url += `&results=8000&days=30`;
      break;
    default:
      url += `&results=4500`;
  }

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    const data: ThingSpeakResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch ThingSpeak data:", error);
    throw error;
  }
};