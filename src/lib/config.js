function parseNumber(rawValue, fieldName) {
  const value = Number(rawValue);
  if (!Number.isFinite(value)) {
    throw new Error(`${fieldName} 不是有效数字: ${rawValue}`);
  }
  return value;
}

export function parseCliArgs(argv) {
  const config = {
    intervalMs: 60_000,
    symbol: 'BNSOLSOL',
    once: false,
    redeemDays: 4,
    baseUrl: 'https://api.binance.com',
    recvWindow: 5_000,
    timeoutMs: 10_000,
    help: false
  };

  for (const arg of argv) {
    if (arg === '--once') {
      config.once = true;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      config.help = true;
      continue;
    }

    if (!arg.startsWith('--')) {
      throw new Error(`不支持的参数: ${arg}`);
    }

    const [key, value] = arg.slice(2).split('=');
    if (value === undefined || value === '') {
      throw new Error(`参数缺少值: --${key}`);
    }

    if (key === 'interval') {
      config.intervalMs = parseNumber(value, 'interval');
      continue;
    }

    if (key === 'symbol') {
      config.symbol = value.toUpperCase();
      continue;
    }

    if (key === 'redeem-days') {
      config.redeemDays = parseNumber(value, 'redeem-days');
      continue;
    }

    if (key === 'base-url') {
      config.baseUrl = value;
      continue;
    }

    if (key === 'recv-window') {
      config.recvWindow = parseNumber(value, 'recv-window');
      continue;
    }

    if (key === 'timeout') {
      config.timeoutMs = parseNumber(value, 'timeout');
      continue;
    }

    throw new Error(`未知参数: --${key}`);
  }

  if (!Number.isInteger(config.intervalMs) || config.intervalMs <= 0) {
    throw new Error('interval 必须是大于 0 的整数毫秒值');
  }

  if (!Number.isFinite(config.redeemDays) || config.redeemDays <= 0) {
    throw new Error('redeem-days 必须大于 0');
  }

  if (!Number.isInteger(config.recvWindow) || config.recvWindow <= 0) {
    throw new Error('recv-window 必须是大于 0 的整数毫秒值');
  }

  if (!Number.isInteger(config.timeoutMs) || config.timeoutMs <= 0) {
    throw new Error('timeout 必须是大于 0 的整数毫秒值');
  }

  return config;
}

export function usage() {
  return [
    '用法: node ./bin/monitor-bnsol-apr.js [options]',
    '',
    '必需环境变量:',
    '  BINANCE_API_KEY      Binance API Key',
    '  BINANCE_API_SECRET   Binance API Secret',
    '',
    '可选参数:',
    '  --interval=60000       轮询间隔（毫秒），默认 60000',
    '  --symbol=BNSOLSOL      交易对，默认 BNSOLSOL',
    '  --redeem-days=4        赎回周期（天），默认 4',
    '  --base-url=https://api.binance.com',
    '  --recv-window=5000',
    '  --timeout=10000        单次请求超时毫秒',
    '  --once                 只执行一轮',
    '  --help, -h             显示帮助'
  ].join('\n');
}
