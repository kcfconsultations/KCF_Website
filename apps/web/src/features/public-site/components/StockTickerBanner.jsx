import { api } from "../../../shared/api/client.js";
import {useEffect,useState} from 'react';
import { useContent } from '../content/ContentProvider.jsx';
import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

const STATIC_SNAPSHOT_LABEL = 'Static Cloudflare Pages snapshot';

const staticIndianStocks = [
  ['RELIANCE', 'Reliance Industries', 2865.40, 18.20, 0.64],
  ['TCS', 'Tata Consultancy Services', 4128.75, -22.15, -0.53],
  ['HDFCBANK', 'HDFC Bank', 1694.30, 9.45, 0.56],
  ['INFY', 'Infosys', 1538.60, -6.80, -0.44],
  ['ICICIBANK', 'ICICI Bank', 1184.25, 7.15, 0.61],
  ['SBIN', 'State Bank of India', 824.10, 4.60, 0.56],
  ['BHARTIARTL', 'Bharti Airtel', 1492.80, 11.35, 0.77],
  ['ITC', 'ITC Limited', 496.55, -1.20, -0.24],
  ['LT', 'Larsen & Toubro', 3586.25, 24.75, 0.70],
  ['AXISBANK', 'Axis Bank', 1172.90, -5.35, -0.45],
  ['KOTAKBANK', 'Kotak Mahindra Bank', 1818.40, 8.90, 0.49],
  ['HINDUNILVR', 'Hindustan Unilever', 2476.35, -13.65, -0.55],
  ['BAJFINANCE', 'Bajaj Finance', 7214.50, 42.80, 0.60],
  ['MARUTI', 'Maruti Suzuki', 12480.00, 96.50, 0.78],
  ['SUNPHARMA', 'Sun Pharma', 1712.45, 10.15, 0.60],
  ['ADANIENT', 'Adani Enterprises', 3058.70, -28.40, -0.92],
  ['TATAMOTORS', 'Tata Motors', 978.20, 6.75, 0.69],
  ['WIPRO', 'Wipro', 542.15, -2.35, -0.43],
  ['HCLTECH', 'HCL Technologies', 1656.90, 12.10, 0.74],
  ['NTPC', 'NTPC Limited', 411.35, 2.45, 0.60],
  ['POWERGRID', 'Power Grid Corporation', 336.80, 1.60, 0.48],
  ['ASIANPAINT', 'Asian Paints', 2924.65, -16.30, -0.55],
  ['TITAN', 'Titan Company', 3582.10, 21.85, 0.61],
  ['ULTRACEMCO', 'UltraTech Cement', 11426.20, 74.60, 0.66],
  ['ONGC', 'Oil & Natural Gas Corp', 286.45, -1.85, -0.64],
];

const staticUSStocks = [
  ['AAPL', 'Apple Inc.', 229.35, 1.42, 0.62],
  ['MSFT', 'Microsoft Corporation', 421.70, -2.85, -0.67],
  ['NVDA', 'NVIDIA Corporation', 126.45, 2.18, 1.75],
  ['GOOGL', 'Alphabet Inc.', 171.25, 0.94, 0.55],
  ['AMZN', 'Amazon.com Inc.', 186.90, -1.12, -0.60],
  ['META', 'Meta Platforms Inc.', 514.80, 4.45, 0.87],
  ['TSLA', 'Tesla Inc.', 238.65, -3.40, -1.40],
  ['AVGO', 'Broadcom Inc.', 172.35, 1.36, 0.80],
  ['AMD', 'Advanced Micro Devices', 156.40, 2.05, 1.33],
  ['NFLX', 'Netflix Inc.', 692.15, -5.75, -0.82],
  ['ORCL', 'Oracle Corporation', 137.20, 0.72, 0.53],
  ['CRM', 'Salesforce Inc.', 256.85, -1.90, -0.73],
  ['ADBE', 'Adobe Inc.', 563.30, 3.10, 0.55],
  ['INTC', 'Intel Corporation', 31.45, -0.28, -0.88],
  ['QCOM', 'Qualcomm Inc.', 174.55, 1.64, 0.95],
  ['JPM', 'JPMorgan Chase & Co.', 211.25, 1.05, 0.50],
  ['V', 'Visa Inc.', 284.40, -1.20, -0.42],
  ['MA', 'Mastercard Inc.', 462.75, 2.30, 0.50],
  ['WMT', 'Walmart Inc.', 72.85, 0.38, 0.52],
  ['COST', 'Costco Wholesale', 891.10, -4.90, -0.55],
  ['KO', 'The Coca-Cola Company', 68.30, 0.22, 0.32],
  ['PEP', 'PepsiCo Inc.', 173.45, -0.84, -0.48],
  ['MCD', "McDonald's Corporation", 288.20, 1.35, 0.47],
  ['NKE', 'Nike Inc.', 84.60, -0.65, -0.76],
  ['DIS', 'The Walt Disney Company', 96.75, 0.58, 0.60],
];

