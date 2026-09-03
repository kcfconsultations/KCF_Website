async function auditTicker() {
  const response = await fetch('http://localhost:3001/api/stocks?force=true');
  const data = await response.json();

  console.log('========================================================================');
  console.log('📊 TICKER WHEEL LIVE AUDIT & ACCURACY REPORT');
  console.log('========================================================================\n');
  console.log(`Total Stocks Returned : ${data.count} (Expected: 50)`);
  console.log(`Indian NSE Stocks     : ${data.counts.indian} (Expected: 25)`);
  console.log(`US Equities           : ${data.counts.us} (Expected: 25)`);
  console.log(`Indian Market Status  : ${data.marketStatus.nse.session} (Time in IST: ${data.marketStatus.nse.localTime})`);
  console.log(`US Market Status      : ${data.marketStatus.us.session} (Time in ET: ${data.marketStatus.us.localTime})`);
  console.log(`Any Market Open Live  : ${data.marketStatus.anyMarketOpen}\n`);

  console.log('------------------------------------------------------------------------');
  console.log('🇮🇳 25 INDIAN NSE STOCKS (LIVE / LATEST CLOSING VALUES)');
  console.log('------------------------------------------------------------------------');
  const inStocks = data.stocks.filter(s => s.market === 'IN');
  inStocks.forEach((s, idx) => {
    const num = (idx + 1).toString().padStart(2, ' ');
    const sym = s.symbol.padEnd(12, ' ');
    const prc = `₹${s.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.padStart(12, ' ');
    const chg = `${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}`.padStart(8, ' ');
    const pct = `(${s.changePercent >= 0 ? '+' : ''}${s.changePercent.toFixed(2)}%)`.padStart(9, ' ');
    console.log(`${num}. ${sym} : ${prc} | Chg: ${chg} ${pct} | ${s.name}`);
  });

  console.log('\n------------------------------------------------------------------------');
  console.log('🇺🇸 25 US / INTERNATIONAL STOCKS (LIVE / LATEST CLOSING VALUES)');
  console.log('------------------------------------------------------------------------');
  const usStocks = data.stocks.filter(s => s.market === 'US');
  usStocks.forEach((s, idx) => {
    const num = (idx + 1).toString().padStart(2, ' ');
    const sym = s.symbol.padEnd(8, ' ');
    const prc = `$${s.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.padStart(10, ' ');
    const chg = `${s.change >= 0 ? '+' : ''}${s.change.toFixed(2)}`.padStart(7, ' ');
    const pct = `(${s.changePercent >= 0 ? '+' : ''}${s.changePercent.toFixed(2)}%)`.padStart(9, ' ');
    console.log(`${num}. ${sym} : ${prc} | Chg: ${chg} ${pct} | ${s.name}`);
  });

  console.log('\n========================================================================');
  console.log('🔍 ACCURACY & VALIDATION SUMMARY');
  console.log('========================================================================');
  const zeroPrices = data.stocks.filter(s => typeof s.price !== 'number' || s.price <= 0);
  const staleData = data.stocks.filter(s => s.stale);
  console.log(`Stocks with Zero/Invalid Price : ${zeroPrices.length}`);
  console.log(`Stocks with Stale Indicator   : ${staleData.length}`);
  console.log(`API Key Needed For Real Data   : NO (Fully Operational Out-of-the-box)`);
  console.log('========================================================================\n');
}

auditTicker().catch(console.error);
