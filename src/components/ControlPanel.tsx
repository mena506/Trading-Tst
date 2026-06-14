/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MarketAsset, IndicatorData } from '../types';
import { Settings, Coins, Flame, KeyRound, Globe, Check, AlertCircle, Database, Zap } from 'lucide-react';

interface ControlPanelProps {
  assets: MarketAsset[];
  selectedAsset: MarketAsset;
  onSelectAsset: (asset: MarketAsset) => void;
  selectedTimeframe: string;
  onSelectTimeframe: (timeframe: string) => void;
  lastCandle: IndicatorData | null;
  onPlaceOrder: (type: 'BUY' | 'SELL', price: number, qty: number, sl?: number, tp?: number) => void;
  autoTradeEnabled: boolean;
  onToggleAutoTrade: (enabled: boolean) => void;
  massiveApiKey: string;
  onUpdateMassiveApiKey: (key: string) => void;
  apifyToken: string;
  onUpdateApifyToken: (token: string) => void;
  forceSim: boolean;
  onToggleForceSim: (sim: boolean) => void;
}

export default function ControlPanel({
  assets,
  selectedAsset,
  onSelectAsset,
  selectedTimeframe,
  onSelectTimeframe,
  lastCandle,
  onPlaceOrder,
  autoTradeEnabled,
  onToggleAutoTrade,
  massiveApiKey,
  onUpdateMassiveApiKey,
  apifyToken,
  onUpdateApifyToken,
  forceSim,
  onToggleForceSim,
}: ControlPanelProps) {
  const [qty, setQty] = useState<number>(0.1);
  const [isApiKeyEditing, setIsApiKeyEditing] = useState(false);
  const [localKey, setLocalKey] = useState(massiveApiKey);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [isApifyEditing, setIsApifyEditing] = useState(false);
  const [localApify, setLocalApify] = useState(apifyToken);
  const [apifySaveSuccess, setApifySaveSuccess] = useState(false);

  const currentPrice = lastCandle?.close || 0;
  const precision = selectedAsset.precision;

  // Pre-calculated target recommendations for manual trades
  const tpPrice = +(currentPrice * 1.02).toFixed(precision);
  const slPrice = +(currentPrice * 0.985).toFixed(precision);

  const handleSaveKey = () => {
    onUpdateMassiveApiKey(localKey);
    setIsApiKeyEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleSaveApify = () => {
    onUpdateApifyToken(localApify);
    setIsApifyEditing(false);
    setApifySaveSuccess(true);
    setTimeout(() => setApifySaveSuccess(false), 2000);
  };

  React.useEffect(() => {
    setLocalApify(apifyToken);
  }, [apifyToken]);

  return (
    <div className="bg-[#131722] border border-[#1e222d] rounded p-4 flex flex-col space-y-4 shadow-sm" id="control-panel-container">
      {/* 1. Asset & Timeframe Header Selector */}
      <div>
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] flex items-center space-x-1.5 mb-2.5">
          <Coins className="w-3.5 h-3.5 text-[#089981]" />
          <span>Watchlist Market Asset</span>
        </h3>
        
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-4 gap-1.5" id="asset-selectors">
          {assets.map((asset) => {
            const isSelected = selectedAsset.symbol === asset.symbol;
            return (
              <button
                key={asset.symbol}
                id={`asset-btn-${asset.symbol}`}
                onClick={() => onSelectAsset(asset)}
                className={`flex flex-col items-center justify-center py-1.5 px-1.5 rounded border text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#089981] bg-[#089981]/10 text-white font-semibold'
                    : 'border-[#1e222d] bg-[#090a0d] text-[#868993] hover:border-[#2a2e39] hover:text-white'
                }`}
              >
                <span className="text-[10px] font-bold font-mono uppercase tracking-wide">{asset.symbol}</span>
                <span className="text-[9px] text-[#868993] font-sans truncate w-full">{asset.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Chart Settings & Timeframe Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] mb-1.5 font-mono">
            Granularity Timeframe
          </h4>
          <div className="flex space-x-1 border border-[#1e222d] bg-[#090a0d] p-1 rounded">
            {['1m', '5m', '15m'].map((tf) => (
              <button
                key={tf}
                id={`timeframe-btn-${tf}`}
                onClick={() => onSelectTimeframe(tf)}
                className={`flex-1 py-0.5 px-1.5 text-[9px] font-bold font-mono rounded cursor-pointer transition-colors ${
                  selectedTimeframe === tf
                    ? 'bg-[#089981] text-white'
                    : 'text-[#868993] hover:text-white'
                }`}
              >
                {tf === '1m' ? '1 MIN' : tf === '5m' ? '5 MIN' : '15 MIN'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] mb-1.5 font-mono">
            Market Data Mode
          </h4>
          <div className="flex space-x-1 border border-[#1e222d] bg-[#090a0d] p-1 rounded">
            <button
              onClick={() => onToggleForceSim(false)}
              className={`flex-1 py-0.5 px-1 text-[9px] font-bold font-mono rounded cursor-pointer transition-colors flex items-center justify-center space-x-1 ${
                !forceSim
                  ? 'bg-blue-600 text-white'
                  : 'text-[#868993] hover:text-white'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>LIVE</span>
            </button>
            <button
              onClick={() => onToggleForceSim(true)}
              className={`flex-1 py-0.5 px-1 text-[9px] font-bold font-mono rounded cursor-pointer transition-colors flex items-center justify-center space-x-1 ${
                forceSim
                  ? 'bg-purple-600 text-white'
                  : 'text-[#868993] hover:text-white'
              }`}
            >
              <Flame className="w-3 h-3" />
              <span>SIMULATED</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 pt-3 border-t border-[#1e222d]">
        {/* 3. Paper Trading Interface */}
        <div className="flex flex-col space-y-3">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] flex items-center space-x-1.5">
            <Flame className="w-3.5 h-3.5 text-[#f23645]" />
            <span>Tactical Placement Desk</span>
          </h3>

          <div className="bg-[#090a0d] border border-[#1e222d] rounded p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#868993] font-bold uppercase">Order Quantity ({selectedAsset.baseCurrency})</span>
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => setQty(Math.max(0.01, qty - 0.1))}
                  className="w-5 h-5 border border-[#1e222d] bg-[#131722] rounded flex items-center justify-center text-[#868993] hover:text-white hover:border-[#2a2e39] cursor-pointer text-xs font-bold"
                >
                  -
                </button>
                <span className="font-mono text-[11px] font-bold text-white px-2 py-0.5 border border-[#1e222d] bg-[#131722] rounded">
                  {qty.toFixed(2)}
                </span>
                <button
                  onClick={() => setQty(qty + 0.1)}
                  className="w-5 h-5 border border-[#1e222d] bg-[#131722] rounded flex items-center justify-center text-[#868993] hover:text-white hover:border-[#2a2e39] cursor-pointer text-xs font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2" id="trade-order-execution">
              <button
                id="place-buy-order-btn"
                onClick={() => onPlaceOrder('BUY', currentPrice, qty, slPrice, tpPrice)}
                disabled={currentPrice === 0}
                className="py-2.5 bg-[#089981] hover:brightness-110 text-white font-bold rounded transition-colors cursor-pointer flex flex-col items-center justify-center select-none active:scale-[0.98]"
              >
                <span className="text-xs tracking-wider uppercase font-bold">BUY / LONG</span>
                <span className="text-[9px] font-mono font-medium text-white/80 mt-0.5">
                  @ {currentPrice ? currentPrice.toFixed(precision) : '0.00'}
                </span>
              </button>

              <button
                id="place-sell-order-btn"
                onClick={() => onPlaceOrder('SELL', currentPrice, qty, slPrice, tpPrice)}
                disabled={currentPrice === 0}
                className="py-2.5 bg-[#f23645] hover:brightness-110 text-white font-bold rounded transition-colors cursor-pointer flex flex-col items-center justify-center select-none active:scale-[0.98]"
              >
                <span className="text-xs tracking-wider uppercase font-bold">SELL / SHORT</span>
                <span className="text-[9px] font-mono font-medium text-white/80 mt-0.5">
                  @ {currentPrice ? currentPrice.toFixed(precision) : '0.00'}
                </span>
              </button>
            </div>

            <div className="flex justify-between text-[9px] text-[#868993] font-mono uppercase">
              <span>Lev margin: {((qty * currentPrice) / 10).toFixed(2)} USD</span>
              <span>fees: 0.08 USD</span>
            </div>
          </div>
        </div>

        {/* 4. Auto-Trading Signal Automation Switch */}
        <div className="flex flex-col space-y-3 pt-2 border-t border-[#1e222d]/60">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] flex items-center space-x-1.5">
            <Settings className="w-3.5 h-3.5 text-purple-400" />
            <span>AI Signal Automation</span>
          </h3>

          <div className="bg-[#090a0d] border border-[#1e222d] rounded p-3 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col space-y-0.5">
                <span className="text-xs font-bold text-white uppercase">Gemini Auto-Order</span>
                <span className="text-[10px] text-[#868993] leading-normal">
                  Automatically place paper-trades as soon as Gemini issues signals.
                </span>
              </div>
              <button
                id="toggle-autotrade-btn"
                onClick={() => onToggleAutoTrade(!autoTradeEnabled)}
                className={`w-10 h-5.5 rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
                  autoTradeEnabled ? 'bg-[#089981]' : 'bg-[#1e222d]'
                }`}
              >
                <div
                  className={`bg-white w-4.5 h-4.5 rounded-full shadow-sm transform transition ${
                    autoTradeEnabled ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="bg-purple-500/5 border border-purple-500/20 rounded p-2 flex items-start space-x-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
              <p className="text-[9px] text-purple-300 leading-normal">
                Risk limits: Auto-executes using 1.5% stop loss and 2.5% take profit margins.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Massive.com API Key Setting */}
      <div className="border-t border-[#1e222d] pt-3">
        <div className="bg-[#090a0d] rounded p-3 border border-[#1e222d]/80 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-[#868993]">
              <KeyRound className="w-3.5 h-3.5 text-blue-500" />
              <span>Massive.com API Token</span>
            </div>
            {!isApiKeyEditing ? (
              <button
                onClick={() => setIsApiKeyEditing(true)}
                className="text-[9px] text-blue-400 hover:text-blue-300 cursor-pointer uppercase underline font-bold"
              >
                Change
              </button>
            ) : (
              <div className="flex space-x-1.5">
                <button
                  onClick={() => setIsApiKeyEditing(false)}
                  className="text-[9px] text-[#868993] hover:text-gray-400 cursor-pointer uppercase font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveKey}
                  className="text-[9px] text-[#089981] hover:text-emerald-300 cursor-pointer uppercase font-bold flex items-center space-x-0.5"
                >
                  <Check className="w-2.5 h-2.5" />
                  <span>Save</span>
                </button>
              </div>
            )}
          </div>

          {!isApiKeyEditing ? (
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-blue-400 bg-blue-500/5 border border-blue-500/10 px-2 py-1 rounded truncate w-full">
                {massiveApiKey ? massiveApiKey : 'No API key configured.'}
              </span>
              {saveSuccess && (
                <span className="text-[9px] text-[#089981] ml-2 animate-pulse font-mono font-bold shrink-0">
                  COMPLETED
                </span>
              )}
            </div>
          ) : (
            <input
              type="text"
              value={localKey}
              onChange={(e) => setLocalKey(e.target.value)}
              className="w-full font-mono text-[10px] text-white bg-[#131722] border border-[#2a2e39] rounded py-1 px-2.5 focus:outline-none focus:border-blue-500"
              placeholder="Enter Massive SDK API Key..."
            />
          )}

          <div className="flex items-center space-x-1.5 text-[9px] text-[#868993]">
            <Globe className="w-3 h-3 text-blue-500 animate-pulse" />
            <span className="leading-tight">Decentralized P2P data stream is verified over local nodes.</span>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1e222d] pt-3">
        <div className="bg-[#090a0d] rounded p-3 border border-[#1e222d]/80 flex flex-col space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-[#868993]">
              <Database className="w-3.5 h-3.5 text-purple-400" />
              <span>Twelve Data API Key</span>
            </div>
            {!isApifyEditing ? (
              <button
                onClick={() => setIsApifyEditing(true)}
                className="text-[9px] text-purple-400 hover:text-purple-300 cursor-pointer uppercase underline font-bold"
              >
                Change
              </button>
            ) : (
              <div className="flex space-x-1.5">
                <button
                  onClick={() => setIsApifyEditing(false)}
                  className="text-[9px] text-[#868993] hover:text-gray-400 cursor-pointer uppercase font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveApify}
                  className="text-[9px] text-[#a855f7] hover:text-purple-300 cursor-pointer uppercase font-bold flex items-center space-x-0.5"
                >
                  <Check className="w-2.5 h-2.5" />
                  <span>Save</span>
                </button>
              </div>
            )}
          </div>

          {!isApifyEditing ? (
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-purple-400 bg-purple-500/5 border border-purple-500/10 px-2 py-1 rounded truncate w-full">
                {apifyToken ? `${apifyToken.substring(0, 6)}...${apifyToken.substring(Math.max(0, apifyToken.length - 6))}` : '7f6eed8479654bcbb58418ee0c95c00c'}
              </span>
              {apifySaveSuccess && (
                <span className="text-[9px] text-[#089981] ml-2 animate-pulse font-mono font-bold shrink-0">
                  COMPLETED
                </span>
              )}
            </div>
          ) : (
            <input
              type="text"
              value={localApify}
              onChange={(e) => setLocalApify(e.target.value)}
              className="w-full font-mono text-[10px] text-white bg-[#131722] border border-[#2a2e39] rounded py-1 px-2.5 focus:outline-none focus:border-purple-500"
              placeholder="Enter Twelve Data API Token"
            />
          )}

          <div className="flex items-center space-x-1.5 text-[9px] text-[#868993]">
            <Zap className="w-3 h-3 text-purple-400 animate-pulse" />
            <span className="leading-tight">Using unified Twelve Data real-time metrics feed.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
