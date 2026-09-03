/**
 * US / International Equities Data Provider
 * Supports Finnhub API (using FINNHUB_API_KEY) with Yahoo Finance US feed fallback.
 */

export const US_STOCK_DEFINITIONS = [
  { symbol: 'AAPL', name: 'Apple Inc.' },
  { symbol: 'MSFT', name: 'Microsoft Corporation' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.' },
  { symbol: 'META', name: 'Meta Platforms Inc.' },
  { symbol: 'TSLA', name: 'Tesla Inc.' },
  { symbol: 'AVGO', name: 'Broadcom Inc.' },
  { symbol: 'AMD', name: 'Advanced Micro Devices' },
  { symbol: 'NFLX', name: 'Netflix Inc.' },
  { symbol: 'ORCL', name: 'Oracle Corporation' },
  { symbol: 'CRM', name: 'Salesforce Inc.' },
  { symbol: 'ADBE', name: 'Adobe Inc.' },
  { symbol: 'INTC', name: 'Intel Corporation' },
  { symbol: 'QCOM', name: 'Qualcomm Inc.' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.' },
  { symbol: 'V', name: 'Visa Inc.' },
  { symbol: 'MA', name: 'Mastercard Inc.' },
  { symbol: 'WMT', name: 'Walmart Inc.' },
  { symbol: 'COST', name: 'Costco Wholesale' },
  { symbol: 'KO', name: 'The Coca-Cola Company' },
  { symbol: 'PEP', name: 'PepsiCo Inc.' },
  { symbol: 'MCD', name: "McDonald's Corporation" },
  { symbol: 'NKE', name: 'Nike Inc.' },
  { symbol: 'DIS', name: 'The Walt Disney Company' },
];

// In-memory cache for US stocks
let usStocksCache = {
  data: [],
  lastUpdated: 0,
  isFetching: false
};

/**
 * Fetch a single US stock via Finnhub
 */
async function fetchFinnhubStock(symbol, apiKey) {
  const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  
  const response = await fetch(url, { signal: controller.signal });
  clearTimeout(timeoutId);
  
  if (!response.ok) {
    throw new Error(`Finnhub HTTP ${response.status}`);
  }
  
  const data = await response.json();
  // Finnhub format: c (current), d (change), dp (percent change), pc (prev close)
  if (typeof data.c !== 'number' || data.c === 0) {
    throw new Error(`Finnhub returned empty/zero for ${symbol}`);
  }
  
  const price = +(data.c).toFixed(2);
  const change = +(data.d || 0).toFixed(2);
  const changePercent = +(data.dp || 0).toFixed(2);
  const prevClose = +(data.pc || price).toFixed(2);
  
  return { price, change, changePercent, prevClose };
}

/**
 * Fetch a single US stock via Yahoo Finance
 */
async function fetchYahooStock(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  
  const response = await fetch(url, {
    signal: controller.signal,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json'
    }
  });
  clearTimeout(timeoutId);
  
  if (!response.ok) {
    throw new Error(`Yahoo HTTP ${response.status}`);
  }
  
  const json = await response.json();
  const meta = json?.chart?.result?.[0]?.meta;
  
  if (!meta || typeof meta.regularMarketPrice !== 'number') {
    throw new Error(`Invalid Yahoo payload for ${symbol}`);
  }
  
  const price = +(meta.regularMarketPrice).toFixed(2);
  const prevClose = typeof meta.chartPreviousClose === 'number'
    ? meta.chartPreviousClose
    : (typeof meta.previousClose === 'number' ? meta.previousClose : price);
    
  const change = +(price - prevClose).toFixed(2);
  const changePercent = prevClose > 0 ? +((change / prevClose) * 100).toFixed(2) : 0;
  
  return { price, change, changePercent, prevClose };
}

/**
 * Fetch a single US stock with Finnhub / fallback
 */
async function fetchSingleUSStock(def, isOpen, apiKey) {
  try {
    let quote;
    let providerUsed = 'yahoo';
    
    if (apiKey && apiKey !== 'your_finnhub_api_key_here' && apiKey.trim().length > 5) {
      try {
        quote = await fetchFinnhubStock(def.symbol, apiKey);
        providerUsed = 'finnhub';
      } catch (finnhubErr) {
        // Fallback to Yahoo if Finnhub fails / rate limits
        quote = await fetchYahooStock(def.symbol);
      }
    } else {
      quote = await fetchYahooStock(def.symbol);
    }
    
    return {
      symbol: def.symbol,
      querySymbol: def.symbol,
      name: def.name,
      market: 'US',
      currency: 'USD',
      price: quote.price,
      previousClose: quote.prevClose,
      change: quote.change,
      changePercent: quote.changePercent,
      isUp: quote.change >= 0,
      marketOpen: isOpen,
      provider: providerUsed,
      lastUpdated: new Date().toISOString(),
      stale: false
    };
  } catch (error) {
    const prevItem = usStocksCache.data.find(s => s.symbol === def.symbol);
    if (prevItem) {
      return {
        ...prevItem,
        marketOpen: isOpen,
        stale: true
      };
    }
    
    return {
      symbol: def.symbol,
      querySymbol: def.symbol,
      name: def.name,
      market: 'US',
      currency: 'USD',
      price: 0,
      previousClose: 0,
      change: 0,
      changePercent: 0,
      isUp: true,
      marketOpen: isOpen,
      lastUpdated: new Date().toISOString(),
      stale: true,
      error: error.message
    };
  }
}

/**
 * Fetch all 25 US stocks
 */
export async function getUSStocks(isOpen = false, forceRefresh = false) {
  const now = Date.now();
  const cacheAge = now - usStocksCache.lastUpdated;
  const CACHE_TTL = isOpen ? 20000 : 120000; // 20s if open, 2m if closed
  
  if (!forceRefresh && usStocksCache.data.length === 25 && cacheAge < CACHE_TTL) {
    return usStocksCache.data.map(item => ({ ...item, marketOpen: isOpen }));
  }
  
  if (usStocksCache.isFetching) {
    return usStocksCache.data;
  }
  
  usStocksCache.isFetching = true;
  const apiKey = process.env.FINNHUB_API_KEY;
  
  try {
    const promises = US_STOCK_DEFINITIONS.map(def => fetchSingleUSStock(def, isOpen, apiKey));
    const results = await Promise.all(promises);
    
    const validCount = results.filter(r => r.price > 0).length;
    if (validCount > 0) {
      usStocksCache.data = results;
      usStocksCache.lastUpdated = now;
    }
    
    return usStocksCache.data.length ? usStocksCache.data : results;
  } finally {
    usStocksCache.isFetching = false;
  }
}
