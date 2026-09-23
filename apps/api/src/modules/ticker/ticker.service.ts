import {
  HttpError,
  type Database,
} from "../../../../../packages/db/src/index.js";
import { contentSchemas } from "../../../../../packages/contracts/src/index.js";
import { published } from "../content/content.service.js";
import {
  getIndianStocks,
  INDIAN_STOCK_DEFINITIONS,
} from "./providers/indian-stocks.js";
import { getUSStocks, US_STOCK_DEFINITIONS } from "./providers/us-stocks.js";
import { getAllMarketStatus } from "./market-hours.js";
export function validateSymbols(input: unknown) {
  const payload = contentSchemas["ticker-config"].parse(input);
  if (
    payload.indianSymbols.some(
      (s: string) => !INDIAN_STOCK_DEFINITIONS.some((d) => d.symbol === s),
    ) ||
    payload.usSymbols.some(
      (s: string) => !US_STOCK_DEFINITIONS.some((d) => d.symbol === s),
    )
  )
    throw new HttpError(
      422,
      "Choose ticker symbols from the supported watchlist",
    );
}
export function createTicker(
  db: Database,
  providers = { indian: getIndianStocks, us: getUSStocks },
) {
  let last: any[] = [];
  let lastUpdated: string | null = null;
  let lastFetch = 0;
  let lastFailed = true;
  let inflight: Promise<void> | null = null;
  return async () => {
    const settings = (await published(db, "ticker-config"))[0]?.payload;
    if (!settings?.enabled) return { enabled: false, stocks: [] };
    const marketStatus = getAllMarketStatus();
    if (Date.now() - lastFetch > 60000) {
      if (!inflight)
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
          if (timestamps.length)
            lastUpdated = new Date(Math.min(...timestamps)).toISOString();
          lastFetch = Date.now();
        })().finally(() => {
          inflight = null;
        });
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
