import test from 'node:test';
import assert from 'node:assert/strict';

import {
  shouldTriggerAprAlert,
  buildAprAlertMessage
} from '../src/monitor.js';

test('APR 超过阈值且首次出现应触发告警', () => {
  const shouldAlert = shouldTriggerAprAlert({
    apr: 0.72,
    threshold: 0.6,
    lastAlertAt: 0,
    now: 1_710_000_000_000,
    cooldownMs: 600_000,
    wasAboveThreshold: false
  });

  assert.equal(shouldAlert, true);
});

test('APR 持续高位但在冷却期内不重复告警', () => {
  const shouldAlert = shouldTriggerAprAlert({
    apr: 0.71,
    threshold: 0.6,
    lastAlertAt: 1_710_000_000_000,
    now: 1_710_000_300_000,
    cooldownMs: 600_000,
    wasAboveThreshold: true
  });

  assert.equal(shouldAlert, false);
});

test('APR 高于阈值且超过冷却时间应再次告警', () => {
  const shouldAlert = shouldTriggerAprAlert({
    apr: 0.71,
    threshold: 0.6,
    lastAlertAt: 1_710_000_000_000,
    now: 1_710_000_700_000,
    cooldownMs: 600_000,
    wasAboveThreshold: true
  });

  assert.equal(shouldAlert, true);
});

test('构造 Telegram 告警消息包含关键字段', () => {
  const message = buildAprAlertMessage({
    symbol: 'BNSOLSOL',
    redeemDays: 4,
    threshold: 0.6,
    snapshot: {
      now: 1_710_000_000_000,
      marketPrice: 0.98,
      exchangeRate: 1.0,
      periodReturn: 0.0204081632,
      annualizedApr: 0.75,
      annualizedApy: 1.1,
      discount: 0.02,
      chainApr: 0.05,
      rateTime: 1_709_999_900_000
    }
  });

  assert.match(message, /APR 告警/);
  assert.match(message, /BNSOLSOL/);
  assert.match(message, /coinAPR=75\.0000%/);
  assert.match(message, /阈值=60\.0000%/);
});
