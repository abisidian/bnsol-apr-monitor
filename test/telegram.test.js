import test from 'node:test';
import assert from 'node:assert/strict';

import { sendTelegramMessage } from '../src/lib/telegram.js';

test('发送 telegram 消息使用正确的 HTTP 请求', async () => {
  let requestUrl = '';
  let requestMethod = '';
  let requestHeaders = {};
  let requestBody = '';

  await sendTelegramMessage({
    botToken: '123:abc',
    chatId: '-100123456',
    text: 'hello',
    baseUrl: 'https://api.telegram.org',
    timeoutMs: 8000,
    fetchImpl: async (url, init) => {
      requestUrl = String(url);
      requestMethod = init.method;
      requestHeaders = init.headers;
      requestBody = init.body;
      return {
        ok: true,
        json: async () => ({ ok: true, result: { message_id: 1 } }),
        text: async () => ''
      };
    }
  });

  assert.equal(requestUrl, 'https://api.telegram.org/bot123:abc/sendMessage');
  assert.equal(requestMethod, 'POST');
  assert.equal(requestHeaders['Content-Type'], 'application/json');
  assert.equal(
    requestBody,
    JSON.stringify({
      chat_id: '-100123456',
      text: 'hello',
      disable_web_page_preview: true
    })
  );
});

test('chat id 支持 t.me channel 链接', async () => {
  let requestBody = '';

  await sendTelegramMessage({
    botToken: '123:abc',
    chatId: 'https://t.me/abisidian_arb_monitor',
    text: 'hello',
    baseUrl: 'https://api.telegram.org',
    fetchImpl: async (_url, init) => {
      requestBody = init.body;
      return {
        ok: true,
        json: async () => ({ ok: true }),
        text: async () => ''
      };
    }
  });

  assert.equal(
    requestBody,
    JSON.stringify({
      chat_id: '@abisidian_arb_monitor',
      text: 'hello',
      disable_web_page_preview: true
    })
  );
});
