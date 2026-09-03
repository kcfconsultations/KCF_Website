import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getIndianMarketStatus, getUSMarketStatus, getAllMarketStatus } from './utils/marketHours.js';
import { getIndianStocks } from './providers/indianStocks.js';
import { getUSStocks } from './providers/usStocks.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Market status endpoint
app.get('/api/market-status', (req, res) => {
  const status = getAllMarketStatus();
  res.json(status);
});

// Indian stocks endpoint (25 NSE stocks)
app.get('/api/stocks/indian', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const nseStatus = getIndianMarketStatus();
    const stocks = await getIndianStocks(nseStatus.isOpen, force);
    
    res.json({
      success: true,
      market: 'NSE',
      status: nseStatus,
      count: stocks.length,
      timestamp: new Date().toISOString(),
      stocks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch Indian stocks'
    });
  }
});

// US / International stocks endpoint (25 stocks)
app.get('/api/stocks/us', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const usStatus = getUSMarketStatus();
    const stocks = await getUSStocks(usStatus.isOpen, force);
    
    res.json({
      success: true,
      market: 'US',
      status: usStatus,
      count: stocks.length,
      timestamp: new Date().toISOString(),
      stocks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch US stocks'
    });
  }
});

// Unified all 50 stocks endpoint
app.get('/api/stocks', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const marketStatus = getAllMarketStatus();
    
    // Fetch both batches concurrently
    const [indianStocks, usStocks] = await Promise.all([
      getIndianStocks(marketStatus.nse.isOpen, force),
      getUSStocks(marketStatus.us.isOpen, force)
    ]);
    
    // Interleave or concatenate seamlessly: 25 Indian + 25 US = 50 total stocks
    const allStocks = [...indianStocks, ...usStocks];
    
    res.json({
      success: true,
      count: allStocks.length,
      counts: {
        indian: indianStocks.length,
        us: usStocks.length
      },
      marketStatus,
      timestamp: new Date().toISOString(),
      stocks: allStocks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch stock market data'
    });
  }
});

// Start Express API server
app.listen(PORT, () => {
  console.log(`[API Server] Stock Market API proxy running on http://localhost:${PORT}`);
  console.log(`[API Server] Endpoints: /api/stocks, /api/stocks/indian, /api/stocks/us, /api/market-status`);
});
