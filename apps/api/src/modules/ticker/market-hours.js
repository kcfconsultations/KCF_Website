/**
 * Market Hours & Trading Session Calculator for Indian (NSE) and US Equities
 */

/**
 * Calculates current market session status for Indian NSE (Asia/Kolkata)
 * Normal Trading Hours: Mon-Fri 09:15 to 15:30 IST
 */
export function getIndianMarketStatus() {
  const now = new Date();
  
  // Format current date/time in Asia/Kolkata
  const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istString);
  
  const day = istDate.getDay(); // 0 = Sun, 6 = Sat
  const hour = istDate.getHours();
  const minute = istDate.getMinutes();
  const totalMinutes = hour * 60 + minute;
  
  const isWeekday = day >= 1 && day <= 5;
  
  // NSE: Pre-open 09:00 - 09:15 (540 - 555)
  // Regular: 09:15 - 15:30 (555 - 930)
  // Post-close: 15:40 - 16:00 (940 - 960)
  const isPreOpen = isWeekday && totalMinutes >= 540 && totalMinutes < 555;
  const isRegularOpen = isWeekday && totalMinutes >= 555 && totalMinutes <= 930;
  const isPostClose = isWeekday && totalMinutes > 930 && totalMinutes <= 960;
  
  let session = 'CLOSED';
  if (isRegularOpen) session = 'OPEN';
  else if (isPreOpen) session = 'PRE_OPEN';
  else if (isPostClose) session = 'POST_CLOSE';

  const timeFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  return {
    market: 'NSE',
    country: 'India',
    timezone: 'Asia/Kolkata',
    isOpen: isRegularOpen,
    session,
    localTime: timeFormatter.format(now),
    tradingHours: '09:15 - 15:30 IST (Mon-Fri)'
  };
}

/**
 * Calculates current market session status for US Markets (America/New_York)
 * Normal Trading Hours: Mon-Fri 09:30 to 16:00 ET
 */
export function getUSMarketStatus() {
  const now = new Date();
  
  // Format current date/time in America/New_York
  const etString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
  const etDate = new Date(etString);
  
  const day = etDate.getDay(); // 0 = Sun, 6 = Sat
  const hour = etDate.getHours();
  const minute = etDate.getMinutes();
  const totalMinutes = hour * 60 + minute;
  
  const isWeekday = day >= 1 && day <= 5;
  
  // US Equities:
  // Pre-market: 04:00 - 09:30 (240 - 570)
  // Regular: 09:30 - 16:00 (570 - 960)
  // After-hours: 16:00 - 20:00 (960 - 1200)
  const isPreMarket = isWeekday && totalMinutes >= 240 && totalMinutes < 570;
  const isRegularOpen = isWeekday && totalMinutes >= 570 && totalMinutes <= 960;
  const isAfterHours = isWeekday && totalMinutes > 960 && totalMinutes <= 1200;
  
  let session = 'CLOSED';
  if (isRegularOpen) session = 'OPEN';
  else if (isPreMarket) session = 'PRE_MARKET';
  else if (isAfterHours) session = 'AFTER_HOURS';

  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  return {
    market: 'US',
    country: 'United States',
    timezone: 'America/New_York',
    isOpen: isRegularOpen,
    session,
    localTime: timeFormatter.format(now),
    tradingHours: '09:30 - 16:00 ET (Mon-Fri)'
  };
}

export function getAllMarketStatus() {
  const nse = getIndianMarketStatus();
  const us = getUSMarketStatus();
  
  return {
    nse,
    us,
    anyMarketOpen: nse.isOpen || us.isOpen,
    timestamp: new Date().toISOString()
  };
}
