function findFirstPositiveNumberByKeys(input, keys) {
  if (!input || typeof input !== 'object') {
    return null;
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      const value = findFirstPositiveNumberByKeys(item, keys);
      if (value !== null) {
        return value;
      }
    }
    return null;
  }

  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      const value = Number(input[key]);
      if (Number.isFinite(value) && value > 0) {
        return value;
      }
    }
  }

  for (const value of Object.values(input)) {
    const next = findFirstPositiveNumberByKeys(value, keys);
    if (next !== null) {
      return next;
    }
  }

  return null;
}

function findFirstTimestamp(input) {
  if (!input || typeof input !== 'object') {
    return null;
  }

  if (Array.isArray(input)) {
    for (const item of input) {
      const value = findFirstTimestamp(item);
      if (value !== null) {
        return value;
      }
    }
    return null;
  }

  const keys = ['time', 'updateTime', 'updatedAt', 'timestamp'];
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      const value = Number(input[key]);
      if (Number.isFinite(value) && value > 0) {
        return value;
      }
    }
  }

  for (const value of Object.values(input)) {
    const next = findFirstTimestamp(value);
    if (next !== null) {
      return next;
    }
  }

  return null;
}

export function extractExchangeRateFromProjectDetail(payload) {
  const exchangeRate = findFirstPositiveNumberByKeys(payload, ['exchangeRate']);
  if (exchangeRate === null) {
    throw new Error(`未找到有效 exchangeRate: ${JSON.stringify(payload)}`);
  }
  return exchangeRate;
}

export function extractAprFromProjectDetail(payload) {
  return findFirstPositiveNumberByKeys(payload, [
    'annualPercentageRate',
    'apr',
    'apy',
    'yieldRate'
  ]);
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
  earnBaseUrl = 'https://www.binance.com',
  projectId = 'BNSOL',
  timeoutMs = 10_000,
  fetchImpl,
  now = () => Date.now()
}) {
  const url = new URL(
    '/bapi/earn/v1/friendly/earn/restaking/project/detail',
    earnBaseUrl
  );
  if (projectId) {
    url.searchParams.set('projectId', projectId);
  }

  const data = await requestJson({
    url: url.toString(),
    timeoutMs,
    fetchImpl
  });

  return {
    exchangeRate: extractExchangeRateFromProjectDetail(data),
    annualPercentageRate: extractAprFromProjectDetail(data),
    time: findFirstTimestamp(data) ?? now()
  };
}
