/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Candle, IndicatorData } from './types';

/**
 * Calculates Simple Moving Average (SMA)
 */
export function calculateSMA(closes: number[], period: number): (number | undefined)[] {
  const sma: (number | undefined)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) {
      sma.push(undefined);
    } else {
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += closes[i - j];
      }
      sma.push(sum / period);
    }
  }
  return sma;
}

/**
 * Calculates Exponential Moving Average (EMA)
 */
export function calculateEMA(closes: number[], period: number): (number | undefined)[] {
  const ema: (number | undefined)[] = [];
  if (closes.length === 0) return [];
  
  const k = 2 / (period + 1);
  let prevEma = closes[0]; // Initial value can be the first price
  ema.push(prevEma);

  for (let i = 1; i < closes.length; i++) {
    const currentEma = closes[i] * k + prevEma * (1 - k);
    ema.push(currentEma);
    prevEma = currentEma;
  }

  // To make it more accurate and aligned with standard charts, let's pad the initial segment if we want
  // but starting from the first element as price is standard. Let's make sure we have enough data points.
  return ema;
}

/**
 * Calculates Bollinger Bands (BB)
 */
export function calculateBollingerBands(
  closes: number[],
  period: number = 20,
  multiplier: number = 2
): { upper: (number | undefined)[]; lower: (number | undefined)[]; basis: (number | undefined)[] } {
  const basis = calculateSMA(closes, period);
  const upper: (number | undefined)[] = [];
  const lower: (number | undefined)[] = [];

  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1 || basis[i] === undefined) {
      upper.push(undefined);
      lower.push(undefined);
    } else {
      const mean = basis[i]!;
      let varianceSum = 0;
      for (let j = 0; j < period; j++) {
        varianceSum += Math.pow(closes[i - j] - mean, 2);
      }
      const stdDev = Math.sqrt(varianceSum / period);
      upper.push(mean + multiplier * stdDev);
      lower.push(mean - multiplier * stdDev);
    }
  }

  return { upper, lower, basis };
}

/**
 * Calculates Relative Strength Index (RSI)
 */
export function calculateRSI(closes: number[], period: number = 14): (number | undefined)[] {
  const rsi: (number | undefined)[] = [];
  if (closes.length < period + 1) {
    return Array(closes.length).fill(undefined);
  }

  // First RSI value requires differences
  const diffs: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    diffs.push(closes[i] - closes[i - 1]);
  }

  let avgGain = 0;
  let avgLoss = 0;

  // First average calculation (period 1 to period)
  for (let i = 0; i < period; i++) {
    const diff = diffs[i];
    if (diff > 0) {
      avgGain += diff;
    } else {
      avgLoss += Math.abs(diff);
    }
  }

  avgGain /= period;
  avgLoss /= period;

  // First RSI index maps to index 'period' (since diff starts at index 1)
  for (let i = 0; i < period; i++) {
    rsi.push(undefined);
  }

  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  rsi.push(100 - 100 / (1 + rs));

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const currentGain = diff > 0 ? diff : 0;
    const currentLoss = diff < 0 ? Math.abs(diff) : 0;

    // Wilder's smoothing technique
    avgGain = (avgGain * (period - 1) + currentGain) / period;
    avgLoss = (avgLoss * (period - 1) + currentLoss) / period;

    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi.push(100 - 100 / (1 + rs));
  }

  return rsi;
}

/**
 * Calculates Moving Average Convergence Divergence (MACD)
 */
export function calculateMACD(
  closes: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macdLine: (number | undefined)[]; signalLine: (number | undefined)[]; histogram: (number | undefined)[] } {
  const fastEma = calculateEMA(closes, fastPeriod);
  const slowEma = calculateEMA(closes, slowPeriod);
  
  const macdLine: (number | undefined)[] = [];
  for (let i = 0; i < closes.length; i++) {
    const fast = fastEma[i];
    const slow = slowEma[i];
    if (fast === undefined || slow === undefined || i < slowPeriod - 1) {
      macdLine.push(undefined);
    } else {
      macdLine.push(fast - slow);
    }
  }

  // Signal line is an EMA of the MACD line
  // We need to filter and calculate EMA on non-undefined values, then map back
  const signalLine: (number | undefined)[] = Array(closes.length).fill(undefined);
  const histogram: (number | undefined)[] = Array(closes.length).fill(undefined);

  // Find where MACD line starts having valid values
  const firstValidIndex = macdLine.findIndex((val) => val !== undefined);
  if (firstValidIndex !== -1) {
    const validMacdValues = macdLine.slice(firstValidIndex) as number[];
    const validSignalValues = calculateEMA(validMacdValues, signalPeriod);

    for (let i = 0; i < validSignalValues.length; i++) {
      const targetIndex = firstValidIndex + i;
      const signalVal = validSignalValues[i];
      signalLine[targetIndex] = signalVal;
      
      const macdVal = macdLine[targetIndex];
      if (macdVal !== undefined && signalVal !== undefined) {
        histogram[targetIndex] = macdVal - signalVal;
      }
    }
  }

  return { macdLine, signalLine, histogram };
}

/**
 * Generates technical indicator series aligned with candles
 */
export function calculateAllIndicators(candles: Candle[]): IndicatorData[] {
  const closes = candles.map((c) => c.close);
  
  const sma20 = calculateSMA(closes, 20);
  const sma50 = calculateSMA(closes, 50);
  const ema9 = calculateEMA(closes, 9);
  const ema21 = calculateEMA(closes, 21);
  const bb = calculateBollingerBands(closes, 20, 2);
  const rsi = calculateRSI(closes, 14);
  const macd = calculateMACD(closes, 12, 26, 9);

  return candles.map((candle, index) => {
    return {
      ...candle,
      sma20: sma20[index],
      sma50: sma50[index],
      ema9: ema9[index],
      ema21: ema21[index],
      bbUpper: bb.upper[index],
      bbLower: bb.lower[index],
      bbBasis: bb.basis[index],
      rsi: rsi[index],
      macdLine: macd.macdLine[index],
      signalLine: macd.signalLine[index],
      macdHist: macd.histogram[index],
    };
  });
}
