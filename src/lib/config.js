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
    earnBaseUrl: 'https://www.binance.com',
    projectId: 'BNSOL',
    alertThreshold: 0.6,
    alertCooldownMs: 30 * 60 * 1000,
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
    telegramBaseUrl: process.env.TELEGRAM_BASE_URL || 'https://api.telegram.org',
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

    if (key === 'earn-base-url') {
      config.earnBaseUrl = value;
      continue;
    }

    if (key === 'project-id') {
      config.projectId = value.toUpperCase();
      continue;
    }

    if (key === 'alert-threshold') {
      config.alertThreshold = parseNumber(value, 'alert-threshold');
      continue;
    }

    if (key === 'alert-cooldown') {
      config.alertCooldownMs = parseNumber(value, 'alert-cooldown');
      continue;
    }

    if (key === 'telegram-bot-token') {
      config.telegramBotToken = value;
      continue;
    }

    if (key === 'telegram-chat-id') {
      config.telegramChatId = value;
      continue;
    }

    if (key === 'telegram-base-url') {
      config.telegramBaseUrl = value;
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

  if (!Number.isFinite(config.alertThreshold) || config.alertThreshold <= 0) {
    throw new Error('alert-threshold 必须大于 0，例如 0.6');
  }

  if (
    !Number.isInteger(config.alertCooldownMs) ||
    config.alertCooldownMs < 0
  ) {
    throw new Error('alert-cooldown 必须是大于等于 0 的整数毫秒值');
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
    '可选参数:',
    '  --interval=60000       轮询间隔（毫秒），默认 60000',
    '  --symbol=BNSOLSOL      交易对，默认 BNSOLSOL',
    '  --redeem-days=4        赎回周期（天），默认 4',
    '  --base-url=https://api.binance.com      现货价格接口域名',
    '  --earn-base-url=https://www.binance.com 赎回兑换率接口域名',
    '  --project-id=BNSOL',
    '  --alert-threshold=0.6      coinAPR 告警阈值（60%=0.6）',
    '  --alert-cooldown=1800000   重复告警冷却时间，默认 30 分钟',
    '  --telegram-bot-token=xxx   也可用环境变量 TELEGRAM_BOT_TOKEN',
    '  --telegram-chat-id=xxx     也可用环境变量 TELEGRAM_CHAT_ID',
    '  --telegram-base-url=https://api.telegram.org',
    '  --timeout=10000        单次请求超时毫秒',
    '  --once                 只执行一轮',
    '  --help, -h             显示帮助'
  ].join('\n');
}
