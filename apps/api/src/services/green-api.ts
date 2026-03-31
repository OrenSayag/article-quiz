import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const { instanceId, token, adminChatId } = config.greenApi;

const enabled = instanceId && token && adminChatId;

export async function notifyAdmin(message: string): Promise<void> {
  if (!enabled) return;

  try {
    const url = `https://api.greenapi.com/waInstance${instanceId}/sendMessage/${token}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId: adminChatId, message }),
    });

    if (!res.ok) {
      logger.warn({ status: res.status }, 'Green API notification failed');
    }
  } catch (error) {
    logger.warn({ error }, 'Green API notification error');
  }
}
