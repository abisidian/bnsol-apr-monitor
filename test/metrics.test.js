import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateMetrics } from '../src/lib/metrics.js';

test('按4天赎回周期计算币本位收益', () => {
  const result = calculateMetrics({
    marketPrice: 0.985,
    exchangeRate: 1.0,
    redeemDays: 4
  });

  assert.ok(Math.abs(result.periodReturn - 0.0152284264) < 1e-10);
  assert.ok(Math.abs(result.annualizedApr - 1.3895939086) < 1e-10);
  assert.ok(Math.abs(result.annualizedApy - 2.9714030691) < 1e-10);
  assert.ok(Math.abs(result.discount - 0.015) < 1e-12);
});

test('市场价高于赎回兑换率时为负收益', () => {
  const result = calculateMetrics({
    marketPrice: 1.02,
    exchangeRate: 1.0,
    redeemDays: 4
  });

  assert.ok(result.periodReturn < 0);
  assert.ok(result.annualizedApr < 0);
  assert.ok(result.annualizedApy < 0);
  assert.ok(result.discount < 0);
});
