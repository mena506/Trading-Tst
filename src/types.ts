/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Candle {
  time: number; // UTC timestamp
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  
  // Moving averages
  sma20?: number;
  sma50?: number;
  ema9?: number;
  ema21?: number;
  
  // Bollinger Bands
  bbUpper?: number;
  bbLower?: number;
  bbBasis?: number;
  
  // RSI
  rsi?: number;
  
  // MACD
  macdLine?: number;
  signalLine?: number;
  macdHist?: number;
}

export type SignalType = 'BUY' | 'SELL' | 'HOLD';

export interface TradingPrediction {
  asset: string;
  signal: SignalType;
  confidence: number; // 0 to 100
  reasoning: string;
  indicators: {
    rsiStatus: string;
    macdStatus: string;
    movingAveragesStatus: string;
    bollingerStatus: string;
  };
  targets: {
    entryPrice: number;
    takeProfit: number;
    stopLoss: number;
  };
  timestamp: number;
}

export interface MarketAsset {
  symbol: string;
  name: string;
  category: 'crypto' | 'forex' | 'stock';
  baseCurrency: string;
  quoteCurrency: string;
  precision: number;
}

export interface ActiveOrder {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  takeProfit?: number;
  stopLoss?: number;
  timestamp: number;
  pnl: number; // Profit and loss
}

export interface HistoricalTrade {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  pnl: number;
  timestamp: number;
  exitTimestamp: number;
  status: 'PROFIT' | 'LOSS';
}
