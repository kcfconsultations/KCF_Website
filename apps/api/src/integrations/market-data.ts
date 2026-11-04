import { config } from "../config/env.js";

export interface StockDefinition {
  symbol: string;
  querySymbol: string;
  name: string;
}

export interface StockQuote {
  symbol: string;
  querySymbol: string;
  name: string;
  market: "IN" | "US";
  currency: "INR" | "USD";
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  isUp: boolean;
  marketOpen: boolean;
  provider?: "finnhub" | "yahoo";
  lastUpdated: string;
  stale: boolean;
  error?: string;
}

interface ParsedPriceQuote {
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
}

const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  Accept: "application/json",
};

export const INDIAN_STOCK_DEFINITIONS: readonly StockDefinition[] = [
  { symbol: "RELIANCE", querySymbol: "RELIANCE.NS", name: "Reliance Industries" },
  { symbol: "TCS", querySymbol: "TCS.NS", name: "Tata Consultancy Services" },
  { symbol: "HDFCBANK", querySymbol: "HDFCBANK.NS", name: "HDFC Bank" },
  { symbol: "INFY", querySymbol: "INFY.NS", name: "Infosys" },
  { symbol: "ICICIBANK", querySymbol: "ICICIBANK.NS", name: "ICICI Bank" },
  { symbol: "SBIN", querySymbol: "SBIN.NS", name: "State Bank of India" },
  { symbol: "BHARTIARTL", querySymbol: "BHARTIARTL.NS", name: "Bharti Airtel" },
  { symbol: "ITC", querySymbol: "ITC.NS", name: "ITC Limited" },
  { symbol: "LT", querySymbol: "LT.NS", name: "Larsen & Toubro" },
  { symbol: "AXISBANK", querySymbol: "AXISBANK.NS", name: "Axis Bank" },
  { symbol: "KOTAKBANK", querySymbol: "KOTAKBANK.NS", name: "Kotak Mahindra Bank" },
  { symbol: "HINDUNILVR", querySymbol: "HINDUNILVR.NS", name: "Hindustan Unilever" },
  { symbol: "BAJFINANCE", querySymbol: "BAJFINANCE.NS", name: "Bajaj Finance" },
  { symbol: "MARUTI", querySymbol: "MARUTI.NS", name: "Maruti Suzuki" },
  { symbol: "SUNPHARMA", querySymbol: "SUNPHARMA.NS", name: "Sun Pharma" },
  { symbol: "ADANIENT", querySymbol: "ADANIENT.NS", name: "Adani Enterprises" },
  { symbol: "TATAMOTORS", querySymbol: "TMPV.NS", name: "Tata Motors" },
  { symbol: "WIPRO", querySymbol: "WIPRO.NS", name: "Wipro" },
  { symbol: "HCLTECH", querySymbol: "HCLTECH.NS", name: "HCL Technologies" },
  { symbol: "NTPC", querySymbol: "NTPC.NS", name: "NTPC Limited" },
  { symbol: "POWERGRID", querySymbol: "POWERGRID.NS", name: "Power Grid Corporation" },
  { symbol: "ASIANPAINT", querySymbol: "ASIANPAINT.NS", name: "Asian Paints" },
  { symbol: "TITAN", querySymbol: "TITAN.NS", name: "Titan Company" },
  { symbol: "ULTRACEMCO", querySymbol: "ULTRACEMCO.NS", name: "UltraTech Cement" },
  { symbol: "ONGC", querySymbol: "ONGC.NS", name: "Oil & Natural Gas Corp" },
];

