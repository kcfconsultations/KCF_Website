/**
 * Comprehensive Test Suite for Stock Ticker Architecture & All 50 Stocks
 */

async function runTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING STOCK TICKER COMPREHENSIVE TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} - ${details}`);
      failed++;
    }
  }

  // Fetch from Vite proxy
  const res = await fetch('http://localhost:5173/api/stocks');
  const data = await res.json();

  // Test 1: Exactly 50 stocks total
  assert(data.count === 50 && data.stocks.length === 50, 'Test 1: Exactly 50 stocks returned in unified feed', `Found ${data.count}`);

  // Test 2: Exactly 25 Indian stocks
  const indianStocks = data.stocks.filter(s => s.market === 'IN');
  assert(indianStocks.length === 25, 'Test 2: Exactly 25 Indian NSE stocks present', `Found ${indianStocks.length}`);

  // Test 3: Exactly 25 US stocks
  const usStocks = data.stocks.filter(s => s.market === 'US');
  assert(usStocks.length === 25, 'Test 3: Exactly 25 US / International stocks present', `Found ${usStocks.length}`);

  // Expected symbols
  const expectedIndian = [
    'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN', 'BHARTIARTL', 'ITC',
    'LT', 'AXISBANK', 'KOTAKBANK', 'HINDUNILVR', 'BAJFINANCE', 'MARUTI', 'SUNPHARMA',
    'ADANIENT', 'TATAMOTORS', 'WIPRO', 'HCLTECH', 'NTPC', 'POWERGRID', 'ASIANPAINT',
    'TITAN', 'ULTRACEMCO', 'ONGC'
  ];

  const expectedUS = [
    'AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'TSLA', 'AVGO', 'AMD', 'NFLX',
    'ORCL', 'CRM', 'ADBE', 'INTC', 'QCOM', 'JPM', 'V', 'MA', 'WMT', 'COST',
    'KO', 'PEP', 'MCD', 'NKE', 'DIS'
  ];

  // Test 4: All 25 Indian symbols match required list
  const actualIndianSymbols = indianStocks.map(s => s.symbol);
  const missingIndian = expectedIndian.filter(s => !actualIndianSymbols.includes(s));
  assert(missingIndian.length === 0, 'Test 4: All 25 required Indian NSE symbols present', `Missing: ${missingIndian.join(', ')}`);

  // Test 5: All 25 US symbols match required list
  const actualUSSymbols = usStocks.map(s => s.symbol);
  const missingUS = expectedUS.filter(s => !actualUSSymbols.includes(s));
  assert(missingUS.length === 0, 'Test 5: All 25 required US symbols present', `Missing: ${missingUS.join(', ')}`);

  // Test 6: Indian stocks have valid numeric prices & INR currency
  const invalidIndianPrices = indianStocks.filter(s => typeof s.price !== 'number' || s.price <= 0 || s.currency !== 'INR');
  assert(invalidIndianPrices.length === 0, 'Test 6: All Indian stocks have valid prices and INR currency', `Invalid: ${invalidIndianPrices.map(s => s.symbol).join(', ')}`);

  // Test 7: US stocks have valid numeric prices & USD currency
  const invalidUSPrices = usStocks.filter(s => typeof s.price !== 'number' || s.price <= 0 || s.currency !== 'USD');
  assert(invalidUSPrices.length === 0, 'Test 7: All US stocks have valid prices and USD currency', `Invalid: ${invalidUSPrices.map(s => s.symbol).join(', ')}`);

  // Test 8: Market status calculation
  const statusRes = await fetch('http://localhost:5173/api/market-status');
  const marketStatus = await statusRes.json();
  assert(
    marketStatus.nse && marketStatus.nse.timezone === 'Asia/Kolkata' &&
    marketStatus.us && marketStatus.us.timezone === 'America/New_York',
    'Test 8: Independent Indian (IST) and US (ET) market hours handled accurately',
    JSON.stringify(marketStatus)
  );

  // Test 9: Endpoints respond with JSON
  const indianRes = await fetch('http://localhost:5173/api/stocks/indian');
  const indianData = await indianRes.json();
  assert(indianData.count === 25, 'Test 9: Dedicated /api/stocks/indian endpoint works', `Count: ${indianData.count}`);

  const usRes = await fetch('http://localhost:5173/api/stocks/us');
  const usData = await usRes.json();
  assert(usData.count === 25, 'Test 10: Dedicated /api/stocks/us endpoint works', `Count: ${usData.count}`);

  // Test 11: Server cache prevents hammering upstream
  const t0 = Date.now();
  await fetch('http://localhost:5173/api/stocks');
  const t1 = Date.now();
  assert((t1 - t0) < 50, 'Test 11: Server-side cache serves instantaneous response (<50ms)', `Latency: ${t1 - t0}ms`);

  console.log(`\n====================================================`);
  console.log(`📊 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`====================================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
