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

  await runMonitor(cliConfig);
}

main().catch((error) => {
  process.stderr.write(`程序异常退出: ${error.message}\n`);
  process.exitCode = 1;
});