export const US_STOCK_DEFINITIONS: readonly StockDefinition[] = [
  { symbol: "AAPL", querySymbol: "AAPL", name: "Apple Inc." },
  { symbol: "MSFT", querySymbol: "MSFT", name: "Microsoft Corporation" },
  { symbol: "NVDA", querySymbol: "NVDA", name: "NVIDIA Corporation" },
  { symbol: "GOOGL", querySymbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AMZN", querySymbol: "AMZN", name: "Amazon.com Inc." },
  { symbol: "META", querySymbol: "META", name: "Meta Platforms Inc." },
  { symbol: "TSLA", querySymbol: "TSLA", name: "Tesla Inc." },
  { symbol: "AVGO", querySymbol: "AVGO", name: "Broadcom Inc." },
  { symbol: "AMD", querySymbol: "AMD", name: "Advanced Micro Devices" },
  { symbol: "NFLX", querySymbol: "NFLX", name: "Netflix Inc." },
  { symbol: "ORCL", querySymbol: "ORCL", name: "Oracle Corporation" },
  { symbol: "CRM", querySymbol: "CRM", name: "Salesforce Inc." },
  { symbol: "ADBE", querySymbol: "ADBE", name: "Adobe Inc." },
  { symbol: "INTC", querySymbol: "INTC", name: "Intel Corporation" },
  { symbol: "QCOM", querySymbol: "QCOM", name: "Qualcomm Inc." },
  { symbol: "JPM", querySymbol: "JPM", name: "JPMorgan Chase & Co." },
  { symbol: "V", querySymbol: "V", name: "Visa Inc." },
  { symbol: "MA", querySymbol: "MA", name: "Mastercard Inc." },
  { symbol: "WMT", querySymbol: "WMT", name: "Walmart Inc." },
  { symbol: "COST", querySymbol: "COST", name: "Costco Wholesale" },
  { symbol: "KO", querySymbol: "KO", name: "The Coca-Cola Company" },
  { symbol: "PEP", querySymbol: "PEP", name: "PepsiCo Inc." },
  { symbol: "MCD", querySymbol: "MCD", name: "McDonald's Corporation" },
  { symbol: "NKE", querySymbol: "NKE", name: "Nike Inc." },
  { symbol: "DIS", querySymbol: "DIS", name: "The Walt Disney Company" },
];

async function fetchYahooChartQuote(
  querySymbol: string,
): Promise<ParsedPriceQuote> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${querySymbol}?interval=1d`;
  const response = await fetch(url, {
    headers: YAHOO_HEADERS,
    signal: AbortSignal.timeout(6500),
  });
  if (!response.ok) {
    throw new Error(`Yahoo HTTP ${response.status} for ${querySymbol}`);
  }
  const json = (await response.json()) as {
    chart?: {
      result?: Array<{
        meta?: {
          regularMarketPrice?: number;
          chartPreviousClose?: number;
          previousClose?: number;
        };
      }>;
    };
  };
  const meta = json?.chart?.result?.[0]?.meta;
  if (!meta || typeof meta.regularMarketPrice !== "number") {
    throw new Error(`Invalid Yahoo payload for ${querySymbol}`);
  }
  const price = +meta.regularMarketPrice.toFixed(2);
  const prevClose =
    typeof meta.chartPreviousClose === "number"
      ? meta.chartPreviousClose
      : typeof meta.previousClose === "number"
        ? meta.previousClose
        : price;
  const change = +(price - prevClose).toFixed(2);
  const changePercent =
    prevClose > 0 ? +((change / prevClose) * 100).toFixed(2) : 0;
  return { price, prevClose, change, changePercent };
}

async function fetchFinnhubQuote(
  symbol: string,
  apiKey: string,
): Promise<ParsedPriceQuote> {
  const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) {
    throw new Error(`Finnhub HTTP ${response.status}`);
  }
  const data = (await response.json()) as {
    c?: number;
    d?: number;
    dp?: number;
    pc?: number;
  };
  if (typeof data.c !== "number" || data.c === 0) {
    throw new Error(`Finnhub returned empty/zero for ${symbol}`);
  }
  const price = +data.c.toFixed(2);
  const change = +(data.d || 0).toFixed(2);
  const changePercent = +(data.dp || 0).toFixed(2);
  const prevClose = +(data.pc || price).toFixed(2);
  return { price, prevClose, change, changePercent };
}

function placeholderQuote(
  def: StockDefinition,
  market: "IN" | "US",
  currency: "INR" | "USD",
  isOpen: boolean,
  error: unknown,
): StockQuote {
  return {
    symbol: def.symbol,
    querySymbol: def.querySymbol,
    name: def.name,
    market,
    currency,
    price: 0,
    previousClose: 0,
    change: 0,
    changePercent: 0,
    isUp: true,
    marketOpen: isOpen,
    lastUpdated: new Date().toISOString(),
    stale: true,
    error: error instanceof Error ? error.message : String(error),
  };
}

export async function getIndianStocks(isOpen = false): Promise<StockQuote[]> {
  return Promise.all(
    INDIAN_STOCK_DEFINITIONS.map(async (def): Promise<StockQuote> => {
      try {
        const quote = await fetchYahooChartQuote(def.querySymbol);
        return {
          symbol: def.symbol,
          querySymbol: def.querySymbol,
          name: def.name,
          market: "IN",
          currency: "INR",
          price: quote.price,
          previousClose: quote.prevClose,
          change: quote.change,
          changePercent: quote.changePercent,
          isUp: quote.change >= 0,
          marketOpen: isOpen,
          provider: "yahoo",
          lastUpdated: new Date().toISOString(),
          stale: false,
        };
      } catch (error) {
        return placeholderQuote(def, "IN", "INR", isOpen, error);
      }
    }),
  );
}

export async function getUSStocks(isOpen = false): Promise<StockQuote[]> {
  const apiKey = config.FINNHUB_API_KEY.trim();
  const useFinnhub =
    apiKey.length > 5 && apiKey !== "your_finnhub_api_key_here";

  return Promise.all(
    US_STOCK_DEFINITIONS.map(async (def): Promise<StockQuote> => {
      try {
        let quote: ParsedPriceQuote;
        let provider: "finnhub" | "yahoo" = "yahoo";
        if (useFinnhub) {
          try {
            quote = await fetchFinnhubQuote(def.symbol, apiKey);
            provider = "finnhub";
          } catch {
            quote = await fetchYahooChartQuote(def.querySymbol);
          }
        } else {
          quote = await fetchYahooChartQuote(def.querySymbol);
        }
        return {
          symbol: def.symbol,
          querySymbol: def.querySymbol,
          name: def.name,
          market: "US",
          currency: "USD",
          price: quote.price,
          previousClose: quote.prevClose,
          change: quote.change,
          changePercent: quote.changePercent,
          isUp: quote.change >= 0,
          marketOpen: isOpen,
          provider,
          lastUpdated: new Date().toISOString(),
          stale: false,
        };
      } catch (error) {
        return placeholderQuote(def, "US", "USD", isOpen, error);
      }
    }),
  );
}
