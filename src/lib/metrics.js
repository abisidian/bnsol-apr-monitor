function ensurePositive(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} 必须是正数`);
  }
}

export function calculateMetrics({ marketPrice, exchangeRate, redeemDays = 4 }) {
  ensurePositive(marketPrice, 'marketPrice');
  ensurePositive(exchangeRate, 'exchangeRate');
  ensurePositive(redeemDays, 'redeemDays');

  const periodReturn = exchangeRate / marketPrice - 1;
  const annualizedApr = periodReturn * (365 / redeemDays);
  const annualizedApy =
    periodReturn <= -1 ? -1 : Math.pow(1 + periodReturn, 365 / redeemDays) - 1;
  const discount = exchangeRate - marketPrice;

  return {
    periodReturn,
    annualizedApr,
    annualizedApy,
    discount
  };
}
