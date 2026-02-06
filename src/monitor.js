import { getLatestRateHistory, getSpotPrice } from './lib/binance.js';
import { calculateMetrics } from './lib/metrics.js';

function toPercent(value) {
  return `${(value * 100).toFixed(4)}%`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatTime(ts = Date.now()) {
  return new Date(ts).toISOString();
}

export async function collectSnapshot(config) {
  const [marketPrice, rateInfo] = await Promise.all([
    getSpotPrice({
      symbol: config.symbol,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs
    }),
    getLatestRateHistory({
      apiKey: config.apiKey,
      apiSecret: config.apiSecret,
      baseUrl: config.baseUrl,
      recvWindow: config.recvWindow,
      timeoutMs: config.timeoutMs
    })
  ]);

  const metrics = calculateMetrics({
    marketPrice,
    exchangeRate: rateInfo.exchangeRate,
    redeemDays: config.redeemDays
  });

  return {
    now: Date.now(),
    marketPrice,
    exchangeRate: rateInfo.exchangeRate,
    chainApr: rateInfo.annualPercentageRate,
    rateTime: rateInfo.time,
    ...metrics
  };
}

export function formatSnapshotLine(snapshot, config) {
  return [
    `[${formatTime(snapshot.now)}]`,
    `symbol=${config.symbol}`,
    `price=${snapshot.marketPrice.toFixed(8)} SOL`,
    `exchangeRate=${snapshot.exchangeRate.toFixed(8)} SOL`,
    `discount=${snapshot.discount.toFixed(8)} SOL`,
    `period(${config.redeemDays}d)=${toPercent(snapshot.periodReturn)}`,
    `coinAPR=${toPercent(snapshot.annualizedApr)}`,
    `coinAPY=${toPercent(snapshot.annualizedApy)}`,
    `chainAPR=${toPercent(snapshot.chainApr)}`,
    `rateAt=${formatTime(snapshot.rateTime)}`
  ].join(' | ');
}

export async function runMonitor(config) {
  process.stdout.write(
    `开始监控: ${config.symbol}, interval=${config.intervalMs}ms, redeemDays=${config.redeemDays}\n`
  );

  while (true) {
    try {
      const snapshot = await collectSnapshot(config);
      process.stdout.write(`${formatSnapshotLine(snapshot, config)}\n`);
    } catch (error) {
      process.stderr.write(`[${formatTime()}] 监控异常: ${error.message}\n`);
    }

    if (config.once) {
      return;
    }

    await sleep(config.intervalMs);
  }
}
