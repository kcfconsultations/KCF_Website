/**
 * Indian Equities Data Provider (NSE)
 * Resolves 25 key NSE stocks using Yahoo Finance market data endpoints.
 */

export const INDIAN_STOCK_DEFINITIONS = [
  { symbol: 'RELIANCE', querySymbol: 'RELIANCE.NS', name: 'Reliance Industries' },
  { symbol: 'TCS', querySymbol: 'TCS.NS', name: 'Tata Consultancy Services' },
  { symbol: 'HDFCBANK', querySymbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
  { symbol: 'INFY', querySymbol: 'INFY.NS', name: 'Infosys' },
  { symbol: 'ICICIBANK', querySymbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
  { symbol: 'SBIN', querySymbol: 'SBIN.NS', name: 'State Bank of India' },
  { symbol: 'BHARTIARTL', querySymbol: 'BHARTIARTL.NS', name: 'Bharti Airtel' },
  { symbol: 'ITC', querySymbol: 'ITC.NS', name: 'ITC Limited' },
  { symbol: 'LT', querySymbol: 'LT.NS', name: 'Larsen & Toubro' },
  { symbol: 'AXISBANK', querySymbol: 'AXISBANK.NS', name: 'Axis Bank' },
  { symbol: 'KOTAKBANK', querySymbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank' },
  { symbol: 'HINDUNILVR', querySymbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever' },
  { symbol: 'BAJFINANCE', querySymbol: 'BAJFINANCE.NS', name: 'Bajaj Finance' },
  { symbol: 'MARUTI', querySymbol: 'MARUTI.NS', name: 'Maruti Suzuki' },
  { symbol: 'SUNPHARMA', querySymbol: 'SUNPHARMA.NS', name: 'Sun Pharma' },
  { symbol: 'ADANIENT', querySymbol: 'ADANIENT.NS', name: 'Adani Enterprises' },
  { symbol: 'TATAMOTORS', querySymbol: 'TMPV.NS', name: 'Tata Motors' },
  { symbol: 'WIPRO', querySymbol: 'WIPRO.NS', name: 'Wipro' },
  { symbol: 'HCLTECH', querySymbol: 'HCLTECH.NS', name: 'HCL Technologies' },
  { symbol: 'NTPC', querySymbol: 'NTPC.NS', name: 'NTPC Limited' },
  { symbol: 'POWERGRID', querySymbol: 'POWERGRID.NS', name: 'Power Grid Corporation' },
  { symbol: 'ASIANPAINT', querySymbol: 'ASIANPAINT.NS', name: 'Asian Paints' },
  { symbol: 'TITAN', querySymbol: 'TITAN.NS', name: 'Titan Company' },
  { symbol: 'ULTRACEMCO', querySymbol: 'ULTRACEMCO.NS', name: 'UltraTech Cement' },
  { symbol: 'ONGC', querySymbol: 'ONGC.NS', name: 'Oil & Natural Gas Corp' },
];

// In-memory cache for Indian stocks
let indianStocksCache = {
  data: [],
  lastUpdated: 0,
  isFetching: false
};

/**
 * Fetch a single Indian stock from Yahoo Finance
 */
async function fetchSingleStock(def, isOpen) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${def.querySymbol}?interval=1d`;
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      }
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${def.querySymbol}`);
    }
    
    const json = await response.json();
    const meta = json?.chart?.result?.[0]?.meta;
    
    if (!meta || typeof meta.regularMarketPrice !== 'number') {
      throw new Error(`Invalid data payload for ${def.querySymbol}`);
    }
    
    const price = +(meta.regularMarketPrice).toFixed(2);
    const prevClose = typeof meta.chartPreviousClose === 'number' 
      ? meta.chartPreviousClose 
      : (typeof meta.previousClose === 'number' ? meta.previousClose : price);
      
    const change = +(price - prevClose).toFixed(2);
    const changePercent = prevClose > 0 ? +((change / prevClose) * 100).toFixed(2) : 0;
    
    return {
      symbol: def.symbol,
      querySymbol: def.querySymbol,
      name: def.name,
      market: 'IN',
      currency: 'INR',
      price,
      previousClose: prevClose,
      change,
      changePercent,
      isUp: change >= 0,
      marketOpen: isOpen,
      lastUpdated: new Date().toISOString(),
      stale: false
    };
  } catch (error) {
    // Check if we have previous cached data for this symbol
    const prevItem = indianStocksCache.data.find(s => s.symbol === def.symbol);
    if (prevItem) {
      return {
        ...prevItem,
        marketOpen: isOpen,
        stale: true
      };
    }
    
    // Return graceful placeholder without crashing
    return {
      symbol: def.symbol,
      querySymbol: def.querySymbol,
      name: def.name,
      market: 'IN',
      currency: 'INR',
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
 * Fetch all 25 Indian NSE stocks
 */
export async function getIndianStocks(isOpen = false, forceRefresh = false) {
  const now = Date.now();
  const cacheAge = now - indianStocksCache.lastUpdated;
  const CACHE_TTL = isOpen ? 20000 : 120000; // 20s if open, 2m if closed
  
  if (!forceRefresh && indianStocksCache.data.length === 25 && cacheAge < CACHE_TTL) {
    return indianStocksCache.data.map(item => ({ ...item, marketOpen: isOpen }));
  }
  
  if (indianStocksCache.isFetching) {
    return indianStocksCache.data;
  }
  
  indianStocksCache.isFetching = true;
  
  try {
    const promises = INDIAN_STOCK_DEFINITIONS.map(def => fetchSingleStock(def, isOpen));
    const results = await Promise.all(promises);
    
    // Check if all are valid
    const validCount = results.filter(r => r.price > 0).length;
    if (validCount > 0) {
      indianStocksCache.data = results;
      indianStocksCache.lastUpdated = now;
    }
    
    return indianStocksCache.data.length ? indianStocksCache.data : results;
  } finally {
    indianStocksCache.isFetching = false;
  }
}
