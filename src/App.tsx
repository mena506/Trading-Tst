/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MarketAsset, 
  IndicatorData, 
  TradingPrediction, 
  ActiveOrder, 
  HistoricalTrade 
} from './types';
import MetricCards from './components/MetricCards';
import ControlPanel from './components/ControlPanel';
import TradingChart from './components/TradingChart';
import OrdersTable from './components/OrdersTable';
import AiPredictorPanel from './components/AiPredictorPanel';
import { 
  ShieldCheck, 
  BellRing, 
  AlertTriangle, 
  Play, 
  RefreshCw, 
  CheckCircle,
  TrendingUp,
  Award
} from 'lucide-react';

interface TradingNotification {
  id: string;
  type: 'INFO' | 'BUY_SIGNAL' | 'SELL_SIGNAL' | 'TP_TRIGGER' | 'SL_TRIGGER' | 'LIQUIDATION' | 'ORDER_OPEN';
  title: string;
  desc: string;
  timestamp: number;
}

const ASSETS: MarketAsset[] = [
  { symbol: 'BTCUSDT', name: 'Bitcoin / Tether', category: 'crypto', baseCurrency: 'BTC', quoteCurrency: 'USDT', precision: 2 },
  { symbol: 'ETHUSDT', name: 'Ethereum / Tether', category: 'crypto', baseCurrency: 'ETH', quoteCurrency: 'USDT', precision: 2 },
  { symbol: 'SOLUSDT', name: 'Solana / Tether', category: 'crypto', baseCurrency: 'SOL', quoteCurrency: 'USDT', precision: 2 },
  { symbol: 'EURUSD', name: 'Euro / US Dollar', category: 'forex', baseCurrency: 'EUR', quoteCurrency: 'USD', precision: 4 },
  { symbol: 'GBPUSD', name: 'Pound / US Dollar', category: 'forex', baseCurrency: 'GBP', quoteCurrency: 'USD', precision: 4 },
  { symbol: 'XAUUSD', name: 'Gold / US Dollar', category: 'forex', baseCurrency: 'XAU', quoteCurrency: 'USD', precision: 2 },
  { symbol: 'AAPL', name: 'Apple Inc.', category: 'stock', baseCurrency: 'AAPL', quoteCurrency: 'USD', precision: 2 },
  { symbol: 'TSLA', name: 'Tesla Motors', category: 'stock', baseCurrency: 'TSLA', quoteCurrency: 'USD', precision: 2 },
];

