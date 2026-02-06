import crypto from 'node:crypto';

function buildQuery(params) {
  return Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
}

export function buildSignedQuery({ params, secret }) {
  if (!secret) {
    throw new Error('缺少 API Secret');
  }

  const query = buildQuery(params);
  const signature = crypto.createHmac('sha256', secret).update(query).digest('hex');
  return `${query}&signature=${signature}`;
}

export function pickLatestRateRecord(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('兑换率历史数据为空');
  }

  let latest = rows[0];
  for (const row of rows.slice(1)) {
    if (Number(row.time) > Number(latest.time)) {
      latest = row;
    }
  }

  const exchangeRate = Number(latest.exchangeRate);
  const annualPercentageRate = Number(latest.annualPercentageRate);
  const time = Number(latest.time);

  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    throw new Error(`无效 exchangeRate: ${latest.exchangeRate}`);
  }

  if (!Number.isFinite(annualPercentageRate) || annualPercentageRate < 0) {
    throw new Error(`无效 annualPercentageRate: ${latest.annualPercentageRate}`);
  }

  return {
    exchangeRate,
    annualPercentageRate,
    time
  };
}

async function requestJson({ url, headers = {}, timeoutMs = 10_000, fetchImpl = fetch }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers,
      signal: controller.signal
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '');
      throw new Error(`请求失败 ${response.status}: ${bodyText}`);
    }

    return await response.json();
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw new Error(`请求超时: ${url}`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getSpotPrice({
  symbol = 'BNSOLSOL',
  baseUrl = 'https://api.binance.com',
  timeoutMs = 10_000,
  fetchImpl
}) {
  const url = `${baseUrl}/api/v3/ticker/price?symbol=${encodeURIComponent(symbol)}`;
  const data = await requestJson({ url, timeoutMs, fetchImpl });
  const price = Number(data?.price);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`无效市价返回: ${JSON.stringify(data)}`);
  }

  return price;
}

export async function getLatestRateHistory({
  apiKey,
  apiSecret,
  baseUrl = 'https://api.binance.com',
  recvWindow = 5_000,
  timeoutMs = 10_000,
  fetchImpl,
  now = () => Date.now()
}) {
  if (!apiKey) {
    throw new Error('缺少 BINANCE_API_KEY');
  }
  if (!apiSecret) {
    throw new Error('缺少 BINANCE_API_SECRET');
  }

  const query = buildSignedQuery({
    params: {
      recvWindow,
      size: 1,
      timestamp: now()
    },
    secret: apiSecret
  });

  const url = `${baseUrl}/sapi/v1/sol-staking/sol/history/rateHistory?${query}`;
  const data = await requestJson({
    url,
    timeoutMs,
    headers: {
      'X-MBX-APIKEY': apiKey
    },
    fetchImpl
  });

  const rows = Array.isArray(data) ? data : data?.rows;
  return pickLatestRateRecord(rows);
}
