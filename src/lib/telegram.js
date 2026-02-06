function normalizeBaseUrl(baseUrl) {
  return String(baseUrl || 'https://api.telegram.org').replace(/\/+$/, '');
}

function normalizeChatId(chatId) {
  const raw = String(chatId || '').trim();
  if (!raw) {
    return raw;
  }

  if (raw.startsWith('@') || /^-?\d+$/.test(raw)) {
    return raw;
  }

  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    const isTelegramHost =
      host === 't.me' ||
      host === 'www.t.me' ||
      host === 'telegram.me' ||
      host === 'www.telegram.me';

    if (!isTelegramHost) {
      return raw;
    }

    const path = url.pathname.replace(/^\/+|\/+$/g, '');
    if (!path) {
      return raw;
    }

    const channelName = path.split('/')[0];
    if (!channelName || channelName === 'c') {
      return raw;
    }

    return `@${channelName.replace(/^@/, '')}`;
  } catch {
    return raw;
  }
}

export async function sendTelegramMessage({
  botToken,
  chatId,
  text,
  baseUrl = 'https://api.telegram.org',
  timeoutMs = 10_000,
  fetchImpl = fetch
}) {
  if (!botToken) {
    throw new Error('缺少 telegram bot token');
  }
  if (!chatId) {
    throw new Error('缺少 telegram chat id');
  }
  if (!text) {
    throw new Error('telegram 消息内容不能为空');
  }

  const url = `${normalizeBaseUrl(baseUrl)}/bot${botToken}/sendMessage`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: normalizeChatId(chatId),
        text,
        disable_web_page_preview: true
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Telegram 请求失败 ${response.status}: ${body}`);
    }

    const data = await response.json().catch(() => ({}));
    if (data && data.ok === false) {
      throw new Error(`Telegram 接口错误: ${data.description || 'unknown error'}`);
    }

    return data;
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Telegram 请求超时');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
