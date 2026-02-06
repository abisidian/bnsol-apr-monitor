import test from 'node:test';
import assert from 'node:assert/strict';

import { parseCliArgs } from '../src/lib/config.js';

test('解析命令行参数', () => {
  const config = parseCliArgs([
    '--interval=120000',
    '--symbol=BNSOLSOL',
    '--once',
    '--redeem-days=4'
  ]);

  assert.equal(config.intervalMs, 120000);
  assert.equal(config.symbol, 'BNSOLSOL');
  assert.equal(config.once, true);
  assert.equal(config.redeemDays, 4);
});

test('非法间隔会抛错', () => {
  assert.throws(() => parseCliArgs(['--interval=0']));
});