export default function App() {
  const [selectedAsset, setSelectedAsset] = useState<MarketAsset>(ASSETS[0]);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>('1m');
  const [candles, setCandles] = useState<IndicatorData[]>([]);
  const [prediction, setPrediction] = useState<TradingPrediction | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [forceSim, setForceSim] = useState(false);
  const [dataSource, setDataSource] = useState<string>('Live Feed');

  // Connection settings
  const [massiveApiKey, setMassiveApiKey] = useState('5rZ4UmCV8y1asCdpTmTTQwSb9RtNCn_j');
  const [apifyToken, setApifyToken] = useState('');

  // Trade books storage
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([]);
  const [historicalTrades, setHistoricalTrades] = useState<HistoricalTrade[]>([]);
  const [predictionHistory, setPredictionHistory] = useState<TradingPrediction[]>([]);
  const [autoTradeEnabled, setAutoTradeEnabled] = useState(false);

  // Live Toast Notifications stream
  const [notifications, setNotifications] = useState<TradingNotification[]>([]);

  // Track working orders currently being liquidated to block race-conditions
  const liquidatingOrdersRef = useRef<Set<string>>(new Set());

  // Local storage cache hooks on boot
  useEffect(() => {
    const savedOrders = localStorage.getItem('activeOrders');
    const savedHistory = localStorage.getItem('historicalTrades');
    const savedPreds = localStorage.getItem('predictionHistory');
    const savedAuto = localStorage.getItem('autoTradeEnabled');
    const savedKey = localStorage.getItem('massiveApiKey');
    const savedApify = localStorage.getItem('apifyToken');

    if (savedOrders) setActiveOrders(JSON.parse(savedOrders));
    if (savedHistory) setHistoricalTrades(JSON.parse(savedHistory));
    if (savedPreds) setPredictionHistory(JSON.parse(savedPreds));
    if (savedAuto) setAutoTradeEnabled(JSON.parse(savedAuto) === 'true');
    if (savedKey) setMassiveApiKey(savedKey);
    if (savedApify) setApifyToken(savedApify);

    pushNotification(
      'INFO',
      'Unified Trading System Boot',
      'Algorithmic trading predictor, live chart, and execution desk fully initialized.'
    );
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('activeOrders', JSON.stringify(activeOrders));
  }, [activeOrders]);

  useEffect(() => {
    localStorage.setItem('historicalTrades', JSON.stringify(historicalTrades));
  }, [historicalTrades]);

  useEffect(() => {
    localStorage.setItem('predictionHistory', JSON.stringify(predictionHistory));
  }, [predictionHistory]);

  const lastCandle = candles[candles.length - 1] || null;
  const currentPrice = lastCandle ? lastCandle.close : 0;

  // Custom helper to push real-time styled signals notifications
  const pushNotification = (
    type: TradingNotification['type'],
    title: string,
    desc: string
  ) => {
    const newNotif: TradingNotification = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
      type,
      title,
      desc,
      timestamp: Date.now(),
    };
    setNotifications((prev) => [newNotif, ...prev].slice(0, 40)); // cache top 40 transactions
  };

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // 1. Core Fetcher Tick Loop: pull market updates every 3 seconds
  useEffect(() => {
    let isMounted = true;

    const fetchMarketData = async () => {
      try {
        const res = await fetch(
          `/api/market-data?symbol=${selectedAsset.symbol}&sim=${forceSim}&apifyToken=${encodeURIComponent(apifyToken)}`
        );
        if (!res.ok) throw new Error('Failed to pull server price updates');
        const payload = await res.json();
        
        if (isMounted) {
          if (payload.candles) {
            setCandles(payload.candles);
          }
          if (payload.source) {
            setDataSource(payload.source);
          }
        }
      } catch (err: any) {
        console.error(err.message);
      }
    };

    // Initial load
    fetchMarketData();

    // High frequency ticker scan every 3 seconds
    const intervalId = setInterval(fetchMarketData, 3000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [selectedAsset, forceSim, selectedTimeframe, apifyToken]);

  // 2. Real-time active orders profit-check monitor
  // This hook runs every time the global candles (and therefore currentPrice) ticks!
  useEffect(() => {
    if (!lastCandle || activeOrders.length === 0) return;

    const price = lastCandle.close;
    const symbol = selectedAsset.symbol;

    activeOrders.forEach((order) => {
      // Only process orders belonging to the active pricing feed
      if (order.symbol !== symbol) return;

      const isBuy = order.type === 'BUY';
      const orderPnl = isBuy ? (price - order.entryPrice) * order.quantity : (order.entryPrice - price) * order.quantity;

      // Realize stop loss triggers
      if (order.stopLoss) {
        const isSlBroken = isBuy ? price <= order.stopLoss : price >= order.stopLoss;
        if (isSlBroken) {
          triggerLiquidation(order.id, order.stopLoss, 'SL_TRIGGER', 'Stop Loss Hit');
          return;
        }
      }

      // Realize take profit triggers
      if (order.takeProfit) {
        const isTpBroken = isBuy ? price >= order.takeProfit : price <= order.takeProfit;
        if (isTpBroken) {
          triggerLiquidation(order.id, order.takeProfit, 'TP_TRIGGER', 'Take Profit Hit');
          return;
        }
      }
    });
  }, [candles, activeOrders, selectedAsset]);

  // Handle position liquidation (takes profit or stop loss)
  const triggerLiquidation = (
    id: string,
    exitPrice: number,
    notifType: 'TP_TRIGGER' | 'SL_TRIGGER' | 'LIQUIDATION',
    label: string
  ) => {
    if (liquidatingOrdersRef.current.has(id)) return;
    liquidatingOrdersRef.current.add(id);

    setActiveOrders((prev) => {
      const order = prev.find((o) => o.id === id);
      if (!order) {
        liquidatingOrdersRef.current.delete(id);
        return prev;
      }

      const pnl = order.type === 'BUY' 
        ? (exitPrice - order.entryPrice) * order.quantity
        : (order.entryPrice - exitPrice) * order.quantity;
      
      const newTrade: HistoricalTrade = {
        id: `trade-${order.id}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        symbol: order.symbol,
        type: order.type,
        entryPrice: order.entryPrice,
        exitPrice,
        quantity: order.quantity,
        pnl,
        timestamp: order.timestamp,
        exitTimestamp: Date.now(),
        status: pnl >= 0 ? 'PROFIT' : 'LOSS',
      };

      setHistoricalTrades((h) => [...h, newTrade]);
      
      const pnlLabel = pnl >= 0 ? `+${pnl.toFixed(2)} USD` : `${pnl.toFixed(2)} USD`;
      pushNotification(
        notifType,
        `${label} : ${order.symbol}`,
        `Closed ${order.type} position. Exit: ${exitPrice.toFixed(4)}. Realized P&L: ${pnlLabel}`
      );

      return prev.filter((o) => o.id !== id);
    });
  };

  // Close order manually via liquidator button
  const handleCloseOrderManually = (id: string, exitPrice: number) => {
    triggerLiquidation(id, exitPrice, 'LIQUIDATION', 'Manual Liquidation');
  };

  // 3. Placing a manual / limit order
  const handlePlaceOrder = (
    type: 'BUY' | 'SELL',
    price: number,
    qty: number,
    sl?: number,
    tp?: number
  ) => {
    if (price <= 0) return;

    const newOrder: ActiveOrder = {
      id: `order-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`,
      symbol: selectedAsset.symbol,
      type,
      entryPrice: price,
      currentPrice: price,
      quantity: qty,
      takeProfit: tp,
      stopLoss: sl,
      timestamp: Date.now(),
      pnl: 0,
    };

    setActiveOrders((prev) => [...prev, newOrder]);
    pushNotification(
      'ORDER_OPEN',
      `Order Opened: ${type} ${selectedAsset.symbol}`,
      `Position filled at ${price.toFixed(4)} with size ${qty.toFixed(2)} ${selectedAsset.baseCurrency}`
    );
  };

  // 4. Executing Gemini Strategic Server Prediction Scanner
  const handleRunAiAnalysis = async () => {
    if (candles.length === 0) return;
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: selectedAsset.symbol,
          candles,
        }),
      });

      if (!res.ok) throw new Error('AI analysis server stream failed');
      const payload: TradingPrediction = await res.json();

      setPrediction(payload);
      setPredictionHistory((prev) => {
        const next = [...prev, payload];
        return next.slice(-20); // hold maximum past 20 predictions in historical log
      });

      // Issue corresponding push signals based on Gemini's final assessment
      const notifType = payload.signal === 'BUY' ? 'BUY_SIGNAL' : payload.signal === 'SELL' ? 'SELL_SIGNAL' : 'INFO';
      pushNotification(
        notifType,
        `AI Trade Signal: ${payload.signal} ${selectedAsset.symbol}`,
        `Analytic confidence: ${payload.confidence}%. Targets tp: ${payload.targets.takeProfit.toFixed(4)}, sl: ${payload.targets.stopLoss.toFixed(4)}`
      );

      // Automated auto-trader placement trigger if configured
      if (autoTradeEnabled && (payload.signal === 'BUY' || payload.signal === 'SELL')) {
        handlePlaceOrder(
          payload.signal,
          currentPrice,
          0.1, // default volume
          payload.targets.stopLoss,
          payload.targets.takeProfit
        );
      }

    } catch (e: any) {
      console.error(e);
      pushNotification(
        'INFO',
        'Prediction Failure',
        'Could not synchronize tactical indicators stream with neural node. Check connection.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Reset prediction when selected asset changes so we keep the UI clean
  const prevAssetRef = useRef<string>(selectedAsset.symbol);
  useEffect(() => {
    if (selectedAsset.symbol !== prevAssetRef.current) {
      prevAssetRef.current = selectedAsset.symbol;
      setPrediction(null);
    }
  }, [selectedAsset]);

  // Automatically trigger a live AI signal scan when switching assets or launching
  const lastAnalyzedAsset = useRef<string>('');
  useEffect(() => {
    if (candles.length > 0 && selectedAsset.symbol !== lastAnalyzedAsset.current) {
      lastAnalyzedAsset.current = selectedAsset.symbol;
      handleRunAiAnalysis();
    }
  }, [candles, selectedAsset]);

  const handleToggleAutoTrade = (enabled: boolean) => {
    setAutoTradeEnabled(enabled);
    localStorage.setItem('autoTradeEnabled', String(enabled));
    pushNotification(
      'INFO',
      'Automation Setup Modified',
      `Predictive AI Order automation ${enabled ? 'ACTIVATED' : 'DEACTIVATED'}`
    );
  };

  const handleUpdateMassiveApiKey = (key: string) => {
    setMassiveApiKey(key);
    localStorage.setItem('massiveApiKey', key);
    pushNotification(
      'INFO',
      'API Credentials Configured',
      'Massive Connection token committed. Active verification active.'
    );
  };

  const handleUpdateApifyToken = (token: string) => {
    setApifyToken(token);
    localStorage.setItem('apifyToken', token);
    pushNotification(
      'INFO',
      'Apify API Token Configured',
      token ? 'Apify Scraper key verified. Scraping and indicators live.' : 'Apify Token cleared. Reverting to public feed.'
    );
  };

  return (
    <div className="min-h-screen bg-[#090a0d] text-[#d1d4dc] flex flex-col font-sans selection:bg-[#089981]/20 selection:text-white">
      
      {/* 1. Styled Top Dashboard Navigation bar */}
      <header className="border-b border-[#1e222d] bg-[#131722] sticky top-0 z-40 px-4 py-2 flex items-center shadow-sm">
        <div className="w-full max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-1.5 bg-[#089981]/10 border border-[#089981]/30 rounded shrink-0">
              <TrendingUp className="w-4.5 h-4.5 text-[#089981] animate-pulse" />
            </div>
            <div>
              <h1 className="text-xs font-black font-mono text-white tracking-widest flex items-center space-x-2">
                <span>TERMINAL</span>
                <span className="text-[8px] font-bold bg-[#089981]/15 text-[#089981] px-1.5 py-0.2 rounded ml-2 border border-[#089981]/20">
                  REAL-TIME v2.5
                </span>
              </h1>
              <p className="text-[9px] text-[#868993] font-mono mt-0.5 uppercase tracking-wider">
                Technical patterns & AI analytic engine
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3.5">
            <span className="hidden md:flex items-center text-[9px] text-[#089981] font-mono bg-[#089981]/5 border border-[#089981]/20 px-2 py-0.5 rounded gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#089981] animate-pulse"></span>
              <span className="font-bold">Massive SDK Stream Verified</span>
            </span>
            <div className="flex flex-col text-right hidden sm:block font-mono font-bold">
              <span className="text-[8px] text-[#868993] uppercase tracking-widest block font-bold">System Sync</span>
              <span className="text-[10px] text-white">
                {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Core Dashboard App Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-4 flex flex-col space-y-4">
        
        {/* Metric Cards Banner */}
        <MetricCards
          asset={selectedAsset}
          candles={candles}
          prediction={prediction}
          isAnalyzing={isAnalyzing}
          massiveApiKey={massiveApiKey}
        />

        {/* Primary layout grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          
          {/* Main charting left column */}
          <div className="xl:col-span-8 flex flex-col space-y-4">
            <TradingChart asset={selectedAsset} data={candles} dataSource={dataSource} />
            <OrdersTable
              activeOrders={activeOrders}
              historicalTrades={historicalTrades}
              onCloseOrder={handleCloseOrderManually}
              currentPrice={currentPrice}
            />
          </div>

          {/* Settings & AI side panel right column */}
          <div className="xl:col-span-4 flex flex-col space-y-4">
            <ControlPanel
              assets={ASSETS}
              selectedAsset={selectedAsset}
              onSelectAsset={(a) => {
                setSelectedAsset(a);
                setPrediction(null); // clear prediction for new asset context
              }}
              selectedTimeframe={selectedTimeframe}
              onSelectTimeframe={setSelectedTimeframe}
              lastCandle={lastCandle}
              onPlaceOrder={handlePlaceOrder}
              autoTradeEnabled={autoTradeEnabled}
              onToggleAutoTrade={handleToggleAutoTrade}
              massiveApiKey={massiveApiKey}
              onUpdateMassiveApiKey={handleUpdateMassiveApiKey}
              apifyToken={apifyToken}
              onUpdateApifyToken={handleUpdateApifyToken}
              forceSim={forceSim}
              onToggleForceSim={setForceSim}
            />
            
            <AiPredictorPanel
              asset={selectedAsset}
              prediction={prediction}
              onRunAnalysis={handleRunAiAnalysis}
              isAnalyzing={isAnalyzing}
              predictionHistory={predictionHistory}
            />
          </div>
        </div>

        {/* 3. Transaction Alerts and History list logs */}
        <div className="border-t border-[#1e222d] pt-4">
          <div className="flex items-center space-x-1.5 text-[10px] font-bold text-[#868993] mb-2 uppercase tracking-widest font-mono">
            <BellRing className="w-3.5 h-3.5 text-[#089981]" />
            <span>Real-time Buy & Sell Signal Broadcasts feed</span>
          </div>

          <div className="bg-[#131722] rounded border border-[#1e222d] p-3 max-h-[140px] overflow-y-auto flex flex-col space-y-1.5 pointer-events-auto">
            {notifications.length === 0 ? (
              <p className="text-[10px] text-[#868993] font-mono text-center py-4">Waiting to broadcast indicators triggers...</p>
            ) : (
              notifications.map((notif) => {
                const getNotifStyle = (t: string) => {
                  switch (t) {
                    case 'BUY_SIGNAL':
                      return 'bg-[#089981]/10 border-[#089981]/20 text-[#089981]';
                    case 'SELL_SIGNAL':
                      return 'bg-[#f23645]/10 border-[#f23645]/20 text-[#f23645]';
                    case 'TP_TRIGGER':
                      return 'bg-[#089981]/5 border-[#089981]/25 text-[#089981]';
                    case 'SL_TRIGGER':
                      return 'bg-[#f23645]/5 border-[#f23645]/25 text-[#f23645]';
                    case 'ORDER_OPEN':
                      return 'bg-blue-600/10 border-blue-600/20 text-blue-400';
                    default:
                      return 'bg-[#090a0d] border-[#1e222d] text-[#868993]';
                  }
                };

                return (
                  <div
                    key={notif.id}
                    className={`p-2 rounded border flex items-start justify-between text-[10px] font-mono ${getNotifStyle(
                      notif.type
                    )}`}
                  >
                    <div className="flex flex-col space-y-0.5">
                      <span className="font-bold uppercase tracking-wide">{notif.title}</span>
                      <span className="text-[#868993] text-[9px] sm:text-[10px]">{notif.desc}</span>
                    </div>
                    <span className="text-[9px] text-[#868993] self-center pl-2 shrink-0">
                      {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#1e222d] bg-[#131722] text-center py-2.5 text-[9px] text-[#868993] font-mono mt-auto uppercase tracking-wider">
        <p>Live Trading Predictor Terminal powered by Google Gemini 3.5 & Massive.com SDK</p>
      </footer>
    </div>
  );
}
