import { getLatestRateHistory, getSpotPrice } from './lib/binance.js';
import { calculateMetrics } from './lib/metrics.js';
import { sendTelegramMessage } from './lib/telegram.js';

function toPercent(value) {
  if (!Number.isFinite(value)) {
    return 'N/A';
  }
  return `${(value * 100).toFixed(4)}%`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatTime(ts = Date.now()) {
  return new Date(ts).toISOString();
}

export function shouldTriggerAprAlert({
  apr,
  threshold,
  lastAlertAt,
  now,
  cooldownMs,
  wasAboveThreshold
}) {
  if (!Number.isFinite(apr) || apr < threshold) {
    return false;
  }

  if (!wasAboveThreshold) {
    return true;
  }

  return now - lastAlertAt >= cooldownMs;
}

export function buildAprAlertMessage({ symbol, redeemDays, threshold, snapshot }) {
  return [
    'APR 告警',
    `时间=${formatTime(snapshot.now)}`,
    `交易对=${symbol}`,
    `price=${snapshot.marketPrice.toFixed(8)} SOL`,
    `exchangeRate=${snapshot.exchangeRate.toFixed(8)} SOL`,
    `period(${redeemDays}d)=${toPercent(snapshot.periodReturn)}`,
    `coinAPR=${toPercent(snapshot.annualizedApr)}`,
    `coinAPY=${toPercent(snapshot.annualizedApy)}`,
    `chainAPR=${toPercent(snapshot.chainApr)}`,
    `阈值=${toPercent(threshold)}`
  ].join('\n');
}

function hasTelegramConfig(config) {
  return Boolean(config.telegramBotToken && config.telegramChatId);
}

export async function collectSnapshot(config) {
  const [marketPrice, rateInfo] = await Promise.all([
    getSpotPrice({
      symbol: config.symbol,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs
    }),
    getLatestRateHistory({
      earnBaseUrl: config.earnBaseUrl,
      projectId: config.projectId,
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
    `开始监控: ${config.symbol}, interval=${config.intervalMs}ms, redeemDays=${config.redeemDays}, alertThreshold=${toPercent(config.alertThreshold)}\n`
  );

  let wasAboveThreshold = false;
  let lastAlertAt = 0;

  while (true) {
    try {
      const snapshot = await collectSnapshot(config);
      process.stdout.write(`${formatSnapshotLine(snapshot, config)}\n`);

      const shouldAlert = shouldTriggerAprAlert({
        apr: snapshot.annualizedApr,
        threshold: config.alertThreshold,
        lastAlertAt,
        now: snapshot.now,
        cooldownMs: config.alertCooldownMs,
        wasAboveThreshold
      });

      if (shouldAlert) {
        if (hasTelegramConfig(config)) {
          const message = buildAprAlertMessage({
            symbol: config.symbol,
            redeemDays: config.redeemDays,
            threshold: config.alertThreshold,
            snapshot
          });

          try {
            await sendTelegramMessage({
              botToken: config.telegramBotToken,
              chatId: config.telegramChatId,
              text: message,
              baseUrl: config.telegramBaseUrl,
              timeoutMs: config.timeoutMs
            });
            process.stdout.write(
              `[${formatTime(snapshot.now)}] 已发送 Telegram APR 告警\n`
            );
            lastAlertAt = snapshot.now;
          } catch (error) {
            process.stderr.write(
              `[${formatTime(snapshot.now)}] Telegram 发送失败: ${error.message}\n`
            );
          }
        } else {
          process.stderr.write(
            `[${formatTime(snapshot.now)}] APR 超过阈值但未配置 Telegram（TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID）\n`
          );
          lastAlertAt = snapshot.now;
        }
      }

      wasAboveThreshold = snapshot.annualizedApr >= config.alertThreshold;
    } catch (error) {
      process.stderr.write(`[${formatTime()}] 监控异常: ${error.message}\n`);
    }

    if (config.once) {
      return;
    }

    await sleep(config.intervalMs);
  }
}
