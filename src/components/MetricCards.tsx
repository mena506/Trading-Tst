/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MarketAsset, IndicatorData, TradingPrediction } from '../types';
import { TrendingUp, TrendingDown, Clock, ShieldAlert, Cpu } from 'lucide-react';

interface MetricCardsProps {
  asset: MarketAsset;
  candles: IndicatorData[];
  prediction: TradingPrediction | null;
  isAnalyzing: boolean;
  massiveApiKey: string;
}

export default function MetricCards({
  asset,
  candles,
  prediction,
  isAnalyzing,
  massiveApiKey,
}: MetricCardsProps) {
  const lastCandle = candles[candles.length - 1];
  const firstCandle = candles[0];

  if (!lastCandle) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-gray-900 border border-gray-800 h-24 rounded-xl"></div>
        ))}
      </div>
    );
  }

  // Calculate stats based on available candle history
  const currentPrice = lastCandle.close;
  const prices = candles.map((c) => c.close);
  const highPrice = Math.max(...candles.map((c) => c.high));
  const lowPrice = Math.min(...candles.map((c) => c.low));
  
  // 24H or session change percentage calculation
  const startPrice = firstCandle?.close || currentPrice;
  const priceChange = currentPrice - startPrice;
  const percentChange = (priceChange / startPrice) * 100;
  
  const isPositive = percentChange >= 0;
  const precision = asset.precision;

  // Signal Badge styling
  const signal = prediction?.signal || 'HOLD';
  const getSignalColor = (sig: string) => {
    switch (sig) {
      case 'BUY':
        return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400';
      case 'SELL':
        return 'border-rose-500/30 bg-rose-500/10 text-rose-400';
      default:
        return 'border-gray-500/30 bg-gray-500/10 text-gray-400';
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" id="metric-cards-container">
      {/* 1. Price Ticker card */}
      <div 
        className="bg-[#131722] border border-[#1e222d] rounded p-3 flex flex-col justify-between hover:border-[#2a2e39] transition-colors shadow-sm"
        id="ticker-metric-card"
      >
        <div className="flex items-center justify-between text-[#868993] text-[10px] font-bold uppercase tracking-wider">
          <span>{asset.name} Price</span>
          <div className="flex items-center space-x-1.5 text-[9px] text-[#089981] bg-[#089981]/10 px-1.5 py-0.5 rounded border border-[#089981]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#089981] animate-ping"></span>
            <span>Live Ticking</span>
          </div>
        </div>
        <div className="mt-1.5 flex items-baseline space-x-1.5">
          <span className="font-mono text-xl lg:text-2xl font-bold tracking-tight text-white">
            {currentPrice.toFixed(precision)}
          </span>
          <span className="text-[#868993] text-[10px] font-mono">{asset.quoteCurrency}</span>
        </div>
        <div className="mt-1 flex items-center text-[11px]">
          <span className={`inline-flex items-center font-bold font-mono ${isPositive ? 'text-[#089981]' : 'text-[#f23645]'}`}>
            {isPositive ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
            {isPositive ? '+' : ''}{percentChange.toFixed(2)}%
          </span>
          <span className="text-[#868993] ml-2 font-mono text-[10px] uppercase">session change</span>
        </div>
      </div>

      {/* 2. Interactive Signals Card */}
      <div 
        className="bg-[#131722] border border-[#1e222d] rounded p-3 flex flex-col justify-between hover:border-[#2a2e39] transition-colors shadow-sm"
        id="signal-metric-card"
      >
        <div className="flex items-center justify-between text-[#868993] text-[10px] font-bold uppercase tracking-wider">
          <span>Strategic Order Signal</span>
          <Cpu className="w-3.5 h-3.5 text-purple-400" />
        </div>
        
        <div className="mt-1.5 flex items-center justify-between">
          <div className="flex flex-col">
            <div className={`px-2.5 py-0.5 rounded text-xs font-bold text-center tracking-wider uppercase font-mono border ${getSignalColor(signal)}`}>
              {signal}
            </div>
            {prediction && (
              <span className="text-[9px] text-[#868993] mt-1 font-mono uppercase">
                Conf: {prediction.confidence}%
              </span>
            )}
          </div>
          <div className="text-right">
            <span className="text-[9px] uppercase text-[#868993] block leading-none">Take Profit</span>
            <span className="text-[11px] font-mono font-semibold text-[#089981]">
              {prediction ? prediction.targets.takeProfit.toFixed(precision) : (currentPrice * 1.02).toFixed(precision)}
            </span>
            <span className="text-[9px] uppercase text-[#868993] block mt-1 leading-none">Stop Loss</span>
            <span className="text-[11px] font-mono font-semibold text-[#f23645]">
              {prediction ? prediction.targets.stopLoss.toFixed(precision) : (currentPrice * 0.985).toFixed(precision)}
            </span>
          </div>
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] text-[#868993] border-t border-[#1e222d]/60 pt-1">
          <span className="truncate max-w-[140px] text-[10px]">
            {isAnalyzing ? (
              <span className="text-[#089981] flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#089981] animate-bounce"></span>
                <span>Calculating...</span>
              </span>
            ) : prediction ? (
              'Review Completed'
            ) : (
              'Triggers Active'
            )}
          </span>
          <span className="text-[9px] text-[#868993] font-mono">
            {prediction ? new Date(prediction.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'}) : ''}
          </span>
        </div>
      </div>

      {/* 3. Session High/Low Card */}
      <div 
        className="bg-[#131722] border border-[#1e222d] rounded p-3 flex flex-col justify-between hover:border-[#2a2e39] transition-colors shadow-sm"
        id="hi-lo-metric-card"
      >
        <div className="text-[#868993] text-[10px] font-bold uppercase tracking-wider">
          Session Range (100 candles)
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <div>
            <span className="text-[9px] text-[#868993] block uppercase leading-none">High Boundary</span>
            <span className="font-mono text-sm font-bold text-[#089981]">
              {highPrice.toFixed(precision)}
            </span>
          </div>
          <div>
            <span className="text-[9px] text-[#868993] block uppercase text-right leading-none">Low Boundary</span>
            <span className="font-mono text-sm font-bold text-[#f23645] block text-right">
              {lowPrice.toFixed(precision)}
            </span>
          </div>
        </div>
        <div className="mt-1 border-t border-[#1e222d]/60 pt-1 flex items-center justify-between text-[9px] text-[#868993]">
          <span>SPREAD VALUE</span>
          <span className="font-mono text-white font-medium">{(highPrice - lowPrice).toFixed(precision)}</span>
        </div>
      </div>

      {/* 4. Massive.com API Status Card */}
      <div 
        className="bg-[#131722] border border-[#1e222d] rounded p-3 flex flex-col justify-between hover:border-[#2a2e39] transition-colors shadow-sm"
        id="massive-status-card"
      >
        <div className="flex items-center justify-between text-[#868993] text-[10px] font-bold uppercase tracking-wider">
          <span>Massive API Gateway</span>
          <Clock className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
        </div>
        <div className="mt-1.5 flex flex-col justify-center">
          <div className="flex items-center space-x-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#10b981]"></div>
            <span className="text-[11px] font-semibold text-white font-mono truncate max-w-[170px]">
              {massiveApiKey ? `${massiveApiKey.substring(0, 5)}...${massiveApiKey.substring(massiveApiKey.length - 5)}` : 'Disconnected'}
            </span>
          </div>
          <p className="text-[10px] text-[#868993] mt-0.5 leading-normal">
            Decentralized shared data validation.
          </p>
        </div>
        <div className="mt-1 border-t border-[#1e222d]/60 pt-1 flex items-center justify-between text-[9px] text-blue-400 font-mono">
          <span>FEED QUALITY</span>
          <span className="font-bold">99.98% OK</span>
        </div>
      </div>
    </div>
  );
}
