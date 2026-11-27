export interface MarketSessionStatus {
  market: "NSE" | "US";
  country: string;
  timezone: string;
  isOpen: boolean;
  session: string;
  localTime: string;
  tradingHours: string;
}

export interface AllMarketsStatus {
  nse: MarketSessionStatus;
  us: MarketSessionStatus;
  anyMarketOpen: boolean;
  timestamp: string;
}

interface MarketScheduleSpec {
  market: "NSE" | "US";
  country: string;
  timezone: string;
  locale: string;
  tradingHours: string;
  preOpenRange: readonly [number, number];
  preOpenLabel: string;
  regularRange: readonly [number, number];
  postCloseRange: readonly [number, number];
  postCloseLabel: string;
}

const NSE_SPEC: MarketScheduleSpec = {
  market: "NSE",
  country: "India",
  timezone: "Asia/Kolkata",
  locale: "en-IN",
  tradingHours: "09:15 - 15:30 IST (Mon-Fri)",
  preOpenRange: [540, 555],
  preOpenLabel: "PRE_OPEN",
  regularRange: [555, 930],
  postCloseRange: [930, 960],
  postCloseLabel: "POST_CLOSE",
};

const US_SPEC: MarketScheduleSpec = {
  market: "US",
  country: "United States",
  timezone: "America/New_York",
  locale: "en-US",
  tradingHours: "09:30 - 16:00 ET (Mon-Fri)",
  preOpenRange: [240, 570],
  preOpenLabel: "PRE_MARKET",
  regularRange: [570, 960],
  postCloseRange: [960, 1200],
  postCloseLabel: "AFTER_HOURS",
};

function computeMarketStatus(
  spec: MarketScheduleSpec,
  now: Date,
): MarketSessionStatus {
  const zonedDate = new Date(
    now.toLocaleString("en-US", { timeZone: spec.timezone }),
  );
  const day = zonedDate.getDay();
  const totalMinutes = zonedDate.getHours() * 60 + zonedDate.getMinutes();
  const isWeekday = day >= 1 && day <= 5;

  const isPreOpen =
    isWeekday &&
    totalMinutes >= spec.preOpenRange[0] &&
    totalMinutes < spec.preOpenRange[1];
  const isRegularOpen =
    isWeekday &&
    totalMinutes >= spec.regularRange[0] &&
    totalMinutes <= spec.regularRange[1];
  const isPostClose =
    isWeekday &&
    totalMinutes > spec.postCloseRange[0] &&
    totalMinutes <= spec.postCloseRange[1];

  let session = "CLOSED";
  if (isRegularOpen) session = "OPEN";
  else if (isPreOpen) session = spec.preOpenLabel;
  else if (isPostClose) session = spec.postCloseLabel;

  const localTime = new Intl.DateTimeFormat(spec.locale, {
    timeZone: spec.timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);

  return {
    market: spec.market,
    country: spec.country,
    timezone: spec.timezone,
    isOpen: isRegularOpen,
    session,
    localTime,
    tradingHours: spec.tradingHours,
  };
}

export function getIndianMarketStatus(
  now: Date = new Date(),
): MarketSessionStatus {
  return computeMarketStatus(NSE_SPEC, now);
}

export function getUSMarketStatus(now: Date = new Date()): MarketSessionStatus {
  return computeMarketStatus(US_SPEC, now);
}

export function getAllMarketStatus(now: Date = new Date()): AllMarketsStatus {
  const nse = getIndianMarketStatus(now);
  const us = getUSMarketStatus(now);
  return {
    nse,
    us,
    anyMarketOpen: nse.isOpen || us.isOpen,
    timestamp: now.toISOString(),
  };
}
