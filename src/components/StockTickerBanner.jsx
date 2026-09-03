import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, ArrowDownRight, RefreshCw } from 'lucide-react';

export default function StockTickerBanner() {
  const [stocks, setStocks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const isFetchingRef = useRef(false);
  const abortControllerRef = useRef(null);

  // Centralized stock data fetcher
  const fetchMarketData = async (isInitial = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    // Cancel any previous in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('/api/stocks', {
        signal: abortControllerRef.current.signal,
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data && Array.isArray(data.stocks) && data.stocks.length > 0) {
        setStocks(data.stocks);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('[StockTicker] Live feed update warning:', err.message);
      }
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchMarketData(true);

    // 30 seconds polling interval
    const interval = setInterval(() => {
      fetchMarketData(false);
    }, 30000);

    return () => {
      clearInterval(interval);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <div className="relative py-2.5 bg-[#060609] border-b border-zinc-800/80 overflow-hidden select-none">
      
      {/* Side gradient feathering */}
      <div className="absolute left-0 inset-y-0 w-20 sm:w-28 bg-gradient-to-r from-[#060609] via-[#060609]/95 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 inset-y-0 w-20 sm:w-28 bg-gradient-to-l from-[#060609] via-[#060609]/95 to-transparent z-10 pointer-events-none" />

      {/* Ticker Row */}
      <div className="flex items-center">

        {/* Loading Skeleton */}
        {isLoading && stocks.length === 0 ? (
          <div className="flex items-center gap-4 px-4 py-1 overflow-hidden font-mono text-xs text-zinc-500 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-zinc-400" />
            <span>Connecting to live market feeds (25 NSE + 25 US equities)...</span>
          </div>
        ) : (
          /* Scrolling Continuous Ticker Track */
          <div className="flex whitespace-nowrap animate-marquee hover:[animation-play-state:paused] cursor-pointer">
            {/* Duplicated list creates the infinite looping ticker */}
            {[...stocks, ...stocks].map((stock, idx) => {
              const isIndian = stock.market === 'IN';
              const currencySymbol = isIndian ? '₹' : '$';
              const isPositive = stock.isUp;
              const formattedPrice = isIndian
                ? stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                : stock.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              
              const formattedChange = (stock.change >= 0 ? '+' : '') + stock.change.toFixed(2);
              const formattedPercent = (stock.changePercent >= 0 ? '+' : '') + stock.changePercent.toFixed(2) + '%';

              return (
                <div
                  key={`${stock.market}-${stock.symbol}-${idx}`}
                  className="inline-flex items-center gap-2.5 mx-3 px-3 py-1.5 rounded-lg bg-zinc-950/70 border border-zinc-800/70 hover:border-zinc-700 hover:bg-zinc-900/80 transition-colors text-xs font-mono group"
                  title={`${stock.name} (${stock.market === 'IN' ? 'National Stock Exchange of India' : 'US Market'}) - Last updated: ${stock.lastUpdated}`}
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
                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
}
