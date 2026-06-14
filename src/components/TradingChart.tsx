/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { IndicatorData, MarketAsset } from '../types';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
  ReferenceDot,
} from 'recharts';
import { Eye, EyeOff, Activity, Sliders, TrendingUp } from 'lucide-react';

interface TradingChartProps {
  asset: MarketAsset;
  data: IndicatorData[];
  dataSource?: string;
}

export default function TradingChart({ asset, data, dataSource }: TradingChartProps) {
  // Config state for overlays
  const [showSMA, setShowSMA] = useState(true);
  const [showEMA, setShowEMA] = useState(false);
  const [showBB, setShowBB] = useState(true);
  const [activeSubChart, setActiveSubChart] = useState<'rsi' | 'macd' | 'none'>('rsi');

  const precision = asset.precision;

  // Custom tooltips for primary price charts which formats indicators nicely
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload as IndicatorData;
      return (
        <div className="bg-gray-950/95 border border-gray-800 rounded-lg p-3 shadow-xl text-xs font-mono">
          <p className="text-gray-400 mb-1">{new Date(p.time).toLocaleTimeString()}</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-1.5">
            <span className="text-gray-400">Open:</span>
            <span className="text-white text-right font-medium">{p.open.toFixed(precision)}</span>
            <span className="text-gray-400">Close:</span>
            <span className="text-white text-right font-semibold">{p.close.toFixed(precision)}</span>
            <span className="text-emerald-400">High:</span>
            <span className="text-emerald-400 text-right font-medium">{p.high.toFixed(precision)}</span>
            <span className="text-rose-400">Low:</span>
            <span className="text-rose-400 text-right font-medium">{p.low.toFixed(precision)}</span>
            
            {showSMA && p.sma20 && (
              <>
                <span className="text-sky-400">SMA(20):</span>
                <span className="text-sky-300 text-right">{p.sma20.toFixed(precision)}</span>
              </>
            )}
            {showSMA && p.sma50 && (
              <>
                <span className="text-amber-500">SMA(50):</span>
                <span className="text-amber-400 text-right">{p.sma50.toFixed(precision)}</span>
              </>
            )}
            {showEMA && p.ema9 && (
              <>
                <span className="text-teal-400">EMA(9):</span>
                <span className="text-teal-300 text-right">{p.ema9.toFixed(precision)}</span>
              </>
            )}
            {showEMA && p.ema21 && (
              <>
                <span className="text-fuchsia-400">EMA(21):</span>
                <span className="text-fuchsia-300 text-right">{p.ema21.toFixed(precision)}</span>
              </>
            )}
            {showBB && p.bbUpper && (
              <>
                <span className="text-orange-400 opacity-80">BB Upper:</span>
                <span className="text-orange-300 opacity-80 text-right">{p.bbUpper.toFixed(precision)}</span>
              </>
            )}
            {showBB && p.bbLower && (
              <>
                <span className="text-orange-400 opacity-80">BB Lower:</span>
                <span className="text-orange-300 opacity-80 text-right">{p.bbLower.toFixed(precision)}</span>
              </>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltips specifically for RSI
  const RsiTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload as IndicatorData;
      return (
        <div className="bg-gray-950/90 border border-gray-800 rounded-lg p-2.5 shadow-md text-[11px] font-mono">
          <p className="text-gray-400">{new Date(p.time).toLocaleTimeString()}</p>
          <div className="flex items-center space-x-2 mt-1">
            <span className="text-violet-400">RSI(14):</span>
            <span className="text-white font-bold">{p.rsi ? p.rsi.toFixed(2) : 'Computing...'}</span>
            <span className="text-gray-500">
              {p.rsi && p.rsi > 70 ? '(OVERBOUGHT)' : p.rsi && p.rsi < 30 ? '(OVERSOLD)' : ''}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom tooltips for MACD
  const MacdTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const p = payload[0].payload as IndicatorData;
      return (
        <div className="bg-gray-950/90 border border-gray-800 rounded-lg p-2.5 shadow-md text-[11px] font-mono">
          <p className="text-gray-400">{new Date(p.time).toLocaleTimeString()}</p>
          <div className="grid grid-cols-2 gap-x-2 mt-1.5">
            <span className="text-cyan-400">MACD Line:</span>
            <span className="text-slate-100 font-semibold">{p.macdLine ? p.macdLine.toFixed(4) : 'N/A'}</span>
            <span className="text-purple-400">Signal Line:</span>
            <span className="text-slate-100 font-semibold">{p.signalLine ? p.signalLine.toFixed(4) : 'N/A'}</span>
            <span className="text-emerald-400">Histogram:</span>
            <span className="text-slate-100 font-semibold">{p.macdHist ? p.macdHist.toFixed(4) : 'N/A'}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Calculate high and low price safety boundaries for neat charting margins
  const closePrices = data.map((d) => d.close);
  const minPrice = closePrices.length > 0 ? Math.min(...closePrices) : 100;
  const maxPrice = closePrices.length > 0 ? Math.max(...closePrices) : 110;
  const priceMargin = (maxPrice - minPrice) * 0.1 || 1;

  const yDomain = [
    +(minPrice - priceMargin).toFixed(precision),
    +(maxPrice + priceMargin).toFixed(precision),
  ];

  return (
    <div className="bg-[#131722] border border-[#1e222d] rounded p-3 flex flex-col space-y-3 shadow-sm" id="trading-chart-container">
      {/* 1. Technical Overlay Switches */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#090a0d] p-2 rounded border border-[#1e222d]" id="chart-settings-menu">
        <div className="flex flex-wrap items-center space-x-2 gap-y-1">
          <span className="text-[10px] font-bold text-[#868993] uppercase tracking-wider flex items-center space-x-1 font-mono">
            <Sliders className="w-3.5 h-3.5 text-[#089981]" />
            <span>Overlays:</span>
          </span>
          
          <button
            onClick={() => setShowSMA(!showSMA)}
            className={`cursor-pointer px-2 py-0.5 rounded text-[9px] font-bold font-mono border flex items-center space-x-1 transition-colors ${
              showSMA
                ? 'bg-blue-500/10 border-blue-500/40 text-blue-400'
                : 'bg-[#131722] border-[#1e222d] text-[#868993] hover:text-white'
            }`}
          >
            {showSMA ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>SMA 20/50</span>
          </button>

          <button
            onClick={() => setShowEMA(!showEMA)}
            className={`cursor-pointer px-2 py-0.5 rounded text-[9px] font-bold font-mono border flex items-center space-x-1 transition-colors ${
              showEMA
                ? 'bg-[#089981]/10 border-[#089981]/30 text-[#089981]'
                : 'bg-[#131722] border-[#1e222d] text-[#868993] hover:text-white'
            }`}
          >
            {showEMA ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>EMA 9/21</span>
          </button>

          <button
            onClick={() => setShowBB(!showBB)}
            className={`cursor-pointer px-2 py-0.5 rounded text-[9px] font-bold font-mono border flex items-center space-x-1 transition-colors ${
              showBB
                ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
                : 'bg-[#131722] border-[#1e222d] text-[#868993] hover:text-white'
            }`}
          >
            {showBB ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>Bollinger Bands</span>
          </button>
        </div>

        {/* 2. Sub-chart Switches */}
        <div className="flex items-center space-x-1.5 font-mono">
          {dataSource && (
            <span className="mr-3 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border border-[#089981]/30 bg-[#089981]/5 text-[#089981] flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#089981] animate-pulse"></span>
              <span>{dataSource}</span>
            </span>
          )}
          <span className="text-[10px] font-bold text-[#868993] uppercase tracking-wider flex items-center space-x-1">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span>Oscillators:</span>
          </span>

          <div className="flex space-x-1 bg-[#131722] p-0.5 rounded border border-[#1e222d]">
            {(['rsi', 'macd', 'none'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setActiveSubChart(type)}
                className={`py-0.5 px-2 rounded-[2px] text-[9px] font-bold uppercase cursor-pointer transition-colors ${
                  activeSubChart === type
                    ? 'bg-purple-600 text-white'
                    : 'text-[#868993] hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Primary Prices Area Chart */}
      <div className="w-full h-[300px]" id="price-recharts-chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#089981" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#089981" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 2" stroke="#1e222d" opacity={0.6} />
            <XAxis
              dataKey="time"
              tickFormatter={(t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              stroke="#868993"
              fontSize={9}
              fontFamily="monospace"
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              stroke="#868993"
              fontSize={9}
              fontFamily="monospace"
              tickFormatter={(v) => v.toFixed(precision)}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />

            {/* Price Line */}
            <Line
              type="monotone"
              dataKey="close"
              stroke="#089981"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />

            {/* SMA Indicators */}
            {showSMA && (
              <Line
                type="monotone"
                dataKey="sma20"
                stroke="#3b82f6"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
            )}
            {showSMA && (
              <Line
                type="monotone"
                dataKey="sma50"
                stroke="#f59e0b"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
            )}

            {/* EMA Indicators */}
            {showEMA && (
              <Line
                type="monotone"
                dataKey="ema9"
                stroke="#14b8a6"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
            )}
            {showEMA && (
              <Line
                type="monotone"
                dataKey="ema21"
                stroke="#d946ef"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
            )}

            {/* Bollinger Bands Indicators */}
            {showBB && (
              <Line
                type="monotone"
                dataKey="bbUpper"
                stroke="#fb923c"
                strokeDasharray="4 4"
                strokeWidth={1}
                dot={false}
                opacity={0.8}
                isAnimationActive={false}
              />
            )}
            {showBB && (
              <Line
                type="monotone"
                dataKey="bbLower"
                stroke="#fb923c"
                strokeDasharray="4 4"
                strokeWidth={1}
                dot={false}
                opacity={0.8}
                isAnimationActive={false}
              />
            )}
            {showBB && (
              <Line
                type="monotone"
                dataKey="bbBasis"
                stroke="#f97316"
                strokeWidth={1}
                dot={false}
                opacity={0.6}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* 4. Moving Oscillators Sub-Charts */}
      {activeSubChart === 'rsi' && (
        <div className="w-full h-[110px] pt-1.5 border-t border-[#1e222d]" id="rsi-subchart">
          <div className="flex items-center justify-between text-[9px] text-[#868993] px-1.5 font-mono uppercase font-bold">
            <span>RELATIVE STRENGTH INDEX (RSI 14)</span>
            <span className="flex space-x-2">
              <span className="text-[#f23645]/80">BUY CEILING: 70</span>
              <span className="text-[#089981]/80">BUY FLOOR: 30</span>
            </span>
          </div>
          <ResponsiveContainer width="100%" height="80%">
            <ComposedChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#1e222d" opacity={0.5} />
              <XAxis dataKey="time" hide />
              <YAxis domain={[10, 90]} ticks={[30, 50, 70]} stroke="#868993" fontSize={8} fontFamily="monospace" tickLine={false} />
              <Tooltip content={<RsiTooltip />} />
              
              <ReferenceLine y={70} stroke="#f23645" strokeDasharray="3 3" strokeWidth={1} opacity={0.6} />
              <ReferenceLine y={30} stroke="#089981" strokeDasharray="3 3" strokeWidth={1} opacity={0.6} />
              <ReferenceLine y={50} stroke="#1e222d" strokeDasharray="2 2" strokeWidth={1} opacity={0.4} />

              <Line
                type="monotone"
                dataKey="rsi"
                stroke="#c084fc"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 5. MACD Histograms & Crossovers Sub-chart */}
      {activeSubChart === 'macd' && (
        <div className="w-full h-[110px] pt-1.5 border-t border-[#1e222d]" id="macd-subchart">
          <div className="flex items-center justify-between text-[9px] text-[#868993] px-1.5 font-mono uppercase font-bold">
            <span>MACD INDICATOR (12, 26, 9)</span>
          </div>
          <ResponsiveContainer width="100%" height="80%">
            <ComposedChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" stroke="#1e222d" opacity={0.5} />
              <XAxis dataKey="time" hide />
              <YAxis stroke="#868993" fontSize={8} fontFamily="monospace" tickLine={false} />
              <Tooltip content={<MacdTooltip />} />

              <Bar
                dataKey="macdHist"
                isAnimationActive={false}
              >
                {data.map((entry, index) => {
                  const value = entry.macdHist || 0;
                  const barColor = value >= 0 ? '#089981' : '#f23645';
                  return <rect key={`bar-${index}`} fill={barColor} opacity={0.65} />;
                })}
              </Bar>

              <Line
                type="monotone"
                dataKey="macdLine"
                stroke="#22d3ee"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="signalLine"
                stroke="#a855f7"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={false}
              />
              <ReferenceLine y={0} stroke="#1e222d" opacity={0.5} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
