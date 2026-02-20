export const sendTelegramAlert = async (message: string, alertId?: string, token?: string, chatId?: string) => {
  // Use provided token/chatId, or fall back to env var/defaults
  const botToken = token || import.meta.env.VITE_TELEGRAM_BOT_TOKEN || '8235616761:AAFKOKQ-a0un5Syvb56ozv2UWd8kE92ttUs';
  const targetChatId = chatId || '5021368378';

  if (!botToken) {
    console.warn('Telegram Bot Token is missing.');
    return;
  }

  let text = message;
  if (alertId && typeof window !== 'undefined') {
    const ackUrl = `${window.location.origin}?ack=${alertId}`;
    text += `\n\n<a href="${ackUrl}">✅ Acknowledge Alert</a>`;
  }

  const url = `https://api.telegram.org/bot${botToken}/sendMessage?chat_id=${chatId}&text=${encodeURIComponent(text)}&parse_mode=HTML`;

  try {
    // Using no-cors mode allows the request to be sent from the browser
    // even though we can't read the response due to CORS policies on the Telegram API.
    await fetch(url, { mode: 'no-cors' });
    console.log('Telegram alert sent (opaque response)');
  } catch (error) {
    console.error('Failed to send Telegram alert:', error);
  }
};
