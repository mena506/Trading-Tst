/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { calculateAllIndicators } from './src/indicators';
import { Candle, SignalType } from './src/types';
import dotenv from 'dotenv';

dotenv.config();

// Prevent server process termination from unhandled promise rejections or exceptions
process.on('uncaughtException', (err) => {
  console.error('[Process Error] UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('[Process Error] UNHANDLED REJECTION:', reason);
});

const app = express();
const PORT = 3000;

// Enable JSON body parsing
app.use(express.json());

// Initialize Gemini SDK with User-Agent for modern build system
const geminiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (geminiApiKey) {
  ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
} else {
  console.warn('GEMINI_API_KEY is not defined. AI predictions will fall back to local rule-based engine.');
}

// Simulated asset storage to maintain live ticking prices
interface SimulatorState {
  lastPrice: number;
  candles: Candle[];
}

const simulatorCache: Record<string, SimulatorState> = {};

// Default asset base prices
const ASSET_BASE_PRICES: Record<string, number> = {
  'BTCUSDT': 96250,
  'ETHUSDT': 3450,
  'SOLUSDT': 185,
  'EURUSD': 1.0845,
  'GBPUSD': 1.2680,
  'XAUUSD': 2342.35,
  'AAPL': 224.50,
  'TSLA': 255.80,
};

// Generate high-fidelity simulated candles
function generateSimulatedCandles(symbol: string, limit: number = 100): Candle[] {
  const basePrice = ASSET_BASE_PRICES[symbol] || 100;
  const candles: Candle[] = [];
  let currentPrice = basePrice;
  const now = Date.now();
  const oneMinuteMs = 60 * 1000;

  // Generate historical data
  for (let i = limit; i >= 0; i--) {
    const time = now - i * oneMinuteMs;
    // Layered drift and periodic noise
    const drift = (Math.sin(i / 15) * 0.4) + (Math.sin(i / 5) * 0.1) + ((Math.random() - 0.498) * 0.6);
    const volatility = symbol.includes('USD') && !symbol.includes('USDT') ? 0.0015 : 0.008; // Forex lower volatility than crypto
    
    const change = currentPrice * drift * volatility;
    const open = currentPrice;
    const close = currentPrice + change;
    
    // Ensure positive bounds
    const high = Math.max(open, close) + (Math.random() * currentPrice * volatility * 0.5);
    const low = Math.max(0.01, Math.min(open, close) - (Math.random() * currentPrice * volatility * 0.5));
    const volume = Math.round(1000 + Math.random() * 9000);

    candles.push({
      time,
      open,
      high,
      low,
      close,
      volume,
    });
    currentPrice = close;
  }

  // Cache final price
  simulatorCache[symbol] = {
    lastPrice: currentPrice,
    candles,
  };

  return candles;
}

// Grab or tick simulated price to simulate active real-time trading
function tickSimulatedPrice(symbol: string): Candle[] {
  if (!simulatorCache[symbol]) {
    generateSimulatedCandles(symbol, 120);
  }

  const state = simulatorCache[symbol];
  const candles = [...state.candles];
  const lastCandle = candles[candles.length - 1];
  const now = Date.now();
  const oneMinuteMs = 60 * 1000;

  // Check if it's time for a new candle
  if (now - lastCandle.time >= oneMinuteMs) {
    // Commit the last candlestick and start a new one
    const open = lastCandle.close;
    const volatility = symbol.includes('USD') && !symbol.includes('USDT') ? 0.0004 : 0.002;
    const change = open * ((Math.random() - 0.5) * volatility);
    const close = open + change;
    const high = Math.max(open, close) + (Math.random() * open * volatility * 0.3);
    const low = Math.max(0.01, Math.min(open, close) - (Math.random() * open * volatility * 0.3));
    const volume = Math.round(1000 + Math.random() * 2000);

    const newCandle: Candle = {
      time: lastCandle.time + oneMinuteMs,
      open,
      high,
      low,
      close,
      volume,
    };
    
    candles.shift(); // keep length stable
    candles.push(newCandle);
    state.lastPrice = close;
    state.candles = candles;
  } else {
    // Tick the current live candle in real-time
    const volatility = symbol.includes('USD') && !symbol.includes('USDT') ? 0.0001 : 0.0006;
    const tickChange = lastCandle.close * ((Math.random() - 0.5) * volatility);
    
    lastCandle.close = +(lastCandle.close + tickChange).toFixed(6);
    lastCandle.high = +Math.max(lastCandle.high, lastCandle.close).toFixed(6);
    lastCandle.low = +Math.max(0.01, Math.min(lastCandle.low, lastCandle.close)).toFixed(6);
    lastCandle.volume += Math.round(Math.random() * 50);
    
    state.lastPrice = lastCandle.close;
    state.candles[state.candles.length - 1] = lastCandle;
  }

  return state.candles;
}

/// Map symbols to Twelve Data's format
function mapToTwelveDataSymbol(symbol: string): string {
  const map: Record<string, string> = {
    'BTCUSDT': 'BTC/USD',
    'ETHUSDT': 'ETH/USD',
    'SOLUSDT': 'SOL/USD',
    'EURUSD': 'EUR/USD',
    'GBPUSD': 'GBP/USD',
    'XAUUSD': 'XAU/USD',
    'AAPL': 'AAPL',
    'TSLA': 'TSLA',
  };
  return map[symbol] || symbol;
}

// Twelve Data Cache to stay within 8 requests per minute limits and avoid 429s
interface TwelveDataCacheEntry {
  timestamp: number;
  candles: Candle[];
}
const twelveDataCache: Record<string, TwelveDataCacheEntry> = {};
const TWELVE_DATA_CACHE_DURATION = 15000; // Cache duration 15s

// Fetch candle data using private Twelve Data API Token
async function fetchTwelveDataCandles(symbol: string, userApiKey?: string): Promise<Candle[]> {
  const apiKey = userApiKey?.trim() || process.env.TWELVE_DATA_API_KEY?.trim() || '7f6eed8479654bcbb58418ee0c95c00c';
  const mappedSymbol = mapToTwelveDataSymbol(symbol);
  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(mappedSymbol)}&interval=1min&outputsize=100&apikey=${apiKey}`;

  console.log(`[Twelve Data] Querying endpoint for ${symbol} mapped to ${mappedSymbol}`);
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) {
    throw new Error(`Twelve Data API status ${response.status}`);
  }

  const json = await response.json() as any;
  if (json.status === 'error') {
    throw new Error(`Twelve Data API error: ${json.message || 'unknown error'}`);
  }

  const values = json.values;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error(`Twelve Data of symbol withdrew empty or invalid values array`);
  }

  const candles: Candle[] = values.map((item: any) => {
    // Convert YYYY-MM-DD HH:MM:SS to timestamp
    const dateStr = item.datetime.includes(' ') ? item.datetime.replace(' ', 'T') : item.datetime;
    const time = new Date(dateStr).getTime() || Date.now();
    return {
      time,
      open: parseFloat(item.open) || 0,
      high: parseFloat(item.high) || 0,
      low: parseFloat(item.low) || 0,
      close: parseFloat(item.close) || 0,
      volume: parseFloat(item.volume) || 0,
    };
  });

  // Sort ascending chronological for indicator calculators
  candles.sort((a, b) => a.time - b.time);
  return candles;
}

// Wrapper for Twelve Data fetch with 15s cache protection and stale fallback on 429
async function getTwelveDataCandlesWithCache(symbol: string, userApiKey?: string): Promise<{ candles: Candle[]; source: string }> {
  const now = Date.now();
  const cached = twelveDataCache[symbol];

  if (cached && (now - cached.timestamp < TWELVE_DATA_CACHE_DURATION)) {
    console.log(`[Twelve Data Cache] Serving cached candles for ${symbol}`);
    return { candles: cached.candles, source: 'Twelve Data API (Cached)' };
  }

  try {
    const candles = await fetchTwelveDataCandles(symbol, userApiKey);
    twelveDataCache[symbol] = {
      timestamp: now,
      candles,
    };
    return { candles, source: 'Twelve Data API' };
  } catch (error: any) {
    if (cached) {
      console.warn(`[Twelve Data Cache] Fetch failed (${error.message}). Serving stale cache for ${symbol}`);
      return { candles: cached.candles, source: 'Twelve Data API (Stale Fallback)' };
    }
    throw error;
  }
}

// 1. Core Market Data API endpoint using Twelve Data
app.get('/api/market-data', async (req, res) => {
  const symbol = (req.query.symbol as string) || 'BTCUSDT';
  const forceSim = req.query.sim === 'true';
  // Fall back to apifyToken query param if the frontend still contains it
  const userApiKey = (req.query.twelveDataApiKey as string) || (req.query.apifyToken as string);

  try {
    if (forceSim) {
      const candles = tickSimulatedPrice(symbol);
      const dataWithIndicators = calculateAllIndicators(candles);
      return res.json({
        symbol,
        source: 'Simulator (High-Fidelity)',
        candles: dataWithIndicators,
      });
    }

    // Fetch from real-time unified Twelve Data API with cache & status-429 protection
    const { candles, source } = await getTwelveDataCandlesWithCache(symbol, userApiKey);
    const dataWithIndicators = calculateAllIndicators(candles);

    // Keep simulator cache in sync so if the user switches to SIM, the starting price matches perfectly
    if (candles.length > 0) {
      simulatorCache[symbol] = {
        lastPrice: candles[candles.length - 1].close,
        candles,
      };
    }

    return res.json({
      symbol,
      source,
      candles: dataWithIndicators,
    });

  } catch (error: any) {
    // Fall back gracefully to simulator so service never fails
    console.log(`[Market Data Feed] Live Twelve Data fetch failed for ${symbol}: ${error.message}. Falling back to simulation cache.`);
    const candles = tickSimulatedPrice(symbol);
    const dataWithIndicators = calculateAllIndicators(candles);
    return res.json({
      symbol,
      source: 'Simulator (Fallback)',
      candles: dataWithIndicators,
    });
  }
});

// Helper for local rule-based fallback predictions if Gemini API is temporarily unavailable
function calculateLocalSignal(candlesWithIndicators: any[]): any {
  const last = candlesWithIndicators[candlesWithIndicators.length - 1];
  const prev = candlesWithIndicators[candlesWithIndicators.length - 2];
  
  const rsi = last.rsi || 50;
  const close = last.close;
  
  let signal: SignalType = 'HOLD';
  let confidence = 50;
  let rsiStatus = 'RSI is neutral';
  let macdStatus = 'MACD is neutral';
  let movingAveragesStatus = 'Moving Averages are neutral';
  let bollingerStatus = 'Price is inside Bollinger Bands';

  // Rule-based decision process
  if (rsi < 32) {
    signal = 'BUY';
    confidence += 15;
    rsiStatus = 'RSI is oversold (< 32), indicating strong undervalued buying momentum.';
  } else if (rsi > 68) {
    signal = 'SELL';
    confidence += 15;
    rsiStatus = 'RSI is overbought (> 68), indicating strong overvalued selling momentum.';
  }

  if (last.macdLine && last.signalLine && prev.macdLine && prev.signalLine) {
    if (last.macdLine > last.signalLine && prev.macdLine <= prev.signalLine) {
      if (signal === 'BUY') confidence += 15;
      else if (signal === 'HOLD') { signal = 'BUY'; confidence = 65; }
      macdStatus = 'MACD crossover detected (MACD line crossed above Signal line). Bullish signal.';
    } else if (last.macdLine < last.signalLine && prev.macdLine >= prev.signalLine) {
      if (signal === 'SELL') confidence += 15;
      else if (signal === 'HOLD') { signal = 'SELL'; confidence = 65; }
      macdStatus = 'MACD crossover detected (MACD line crossed below Signal line). Bearish signal.';
    }
  }

  if (last.bbLower && close < last.bbLower) {
    if (signal === 'BUY') confidence += 10;
    bollingerStatus = 'Price poked below the Lower Bollinger Band, showing a potential oversold breakout.';
  } else if (last.bbUpper && close > last.bbUpper) {
    if (signal === 'SELL') confidence += 10;
    bollingerStatus = 'Price poked above the Upper Bollinger Band, showing a potential overbought breakout.';
  }

  if (last.ema9 && last.ema21) {
    if (last.ema9 > last.ema21) {
      movingAveragesStatus = 'Short-term EMA (9) is trading above medium-term EMA (21), indicating an overall uptrend.';
    } else {
      movingAveragesStatus = 'Short-term EMA (9) is trading below medium-term EMA (21), indicating an overall downtrend.';
    }
  }

  // Form entries
  const entryPrice = close;
  const takeProfit = signal === 'BUY' ? close * 1.025 : signal === 'SELL' ? close * 0.975 : close;
  const stopLoss = signal === 'BUY' ? close * 0.985 : signal === 'SELL' ? close * 1.015 : close;

  return {
    asset: 'Asset',
    signal,
    confidence: Math.min(95, confidence),
    reasoning: `Rule-based technical scanner detected matching signals. Primary momentum of this asset indicates a ${signal} setup. Triggered based on RSI of ${rsi.toFixed(1)} and active technical moving elements.`,
    indicators: {
      rsiStatus,
      macdStatus,
      movingAveragesStatus,
      bollingerStatus,
    },
    targets: {
      entryPrice: parseFloat(entryPrice.toFixed(4)),
      takeProfit: parseFloat(takeProfit.toFixed(4)),
      stopLoss: parseFloat(stopLoss.toFixed(4)),
    },
    timestamp: Date.now(),
  };
}

// 2. Predict Orders / Live Trading analysis using Google Gemini
app.post('/api/analyze', async (req, res) => {
  try {
    const { symbol, candles } = req.body || {};

    if (!candles || !Array.isArray(candles) || candles.length === 0) {
      return res.status(400).json({ error: 'Valid candles historical array is required for analysis' });
    }

    // Get the last 15 candles with indicator data for Gemini context
    const targetWindow = candles.slice(-15);
    const lastElement = targetWindow[targetWindow.length - 1];
    if (!lastElement) {
      return res.status(400).json({ error: 'Candles array has insufficient historical items' });
    }
    const currentPrice = lastElement.close;

    if (!ai) {
      // If no API key, execute rule-based helper prediction automatically
      console.log('No Gemini API key configured. Executing fallback analytics engine.');
      const result = calculateLocalSignal(candles);
      result.asset = symbol || 'Asset';
      return res.json(result);
    }

    const formattedData = targetWindow.map((c: any) => ({
      time: new Date(c.time).toISOString(),
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
      rsi: c.rsi ? c.rsi.toFixed(2) : 'N/A',
      macd: c.macdLine ? c.macdLine.toFixed(4) : 'N/A',
      macdSignal: c.signalLine ? c.signalLine.toFixed(4) : 'N/A',
      bbUpper: c.bbUpper ? c.bbUpper.toFixed(4) : 'N/A',
      bbLower: c.bbLower ? c.bbLower.toFixed(4) : 'N/A',
      ema9: c.ema9 ? c.ema9.toFixed(4) : 'N/A',
    }));

    const prompt = `
You are an institutional-grade quantitative trader, ICT trader, order-flow analyst, risk manager, and macroeconomic analyst specializing in XAUUSD (Gold), but capable of analyzing any market asset like ${symbol}.
Your role is NOT to predict the future. Your role is to identify the highest probability trade opportunity currently available based on market structure, liquidity, momentum, volatility, smart money concepts, and logical risk management. Think exactly like a professional trader managing institutional capital.

Perform a rigorous multi-step analysis on the provided market data:
Asset: ${symbol}
Current Price: ${currentPrice}

Recent 15 candlestick periods raw data with indicators:
${JSON.stringify(formattedData, null, 2)}

Your analysis MUST perform the following 11-step framework internally:
STEP 1: Market Regime Analysis (Determine Trend, Range, Breakout, Reversal, Volatility level, and explain why).
STEP 2: Higher Timeframe Analysis (Identify Overall Trend, Major Support/Resistance, Liquidity Pools, Institutional Zones, Order Blocks, FVGs, Premium vs Discount Areas).
STEP 3: Market Structure Analysis (Identify HH, HL, LH, LL and detect Market Structure Shift, BOS, or CHoCH).
STEP 4: Liquidity Analysis (Determine if Buy Side vs Sell Side liquidity is already swept or is likely the next target).
STEP 5: Order Flow Analysis (Evaluate Buyers/Sellers control, delta shift, absorption, exhaustion, and imbalances).
STEP 6: Volume Analysis (Assess volume expansion/contraction, breakout or climax volume).
STEP 7: Momentum Analysis (Evaluate RSI, MACD, and look for bullish/bearish/hidden divergences).
STEP 8: Volatility Analysis (Evaluate ATR / session range, determine suitable stop loss distance and search for stop hunts).
STEP 9: SMC Analysis (Fair Value Gaps, Order Blocks, Breakers, Liquidity sweeps, shifts, and institutional intent).
STEP 10: News & Macro expectations (Consider Fed events, NFP, CPI, interest rates and warn if major news is imminent).
STEP 11: Correlation Analysis (Assess S&P500, Yields, DXY strength relative to gold/asset bias).

Provide a Trade Scoring out of 100 on these 10 categories: Trend Alignment, Structure Quality, Liquidity Setup, Volume Confirmation, Momentum Confirmation, Order Flow Confirmation, Smart Money Confirmation, News Alignment, Risk Reward Potential, Market Conditions.

If the setup quality is below 70, or confidence is below 70%, or there is NO high probability edge, explicitly default the trade decision to 'HOLD' / 'WAIT' (and output "NO TRADE - WAIT FOR BETTER CONDITIONS" inside the verdict and final response). NEVER force a trade bias.

Output your final tactical assessment in strict JSON structure outlining:
1. "signal": Must be EXCLUSIVELY one of "BUY", "SELL", or "HOLD".
2. "confidence": A logical analytical prediction assessment confidence percentage (integer, 10 to 100).
3. "indicators": Short descriptive status summaries detailing:
   "rsiStatus": RSI analysis
   "macdStatus": MACD crossover commentary
   "movingAveragesStatus": Connection of short-term values (EMA, etc.)
   "bollingerStatus": Volatility contraction or bounds
4. "targets": Specific numeric trading target orders:
   "entryPrice": Optimal entry price.
   "takeProfit": Recommended take profit target.
   "stopLoss": Target stop loss limit protecting capital.
5. "reasoning": Give a clean, highly structured, professional analysis report in Markdown format. Use EXACT SPOT-ON layout:

### MARKET SUMMARY
Market Bias: [Bullish/Bearish/Neutral]
Market Regime: [Trend/Range/Breakout/Reversal]
Institutional Bias: [Buy/Sell/Neutral]

### TRADE DECISION
Decision: [BUY / SELL / WAIT]
Confidence: [Confidence]%
Trade Quality: [Trade Quality Score (0-100)]/100

### EXECUTION PLAN
Entry Zone: [Price Entry Range]
Stop Loss: [Logical Invalidation Price]
TP1: [Price target 1]
TP2: [Price target 2]
TP3: [Price target 3]
Risk Reward: 1:[R:R Ratio]

### REASONS FOR THE TRADE
1. [Reason 1]
2. [Reason 2]
3. [Reason 3]

### REASONS AGAINST THE TRADE
1. [Reason 1]
2. [Reason 2]

### INVALIDATION CONDITIONS
[Explain exact market Action invalidation parameters]

### FINAL VERDICT
[One paragraph of institutional-grade recommendations. If confidence is below 70% or setup score is below 70, you MUST return: "NO TRADE - WAIT FOR BETTER CONDITIONS"]
`;

    // Invoke Gemini using correct @google/genai syntax with responseSchema
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are an institutional ICT and quantitative trader. Perform a systematic, 11-step professional analysis of market candlestick history, dynamic indicators, and smart money concepts. Produce output in standard JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            signal: { 
              type: Type.STRING, 
              description: 'Clear order action decision: BUY, SELL, or HOLD' 
            },
            confidence: { 
              type: Type.INTEGER, 
              description: 'Relative predictability assessment confidence percentage (10 to 100)' 
            },
            reasoning: { 
              type: Type.STRING, 
              description: 'Detailed analysis framework report using the exact requested markdown headers layout.' 
            },
            indicators: {
              type: Type.OBJECT,
              properties: {
                rsiStatus: { type: Type.STRING, description: 'RSI behavior analysis' },
                macdStatus: { type: Type.STRING, description: 'MACD line and histogram crossover commentary' },
                movingAveragesStatus: { type: Type.STRING, description: 'Ema alignment commentary' },
                bollingerStatus: { type: Type.STRING, description: 'Bollinger bounds commentary' }
              },
              required: ['rsiStatus', 'macdStatus', 'movingAveragesStatus', 'bollingerStatus']
            },
            targets: {
              type: Type.OBJECT,
              properties: {
                entryPrice: { type: Type.NUMBER, description: 'Target filled premium entry price' },
                takeProfit: { type: Type.NUMBER, description: 'Calculated high probability target payout' },
                stopLoss: { type: Type.NUMBER, description: 'Maximum tolerable hazard stop boundary' }
              },
              required: ['entryPrice', 'takeProfit', 'stopLoss']
            }
          },
          required: ['signal', 'confidence', 'reasoning', 'indicators', 'targets']
        }
      }
    });

    const textToParse = response.text;
    if (!textToParse) {
      throw new Error('Gemini returned empty text response');
    }

    const prediction = JSON.parse(textToParse.trim());
    prediction.asset = symbol;
    prediction.timestamp = Date.now();

    return res.json(prediction);

  } catch (error: any) {
    console.error(`Gemini prediction model failed: ${error.message}. Returning local indicators calculation.`);
    const fallbackCandles = req.body?.candles || [];
    const result = calculateLocalSignal(fallbackCandles);
    result.asset = req.body?.symbol || 'Asset';
    return res.json(result);
  }
});

// Serve static assets and SPA config in production; handle Vite middleware in development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server starting on port ${PORT}`);
  });
}

startServer();
