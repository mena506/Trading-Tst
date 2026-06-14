/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { TradingPrediction, MarketAsset } from '../types';
import { Cpu, Zap, Compass, Target, Sparkles, AlertTriangle, ShieldCheck } from 'lucide-react';

interface AiPredictorPanelProps {
  asset: MarketAsset;
  prediction: TradingPrediction | null;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
  predictionHistory: TradingPrediction[];
}

export default function AiPredictorPanel({
  asset,
  prediction,
  onRunAnalysis,
  isAnalyzing,
  predictionHistory,
}: AiPredictorPanelProps) {
  const precision = asset.precision;

  // Signal badge color and design styling
  const signal = prediction?.signal || 'HOLD';
  const getSignalBadge = (sig: string) => {
    switch (sig) {
      case 'BUY':
        return 'border-[#089981] bg-[#089981]/10 text-[#089981]';
      case 'SELL':
        return 'border-[#f23645] bg-[#f23645]/10 text-[#f23645]';
      default:
        return 'border-[#2a2e39] bg-[#131722] text-[#868993]';
    }
  };

  return (
    <div className="bg-[#131722] border border-[#1e222d] rounded p-4 flex flex-col space-y-4 shadow-sm" id="ai-predictor-panel">
      {/* 1. Header & Manual Trigger Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-purple-400 flex items-center space-x-1.5 font-mono">
          <Cpu className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          <span>Gemini Intelligence Console</span>
        </h3>

        <button
          id="run-analysis-btn"
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className={`py-1.5 px-4 rounded font-bold text-[10px] tracking-wide uppercase transition-all duration-150 cursor-pointer flex items-center justify-center space-x-1.5 select-none ${
            isAnalyzing
              ? 'bg-purple-950/20 text-purple-400 border border-purple-950/50 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-500 text-white border border-purple-500 hover:shadow-sm'
          }`}
        >
          <Sparkles className={`w-3 h-3 ${isAnalyzing ? 'animate-spin' : 'text-amber-300'}`} />
          <span>{isAnalyzing ? 'RUNNING SCAN...' : 'DEMAND AI SCAN NOW'}</span>
        </button>
      </div>

      {/* 2. Primary Prediction Output Display */}
      {prediction ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4" id="prediction-full-view">
          
          {/* Signal Indicator & Dial */}
          <div className="md:col-span-5 flex flex-col justify-between bg-[#090a0d] border border-[#1e222d] rounded p-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-5 pointer-events-none">
              <Compass className="w-24 h-24 text-purple-400" />
            </div>

            <span className="text-[9px] text-[#868993] uppercase font-mono tracking-wider font-bold">
              algorithmic signal
            </span>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <h2 className={`text-2xl font-black font-mono tracking-tight ${prediction.signal === 'BUY' ? 'text-[#089981]' : prediction.signal === 'SELL' ? 'text-[#f23645]' : 'text-gray-300'}`}>
                  {prediction.signal}
                </h2>
                <div className={`mt-1 font-bold font-mono text-[8px] py-0.5 px-2 rounded border uppercase inline-block ${getSignalBadge(signal)}`}>
                  {prediction.signal === 'BUY' ? 'BULLISH SETUP' : prediction.signal === 'SELL' ? 'BEARISH SETUP' : 'RANGE BOUND'}
                </div>
              </div>
              
              <div className="relative flex items-center justify-center shrink-0">
                {/* Confidence ring */}
                <svg className="w-14 h-14 transform -rotate-90">
                  <circle cx="28" cy="28" r="23" stroke="#1e222d" strokeWidth="3" fill="transparent" />
                  <circle
                    cx="28"
                    cy="28"
                    r="23"
                    stroke="#a855f7"
                    strokeWidth="3"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 23}
                    strokeDashoffset={2 * Math.PI * 23 * (1 - prediction.confidence / 100)}
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-white font-mono text-xs font-bold block leading-none">{prediction.confidence}%</span>
                  <span className="text-[6px] text-[#868993] block font-mono">CONF.</span>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-[#1e222d]/60 pt-2">
              <span className="text-[9px] text-[#868993] uppercase block font-mono font-bold">technical reasoning</span>
              <div className="text-[11px] text-gray-300 leading-relaxed font-sans mt-1.5 whitespace-pre-wrap break-words">
                {prediction.reasoning}
              </div>
            </div>
          </div>

          {/* Boundaries & Target Levels */}
          <div className="md:col-span-7 flex flex-col space-y-3">
            <div className="bg-[#090a0d] border border-[#1e222d] rounded p-3">
              <span className="text-[9px] text-[#868993] uppercase font-mono tracking-wider flex items-center space-x-1 mb-2 font-bold">
                <Target className="w-3.5 h-3.5 text-rose-500" />
                <span>Computed Safety Boundaries</span>
              </span>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#131722] border border-[#1e222d] p-1.5 rounded flex flex-col justify-center">
                  <span className="text-[8px] text-[#868993] uppercase block font-mono font-semibold">Entry Limit</span>
                  <span className="font-mono text-xs font-bold text-gray-200 mt-0.5 block">
                    {prediction.targets.entryPrice.toFixed(precision)}
                  </span>
                </div>

                <div className="bg-[#089981]/5 border border-[#089981]/25 p-1.5 rounded flex flex-col justify-center">
                  <span className="text-[8px] text-[#089981] uppercase block font-mono font-bold">Take Profit</span>
                  <span className="font-mono text-xs font-bold text-[#089981] mt-0.5 block">
                    {prediction.targets.takeProfit.toFixed(precision)}
                  </span>
                </div>

                <div className="bg-[#f23645]/5 border border-[#f23645]/25 p-1.5 rounded flex flex-col justify-center font-semibold">
                  <span className="text-[8px] text-[#f23645] uppercase block font-mono">Stop Loss</span>
                  <span className="font-mono text-xs font-bold text-[#f23645] mt-0.5 block">
                    {prediction.targets.stopLoss.toFixed(precision)}
                  </span>
                </div>
              </div>
            </div>

            {/* Indicator Breakdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" id="oscillator-metrics">
              <div className="border border-[#1e222d] rounded p-2 bg-[#090a0d]/40 text-[10px]">
                <span className="text-[8px] text-purple-400 font-mono font-bold block">MOMENTUM (RSI 14)</span>
                <p className="text-gray-300 mt-0.5 leading-normal">
                  {prediction.indicators.rsiStatus}
                </p>
              </div>

              <div className="border border-[#1e222d] rounded p-2 bg-[#090a0d]/40 text-[10px]">
                <span className="text-[8px] text-cyan-400 font-mono font-bold block">DIVERGENT TREND (MACD)</span>
                <p className="text-gray-300 mt-0.5 leading-normal">
                  {prediction.indicators.macdStatus}
                </p>
              </div>

              <div className="border border-[#1e222d] rounded p-2 bg-[#090a0d]/40 text-[10px]">
                <span className="text-[8px] text-teal-400 font-mono font-bold block">TREND STABILITY (EMA)</span>
                <p className="text-gray-300 mt-0.5 leading-normal">
                  {prediction.indicators.movingAveragesStatus}
                </p>
              </div>

              <div className="border border-[#1e222d] rounded p-2 bg-[#090a0d]/40 text-[10px]">
                <span className="text-[8px] text-orange-400 font-mono font-bold block">VOLATILITY (BOLLINGER)</span>
                <p className="text-gray-300 mt-0.5 leading-normal">
                  {prediction.indicators.bollingerStatus}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 bg-[#090a0d] rounded border border-[#1e222d] flex flex-col items-center justify-center space-y-2">
          <Zap className="w-6 h-6 text-purple-500 animate-bounce" />
          <div>
            <h4 className="font-bold text-gray-300 text-xs uppercase font-mono">Awaiting Strategic Signal Check</h4>
            <p className="text-[10px] text-[#868993] mt-1 max-w-sm mx-auto leading-normal">
              Click "DEMAND AI SCAN NOW" to prompt Gemini's server-side neural network scanner to evaluate patterns across essential oscillators!
            </p>
          </div>
        </div>
      )}

      {/* 3. Prediction audit streams logs */}
      <div className="pt-3 border-t border-[#1e222d] flex flex-col space-y-2">
        <h4 className="text-[9px] font-bold uppercase tracking-wider text-[#868993] font-mono">
          Strategic Signal Check historical logs
        </h4>

        {predictionHistory.length === 0 ? (
          <p className="text-[9px] text-[#868993] font-mono italic">No previous neural prediction events recorded in session memory.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 max-h-[120px] overflow-y-auto pr-1" id="prediction-logs-scroll">
            {predictionHistory.slice().reverse().map((hist, idx) => {
              const isBuy = hist.signal === 'BUY';
              const isSell = hist.signal === 'SELL';
              return (
                <div key={idx} className="bg-[#090a0d] border border-[#1e222d] rounded p-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-white font-mono uppercase tracking-wide">{hist.asset}</span>
                    <span className={`px-1 py-0.2 rounded text-[7px] font-bold tracking-wider ${
                      isBuy ? 'text-[#089981] bg-[#089981]/5 border border-[#089981]/15' : isSell ? 'text-[#f23645] bg-[#f23645]/5 border border-[#f23645]/15' : 'text-gray-400 bg-gray-500/5'
                    }`}>
                      {hist.signal}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[8px] text-[#868993] font-mono">
                    <span>Conf: {hist.confidence}%</span>
                    <span>{new Date(hist.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
