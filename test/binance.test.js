import test from 'node:test';
import assert from 'node:assert/strict';

import {
  extractExchangeRateFromProjectDetail,
  getLatestRateHistory
} from '../src/lib/binance.js';

test('从 project detail 响应提取 exchangeRate', () => {
  const exchangeRate = extractExchangeRateFromProjectDetail({
    code: '000000',
    success: true,
    data: {
      projectId: 'BNSOL',
      exchangeRate: '1.02345678'
    }
  });

  assert.equal(exchangeRate, 1.02345678);
});

test('通过公开 GET 接口获取兑换率且不需要 apikey/secret', async () => {
  let requestedUrl = '';
  let requestedHeaders = {};
  const now = () => 1710000300000;
  const result = await getLatestRateHistory({
    earnBaseUrl: 'https://www.binance.com',
    projectId: 'BNSOL',
    timeoutMs: 5000,
    now,
    fetchImpl: async (url, init) => {
      requestedUrl = String(url);
      requestedHeaders = init?.headers ?? {};
      return {
        ok: true,
        json: async () => ({
          data: {
            exchangeRate: '1.002',
            apr: '0.051'
          }
        }),
        text: async () => ''
      };
    }
  });

  assert.equal(
    requestedUrl,
    'https://www.binance.com/bapi/earn/v1/friendly/earn/restaking/project/detail?projectId=BNSOL'
  );
  assert.equal(requestedHeaders['X-MBX-APIKEY'], undefined);
  assert.equal(result.exchangeRate, 1.002);
  assert.equal(result.annualPercentageRate, 0.051);
  assert.equal(result.time, 1710000300000);
});
