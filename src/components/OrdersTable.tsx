/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveOrder, HistoricalTrade } from '../types';
import { Trash2, TrendingUp, TrendingDown, Clock, ShieldCheck } from 'lucide-react';

interface OrdersTableProps {
  activeOrders: ActiveOrder[];
  historicalTrades: HistoricalTrade[];
  onCloseOrder: (id: string, exitPrice: number) => void;
  currentPrice: number;
}

export default function OrdersTable({
  activeOrders,
  historicalTrades,
  onCloseOrder,
  currentPrice,
}: OrdersTableProps) {
  return (
    <div className="bg-[#131722] border border-[#1e222d] rounded p-4 flex flex-col space-y-4 shadow-sm" id="orders-table-wrapper">
      {/* 1. Open Positions Header and Count */}
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] flex items-center space-x-1.5 font-mono">
          <TrendingUp className="w-3.5 h-3.5 text-[#089981]" />
          <span>Active Positions Desk</span>
        </h3>
        <span className="text-[9px] bg-[#089981]/10 border border-[#089981]/20 text-[#089981] font-mono font-bold px-2 py-0.5 rounded uppercase">
          {activeOrders.length} Open Position{activeOrders.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* 2. Positions Table */}
      <div className="overflow-x-auto" id="active-orders-table-container">
        {activeOrders.length === 0 ? (
          <div className="text-center py-6 bg-[#090a0d]/40 rounded border border-[#1e222d]/60 text-[#868993] text-[11px] flex flex-col items-center justify-center space-y-1.5">
            <Clock className="w-5 h-5 text-[#868993]/50 animate-pulse" />
            <p className="font-semibold">No active positions open.</p>
            <p className="text-[9px] text-[#868993]/70">Place an order using the panel above or trigger an AI prediction scan.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[500px]">
            <thead>
              <tr className="border-b border-[#1e222d] text-[9px] text-[#868993] font-mono uppercase tracking-wider">
                <th className="pb-2 font-bold">Asset Pair</th>
                <th className="pb-2 font-bold">Direction</th>
                <th className="pb-2 font-bold text-right">Entry Price</th>
                <th className="pb-2 font-bold text-right">Market Price</th>
                <th className="pb-2 font-bold text-right">Size</th>
                <th className="pb-2 font-bold text-right">Floating P&L</th>
                <th className="pb-2 font-bold text-center">Trigger Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e222d]/60 font-mono text-[11px]">
              {activeOrders.map((order) => {
                const isBuy = order.type === 'BUY';
                
                // Real-time floating Profit & Loss calculation
                const pnl = isBuy 
                  ? (currentPrice - order.entryPrice) * order.quantity
                  : (order.entryPrice - currentPrice) * order.quantity;
                const isProfit = pnl >= 0;

                return (
                  <tr key={order.id} className="hover:bg-[#090a0d]/40 transition-colors group" id={`order-row-${order.id}`}>
                    <td className="py-2 font-bold text-white uppercase tracking-wide">
                      {order.symbol}
                    </td>
                    <td className="py-2">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                        isBuy ? 'bg-[#089981]/10 text-[#089981] border border-[#089981]/20' : 'bg-[#f23645]/10 text-[#f23645] border border-[#f23645]/20'
                      }`}>
                        {isBuy ? 'LONG' : 'SHORT'}
                      </span>
                    </td>
                    <td className="py-2 text-right font-semibold text-gray-300">
                      {order.entryPrice.toFixed(4)}
                    </td>
                    <td className="py-2 text-right font-medium text-[#868993]">
                      {currentPrice.toFixed(4)}
                    </td>
                    <td className="py-2 text-right text-gray-300">
                      {order.quantity.toFixed(2)}
                    </td>
                    <td className={`py-2 text-right font-bold ${isProfit ? 'text-[#089981]' : 'text-[#f23645]'}`}>
                      {isProfit ? '+' : ''}{pnl.toFixed(2)} USD
                    </td>
                    <td className="py-2 text-center">
                      <button
                        id={`close-order-btn-${order.id}`}
                        onClick={() => onCloseOrder(order.id, currentPrice)}
                        className="py-1 px-2.5 bg-[#f23645] hover:brightness-110 text-white font-bold text-[9px] rounded cursor-pointer transition-colors flex items-center justify-center mx-auto"
                      >
                        <Trash2 className="w-2.5 h-2.5 mr-1" />
                        <span>LIQUIDATE</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* 3. Realized Trade History */}
      <div className="pt-3 border-t border-[#1e222d] flex flex-col space-y-3">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#868993] flex items-center space-x-1.5 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
          <span>Realized Book Ledger</span>
        </h3>

        <div className="overflow-x-auto" id="historical-trades-table-container">
          {historicalTrades.length === 0 ? (
            <p className="text-center py-3 text-[#868993]/70 text-[10px] font-mono">No trading logs recorded in this ledger.</p>
          ) : (
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-[#1e222d] text-[9px] text-[#868993] font-mono uppercase tracking-wider">
                  <th className="pb-1.5 font-bold">Closed Pair</th>
                  <th className="pb-1.5 font-bold">Side</th>
                  <th className="pb-1.5 font-bold text-right">Entry Price</th>
                  <th className="pb-1.5 font-bold text-right">Liquidate Price</th>
                  <th className="pb-1.5 font-bold text-right">Size</th>
                  <th className="pb-1.5 font-bold text-right">Realized PnL</th>
                  <th className="pb-1.5 font-bold text-right">Close Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e222d]/30 font-mono text-[10px]/normal">
                {historicalTrades.slice(-8).reverse().map((trade) => { // latest 8 trades
                  const isProfit = trade.pnl >= 0;
                  return (
                    <tr key={trade.id} className="hover:bg-[#090a0d]/20 transition-colors" id={`trade-row-${trade.id}`}>
                      <td className="py-2 font-bold text-[#d1d4dc] uppercase">
                        {trade.symbol}
                      </td>
                      <td className="py-2">
                        <span className={`px-1 py-0.2 rounded text-[8px] font-bold uppercase ${
                          trade.type === 'BUY' ? 'text-[#089981] bg-[#089981]/5' : 'text-[#f23645] bg-[#f23645]/5'
                        }`}>
                          {trade.type === 'BUY' ? 'LONG' : 'SHORT'}
                        </span>
                      </td>
                      <td className="py-2 text-right font-medium text-[#868993]">
                        {trade.entryPrice.toFixed(4)}
                      </td>
                      <td className="py-2 text-right font-medium text-[#868993]">
                        {trade.exitPrice.toFixed(4)}
                      </td>
                      <td className="py-2 text-right text-[#868993]">
                        {trade.quantity.toFixed(2)}
                      </td>
                      <td className={`py-2 text-right font-bold ${isProfit ? 'text-[#089981]' : 'text-[#f23645]'}`}>
                        {isProfit ? '+' : ''}{trade.pnl.toFixed(2)} USD
                      </td>
                      <td className="py-2 text-right text-[#868993]/80">
                        {new Date(trade.exitTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
