import { contentSchemas } from "@kcf/contracts";
import {
  getIndianStocks,
  getUSStocks,
  INDIAN_STOCK_DEFINITIONS,
  US_STOCK_DEFINITIONS,
  type StockQuote,
} from "../../integrations/market-data.js";
import { unprocessable } from "../../shared/errors.js";
import { resolveUnitOfWork, type StoreInput } from "../../uow.js";
import { getAllMarketStatus } from "./market-hours.js";

export interface TickerProviders {
  indian: (isOpen?: boolean) => Promise<StockQuote[] | any[]>;
  us: (isOpen?: boolean) => Promise<StockQuote[] | any[]>;
}

export function validateSymbols(input: unknown) {
  const payload = contentSchemas["ticker-config"].parse(input);
  if (
    payload.indianSymbols.some(
      (s: string) => !INDIAN_STOCK_DEFINITIONS.some((d) => d.symbol === s),
    ) ||
    payload.usSymbols.some(
      (s: string) => !US_STOCK_DEFINITIONS.some((d) => d.symbol === s),
    )
  ) {
    throw unprocessable("Choose ticker symbols from the supported watchlist");
  }
}

export function createTicker(
  store: StoreInput,
  providers: TickerProviders = { indian: getIndianStocks, us: getUSStocks },
) {
  const uow = resolveUnitOfWork(store);
  let last: any[] = [];
  let lastUpdated: string | null = null;
  let lastFetch = 0;
  let lastFailed = true;
  let inflight: Promise<void> | null = null;

  return async () => {
    const settings = await uow.content.getPublishedSingleton<{
      enabled: boolean;
      disclosure: string;
      indianSymbols: string[];
      usSymbols: string[];
    }>("ticker-config");
    if (!settings?.enabled) return { enabled: false, stocks: [] };

    const marketStatus = getAllMarketStatus();
    if (Date.now() - lastFetch > 60000) {
      if (!inflight) {
        inflight = (async () => {
          const results = await Promise.allSettled([
            providers.indian(marketStatus.nse.isOpen),
            providers.us(marketStatus.us.isOpen),
          ]);
          const rows = results
            .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
            .filter((r: any) => Number.isFinite(r.price) && r.price > 0);
          const fresh = new Map(
            rows.map((r: any) => [r.market + ":" + r.symbol, r]),
          );
          last = [
            ...rows,
            ...last
              .filter((r) => !fresh.has(r.market + ":" + r.symbol))
              .map((r) => ({ ...r, stale: true })),
          ];
          lastFailed =
            results.some((r) => r.status === "rejected") ||
            !rows.length ||
            last.some((r) => r.error || r.stale);
          const timestamps = rows
            .filter((r) => !r.stale && !r.error)
            .map((r) => Date.parse(r.lastUpdated))
            .filter(Number.isFinite);
          if (timestamps.length) {
            lastUpdated = new Date(Math.min(...timestamps)).toISOString();
          }
          lastFetch = Date.now();
        })().finally(() => {
          inflight = null;
        });
      }
      await inflight;
    }

    const stocks = last.filter((s) =>
      (s.market === "IN"
        ? settings.indianSymbols
        : settings.usSymbols
      ).includes(s.symbol),
    );
    return {
      enabled: true,
      disclosure: settings.disclosure,
      stocks,
      lastUpdated,
      stale:
        lastFailed || !stocks.length || stocks.some((s) => s.error || s.stale),
      marketStatus,
    };
  };
}
