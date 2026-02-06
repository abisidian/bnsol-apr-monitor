#!/usr/bin/env node

import { parseCliArgs, usage } from '../src/lib/config.js';
import { runMonitor } from '../src/monitor.js';

async function main() {
  let cliConfig;
  try {
    cliConfig = parseCliArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`参数错误: ${error.message}\n\n${usage()}\n`);
    process.exitCode = 1;
    return;
  }

  if (cliConfig.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }

  const apiKey = process.env.BINANCE_API_KEY;
  const apiSecret = process.env.BINANCE_API_SECRET;
  if (!apiKey || !apiSecret) {
    process.stderr.write(
      '缺少环境变量 BINANCE_API_KEY 或 BINANCE_API_SECRET。\n\n'
    );
    process.stderr.write(`${usage()}\n`);
    process.exitCode = 1;
    return;
  }

  await runMonitor({
    ...cliConfig,
    apiKey,
    apiSecret
  });
}

main().catch((error) => {
  process.stderr.write(`程序异常退出: ${error.message}\n`);
  process.exitCode = 1;
});