const stocks = [
  ...staticIndianStocks.map(([symbol, name, price, change, changePercent]) => ({
    symbol,
    name,
    market: 'IN',
    currency: 'INR',
    price,
    change,
    changePercent,
    isUp: change >= 0,
    lastUpdated: STATIC_SNAPSHOT_LABEL,
  })),
  ...staticUSStocks.map(([symbol, name, price, change, changePercent]) => ({
    symbol,
    name,
    market: 'US',
    currency: 'USD',
    price,
    change,
    changePercent,
    isUp: change >= 0,
    lastUpdated: STATIC_SNAPSHOT_LABEL,
  })),
];

export default function StockTickerBanner() {
  const config = useContent('ticker-config');
  const [remote, setRemote] = useState(null);

  useEffect(() => {
    let active = true;
    const refresh = () =>
      api('/public/ticker')
        .then((data) => {
          if (active) setRemote(data);
        })
        .catch(() => {
          if (active) setRemote((previous) => (previous ? { ...previous, stale: true } : null));
        });

    void refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [config.enabled, config.indianSymbols, config.usSymbols]);

  const shownStocks = (remote?.stocks?.length ? remote.stocks : stocks).filter((s) =>
    (s.market === 'IN' ? config.indianSymbols : config.usSymbols).includes(s.symbol),
  );

  if (!config.enabled || remote?.enabled === false) return null;

  const headerNotice = remote?.stocks?.length
    ? config.disclosure +
      (remote.stale ? ' — stale data' : '') +
      (remote.lastUpdated ? ' · Updated ' + new Date(remote.lastUpdated).toLocaleString() : '')
    : 'Static market snapshot — not live prices';

  return (
    <section
      data-component="stock-ticker"
      aria-label={remote?.stocks?.length ? config.disclosure : 'Static market snapshot — not live prices'}
      className="relative py-2.5 bg-[#060609] border-b border-zinc-800/80 overflow-hidden select-none"
    >
      <p className="text-center text-xs text-zinc-400">{headerNotice}</p>
      
      {/* Side gradient feathering */}
      <div className="absolute left-0 inset-y-0 w-20 sm:w-28 bg-gradient-to-r from-[#060609] via-[#060609]/95 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-20 sm:w-28 bg-gradient-to-l from-[#060609] via-[#060609]/95 to-transparent z-10 pointer-events-none" />

      {/* Ticker Row */}
      <div className="flex items-center">

        {/* Scrolling Continuous Ticker Track */}
        <ul data-part="ticker-track" className="flex whitespace-nowrap animate-marquee hover:[animation-play-state:paused] cursor-pointer">
          {/* Duplicated list creates the infinite looping ticker */}
          {[...shownStocks, ...shownStocks].map((stock, idx) => {
            const isIndian = stock.market === 'IN';
            const currencySymbol = isIndian ? '₹' : '$';
            const isPositive = stock.isUp;
            const formattedPrice = isIndian
              ? stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : stock.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            
            const formattedChange = (stock.change >= 0 ? '+' : '') + stock.change.toFixed(2);
            const formattedPercent = (stock.changePercent >= 0 ? '+' : '') + stock.changePercent.toFixed(2) + '%';

            return (
              <li
                key={`${stock.market}-${stock.symbol}-${idx}`}
                data-part="stock-quote"
                data-symbol={stock.symbol}
                aria-hidden={idx >= shownStocks.length}
                className="inline-flex items-center gap-2.5 mx-3 px-3 py-1.5 rounded-lg bg-zinc-950/70 border border-zinc-800/70 hover:border-zinc-700 hover:bg-zinc-900/80 transition-colors text-xs font-mono group"
                title={`${stock.name} (${stock.market === 'IN' ? 'National Stock Exchange of India' : 'US Market'}) - ${stock.lastUpdated}`}
              >
                {/* Market Flag / Indicator Pill */}
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                  isIndian 
                    ? 'bg-amber-950/30 text-amber-400/90 border-amber-800/30' 
                    : 'bg-blue-950/30 text-blue-400/90 border-blue-800/30'
                }`}>
                  {stock.market}
                </span>

                {/* Stock Symbol */}
                <span className="font-bold text-zinc-200 tracking-wide group-hover:text-white transition-colors">
                  {stock.symbol}
                </span>

                {/* Current Price with proper currency */}
                <span className="text-zinc-100 font-medium">
                  {currencySymbol}{formattedPrice}
                </span>

                {/* Net Change */}
                <span className="hidden sm:inline text-[11px] text-zinc-400">
                  {currencySymbol}{formattedChange}
                </span>

                {/* Change Percent Pill */}
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    isPositive
                      ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-800/40'
                      : 'text-red-400 bg-red-950/40 border border-red-800/40'
                  }`}
                >
                  {isPositive ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  <span>{formattedPercent}</span>
                </span>
              </li>
            );
          })}
        </ul>

      </div>

    </section>
  );
}
