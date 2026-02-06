import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSignedQuery,
  pickLatestRateRecord
} from '../src/lib/binance.js';

test('签名查询串包含正确参数排序和签名', () => {
  const query = buildSignedQuery({
    params: {
      size: 1,
      timestamp: 1700000000000,
      recvWindow: 5000
    },
    secret: 'my-secret'
  });

  assert.equal(
    query,
    'recvWindow=5000&size=1&timestamp=1700000000000&signature=274ce2e0ca5a1809faf71a0bc1ddacc9118c399918566a8187357745eab50d13'
  );
});

test('从历史数据中提取最新一条兑换率', () => {
  const latest = pickLatestRateRecord([
    { time: 1710000100000, exchangeRate: '1.001', annualPercentageRate: '0.09' },
    { time: 1710000300000, exchangeRate: '1.002', annualPercentageRate: '0.10' },
    { time: 1710000200000, exchangeRate: '1.0015', annualPercentageRate: '0.095' }
  ]);

  assert.equal(latest.exchangeRate, 1.002);
  assert.equal(latest.annualPercentageRate, 0.1);
  assert.equal(latest.time, 1710000300000);
});
