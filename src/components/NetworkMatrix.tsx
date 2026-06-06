/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  ArrowLeft, Download, Award, Search, HelpCircle, 
  ChevronRight, Sparkles, Building2, TrendingUp, ShoppingBag, UserCheck, Calendar, Briefcase
} from 'lucide-react';
import { Distributor, InventoryItem } from '../types';

interface NetworkMatrixProps {
  distributors: Distributor[];
  onBack: () => void;
}

export default function NetworkMatrix({ distributors, onBack }: NetworkMatrixProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('ALL');
  const [visitsSearchQuery, setVisitsSearchQuery] = useState('');

  const areas = useMemo(() => {
    return Array.from(new Set(distributors.map(d => d.area).filter(Boolean))).sort();
  }, [distributors]);

  // Gather all visits across all distributors
  const allVisits = useMemo(() => {
    const list: any[] = [];
    distributors.forEach(dist => {
      if (dist.visits && Array.isArray(dist.visits)) {
        dist.visits.forEach(v => {
          list.push({
            distributorName: dist.name,
            distributorCode: dist.code,
            ...v
          });
        });
      }
    });
    return list.sort((a, b) => b.timestamp - a.timestamp);
  }, [distributors]);

  const handleExportConsolidatedVisits = () => {
    const headers = ['Dealer Code', 'Distributor Name', 'Visit Date', 'Visitor Representative', 'Purpose Of Visit', 'Stock Verified?', 'Visit Status', 'Discussion Points / Remarks', 'Next Steps / Action Items'];
    const rows = allVisits.map(v => [
      v.distributorCode,
      `"${v.distributorName.replace(/"/g, '""')}"`,
      v.date,
      `"${v.visitorName.replace(/"/g, '""')}"`,
      `"${v.purpose.replace(/"/g, '""')}"`,
      v.stockVerified ? 'YES' : 'NO',
      v.status,
      `"${v.notes.replace(/"/g, '""')}"`,
      `"${v.actionItems.replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Consolidated_Regional_Partner_Visits.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Aggregate global states
  const consolidatedStats = useMemo(() => {
    const categories = ['HELMET', 'TYRE', 'BATTERY', 'CONSUMABLES', 'ACCESSORIES'];
    
    // Store-wise sums
    const turnoverData: { name: string; code: string; area: string; sales: number; purchase: number; closing: number }[] = [];
    
    // Category sales total
    const globalCatSales: Record<string, number> = { HELMET: 0, TYRE: 0, BATTERY: 0, CONSUMABLES: 0, ACCESSORIES: 0 };
    
    // Part-wise sales sum
    const globalPartSales: Record<string, { desc: string; qty: number; category: string }> = {};

    distributors.forEach(dist => {
      let storeSales = 0;
      let storePurchase = 0;
      let storeClosing = 0;

      // Extract 30 day sales log
      const logs30D: Record<string, number> = {};
      const now = Date.now();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      
      dist.logs.forEach(log => {
        if (log.type === 'SALE') {
          const logTime = log.timestamp;
          if (now - logTime <= thirtyDaysMs) {
            logs30D[log.part] = (logs30D[log.part] || 0) + log.qty;
          }
        }
      });

      dist.inventory.forEach(item => {
        const qty = item.opening + item.purchase - item.sales;
        storeSales += item.sales;
        storePurchase += item.purchase;
        storeClosing += qty;

        const c = item.category === 'CONSUMABLE' ? 'CONSUMABLES' : item.category;
        
        // 30 days metrics
        const item30DSales = logs30D[item.partNo] || 0;
        globalCatSales[c] = (globalCatSales[c] || 0) + item30DSales;

        if (item30DSales > 0) {
          if (!globalPartSales[item.partNo]) {
            globalPartSales[item.partNo] = { desc: item.desc, qty: 0, category: c };
          }
          globalPartSales[item.partNo].qty += item30DSales;
        }
      });

      turnoverData.push({
        name: dist.name,
        code: dist.code,
        area: dist.area,
        sales: storeSales,
        purchase: storePurchase,
        closing: storeClosing
      });
    });

    const topSellingGlobal = Object.entries(globalPartSales)
      .map(([partNo, val]) => ({ partNo, ...val }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return { turnoverData, globalCatSales, topSellingGlobal };
  }, [distributors]);

  // Handle Export consolidated report CSV
  const handleExportConsolidatedMatrix = () => {
    const headers = [
      'Dealer Code', 'Distributor Name', 'Area',
      'Helmet_Open', 'Helmet_Purchase', 'Helmet_Sales', 'Helmet_Closing', 'Helmet_Suggested',
      'Tyre_Open', 'Tyre_Purchase', 'Tyre_Sales', 'Tyre_Closing', 'Tyre_Suggested',
      'Battery_Open', 'Battery_Purchase', 'Battery_Sales', 'Battery_Closing', 'Battery_Suggested',
      'Consumables_Open', 'Consumables_Purchase', 'Consumables_Sales', 'Consumables_Closing', 'Consumables_Suggested',
      'Accessories_Open', 'Accessories_Purchase', 'Accessories_Sales', 'Accessories_Closing', 'Accessories_Suggested'
    ];

    const departmentCategories = ['HELMET', 'TYRE', 'BATTERY', 'CONSUMABLES', 'ACCESSORIES'];

    const rows = distributors.map(dist => {
      const statsMap: Record<string, { o: number; p: number; s: number; c: number; sug: number }> = {};
      departmentCategories.forEach(key => {
        statsMap[key] = { o: 0, p: 0, s: 0, c: 0, sug: 0 };
      });

      // 30-day logs mapping
      const map30D: Record<string, number> = {};
      const now = Date.now();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      dist.logs.forEach(log => {
        if (log.type === 'SALE' && (now - log.timestamp <= thirtyDaysMs)) {
          map30D[log.part] = (map30D[log.part] || 0) + log.qty;
        }
      });

      dist.inventory.forEach(item => {
        let cat = item.category === 'CONSUMABLE' ? 'CONSUMABLES' : item.category;
        if (!statsMap[cat]) cat = 'ACCESSORIES';

        const closingStock = item.opening + item.purchase - item.sales;
        const recentSales = map30D[item.partNo] || 0;
        const targetMin = Math.max(item.min, recentSales);
        const orderQty = closingStock < targetMin ? (targetMin - closingStock) : 0;

        statsMap[cat].o += item.opening;
        statsMap[cat].p += item.purchase;
        statsMap[cat].s += item.sales;
        statsMap[cat].c += closingStock;
        statsMap[cat].sug += orderQty;
      });

      const metricsRow = [
        dist.code,
        `"${dist.name.replace(/"/g, '""')}"`,
        dist.area,
        ...departmentCategories.flatMap(c => [
          String(statsMap[c].o),
          String(statsMap[c].p),
          String(statsMap[c].s),
          String(statsMap[c].c),
          String(statsMap[c].sug)
        ])
      ];

      return metricsRow;
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "AAS_SouthZone_Network_Consolidated_Matrix.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter matrix rendering
  const filteredDistributors = distributors.filter(dist => {
    const matchesSearch = 
      dist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dist.code.includes(searchQuery);
    const matchesArea = selectedArea === 'ALL' || dist.area === selectedArea;
    return matchesSearch && matchesArea;
  });

  return (
    <div className="space-y-6">
      
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5 border-slate-200">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="inline-flex h-10 w-10 border bg-white rounded-xl text-slate-700 hover:bg-slate-50 items-center justify-center transition active:scale-95 shadow-sm"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase font-sansHeading">
              Network Analytics & Matrix
            </h1>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
              Consolidated Regional Sales & Stock Balances
            </p>
          </div>
        </div>

        <button 
          onClick={handleExportConsolidatedMatrix}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 text-xs font-black uppercase tracking-wider transition shadow cursor-pointer active:scale-95"
        >
          <Download size={14} /> Export Consolidated Report (CSV)
        </button>
      </div>

      {/* REGIONAL PERFORMANCE SUMMARY CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* REGIONAL CATEGORIES SALES (30 DAYS) GRAPH */}
        <div className="bg-white border p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest text-center mb-6">Department unit sales (30 days)</h4>
            
            <div className="relative h-44 w-44 mx-auto flex items-center justify-center">
              <svg className="absolute inset-0 rotate-[-90deg]" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="11" fill="none" />
                {(Object.entries(consolidatedStats.globalCatSales) as [string, number][]).map(([key, value], i) => {
                  const total = (Object.values(consolidatedStats.globalCatSales) as number[]).reduce((a, b) => a + b, 0) || 1;
                  const ratio = value / total;
                  const dashArr = 2 * Math.PI * 40;
                  const colors = ["#4b7fd1", "#3b65a5", "#2c4b7c", "#f39c12", "#95a5a6"];
                  const sumOffset = (Object.entries(consolidatedStats.globalCatSales) as [string, number][]).slice(0, i).reduce((sum, [, val]) => sum + (val / total) * dashArr, 0);

                  return (
                    <circle 
                      key={key}
                      cx="50"
                      cy="50"
                      r="40"
                      stroke={colors[i % colors.length]}
                      strokeWidth="11"
                      strokeDasharray={dashArr}
                      strokeDashoffset={dashArr - (ratio * dashArr) + sumOffset}
                      fill="none"
                    />
                  );
                })}
              </svg>
              <div className="text-center select-none z-10">
                <p className="text-2xl font-black text-slate-900 leading-none">
                  {(Object.values(consolidatedStats.globalCatSales) as number[]).reduce((a, b) => a + b, 0)}
                </p>
                <p className="text-[9px] uppercase font-black text-slate-400 mt-1">Total units</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-6">
            {Object.entries(consolidatedStats.globalCatSales).map(([key, value], i) => {
              const colors = ["bg-indigo-500", "bg-sky-500", "bg-slate-800", "bg-amber-500", "bg-stone-400"];
              return (
                <div key={key} className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold uppercase">
                  <span className={`h-2.5 w-2.5 rounded-full ${colors[i % colors.length]}`}></span>
                  <span className="truncate">{key}: <span className="font-extrabold text-slate-950">{value}</span></span>
                </div>
              );
            })}
          </div>
        </div>

        {/* REGIONAL TOP PRODUCTS PERFORMANCE SALES CODES */}
        <div className="bg-white border p-6 rounded-3xl shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6">Top 5 Best Selling SKU Parts across regional network</h4>
            
            {consolidatedStats.topSellingGlobal.length === 0 ? (
              <div className="text-center py-12 text-slate-400">No regional transaction sale history recorded in past 30 days.</div>
            ) : (
              <div className="space-y-4">
                {consolidatedStats.topSellingGlobal.map((item, idx) => {
                  const maxGlobal = Math.max(...consolidatedStats.topSellingGlobal.map(p => p.qty)) || 1;
                  const ratioPercent = (item.qty / maxGlobal) * 100;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span className="font-extrabold text-slate-800"><span className="text-slate-400 font-bold uppercase">[{item.category}]</span> {item.partNo} — <span className="text-slate-400 font-normal">{item.desc.substring(0, 35)}...</span></span>
                        <span className="font-black text-red-500">{item.qty} Sold</span>
                      </div>
                      <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-slate-900 rounded-full transition-all duration-500" 
                          style={{ width: `${ratioPercent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          <div className="text-[11px] text-zinc-400 font-semibold leading-relaxed leading-4 mt-4">
            💡 Dynamic suggestion safety thresholds scale regional order sizes in direct lockstep with real units sold. Help optimize working capital across TVS dealerships.
          </div>
        </div>

      </div>

      {/* DUST-INDEX DISTRIBUTORS TURNOVER RANKING LEADERBOARD */}
      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mt-6 flex items-center gap-1.5 leading-none">
        <Award className="text-amber-500" size={17} /> Trophies Turnover Leaderboard
      </h3>
      <div className="bg-white border rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-400 sticky top-0 z-10 border-b border-rose-100">
                <th className="py-2.5 px-5">Performance Rank</th>
                <th className="py-2.5 px-5">Distributor Name</th>
                <th className="py-2.5 px-5">Area Network</th>
                <th className="py-2.5 px-5 text-center bg-rose-50/40 text-rose-800">Total Sales (Units)</th>
                <th className="py-2.5 px-5 text-center bg-emerald-50/40 text-emerald-800">Total Purchases (Units)</th>
                <th className="py-2.5 px-5 text-center">Closing Balance (Units)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {consolidatedStats.turnoverData
                .sort((a,b) => b.sales - a.sales)
                .map((dist, idx) => {
                  let badge = "";
                  if (idx === 0) badge = "🥇 CHAMPION";
                  else if (idx === 1) badge = "🥈 PLATINUM";
                  else if (idx === 2) badge = "🥉 GOLDEN";
                  
                  return (
                    <tr key={idx} className="hover:bg-slate-50/40">
                      <td className="py-2.5 px-5 font-mono">
                        {badge ? (
                          <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase text-amber-800 bg-amber-50 border border-amber-200">
                            {badge}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold ml-2"># {idx + 1}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-5 font-extrabold text-slate-900">{dist.name}</td>
                      <td className="py-2.5 px-5 text-slate-500 text-xs font-semibold">{dist.area}</td>
                      <td className="py-2.5 px-5 text-center font-black bg-rose-50/20 text-rose-600">{dist.sales}</td>
                      <td className="py-2.5 px-5 text-center font-black bg-emerald-50/20 text-emerald-600">+{dist.purchase}</td>
                      <td className="py-2.5 px-5 text-center font-black text-slate-950">{dist.closing}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* FILTER SEARCH CRITERIA ROW */}
      <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mt-6 flex items-center gap-1">
        <Sparkles size={16} className="text-blue-500" /> Complete Consolidated Matrix grid
      </h3>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 text-slate-400" size={17} />
          <input 
            type="text"
            placeholder="Search within matrix by code, store name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-slate-400"
          />
        </div>
        <div className="w-full sm:w-48">
          <select 
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white outline-none focus:border-slate-400 font-semibold"
          >
            <option value="ALL">🌍 All Areas</option>
            {areas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 4. MASTER GRID CONSTITUTING THE COMPLETE ROWS */}
      <div className="bg-white border rounded-3xl overflow-hidden shadow-sm">
        
        {/* HELPFUL LEGEND INSTRUCTION CARDS */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 text-slate-500 flex flex-wrap gap-x-5 gap-y-1 text-[11px] font-semibold uppercase font-mono tracking-wider">
          <span className="text-slate-800 font-extrabold flex items-center gap-1"><HelpCircle size={12} /> Matrix Legend:</span>
          <span>O: Opening Stock</span>
          <span>P: Total Purchases (+)</span>
          <span>S: Total Sales (-)</span>
          <span>C: Live Closing Balance</span>
          <span className="text-red-600 font-extrabold">Sug: Safety Stock Suggested Reorder</span>
        </div>

        <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
          <table className="w-full border-collapse text-[12px] min-w-[1240px] text-slate-700">
            <thead>
              {/* HEADER LEVEL 1: DEPARTMENTS */}
              <tr className="bg-slate-900 text-white font-black border-y border-slate-800 sticky top-0 z-30">
                <th className="py-2.5 px-4 text-left font-mono uppercase text-[10px] tracking-wider sticky left-0 z-40 bg-slate-900 border-r border-slate-800" colSpan={1}>Code ID</th>
                <th className="py-2.5 px-4 text-left font-sans uppercase text-[10px] tracking-wider sticky left-[80px] z-40 bg-slate-900 border-r border-slate-800" colSpan={1}>Distributor Name</th>
                <th className="py-2.5 px-4 text-left font-sans uppercase text-[10px] tracking-wider border-r border-slate-800" colSpan={1}>Area</th>
                <th className="py-2.5 px-4 text-center bg-indigo-950/80 border-r border-slate-800" colSpan={5}>HELMET DEPARTMENT</th>
                <th className="py-2.5 px-4 text-center bg-blue-950/80 border-r border-slate-800" colSpan={5}>TYRE & TUBES DEPARTMENT</th>
                <th className="py-2.5 px-4 text-center bg-sky-950/80 border-r border-slate-800" colSpan={5}>BATTERY DEPARTMENT</th>
                <th className="py-2.5 px-4 text-center bg-teal-950/80 border-r border-slate-800" colSpan={5}>CONSUMABLES DEPARTMENT</th>
                <th className="py-2.5 px-4 text-center bg-slate-950/80" colSpan={5}>ACCESSORIES DEPARTMENT</th>
              </tr>
              
              {/* HEADER LEVEL 2: METRIC KEYS */}
              <tr className="bg-slate-50 text-slate-500 font-black text-[10px] tracking-widest uppercase border-b border-slate-200 sticky top-[34px] z-20">
                <th className="py-2 px-4 text-left sticky left-0 bg-slate-50 border-r" colSpan={1}>SAP</th>
                <th className="py-2 px-4 text-left sticky left-[80px] bg-slate-50 border-r" colSpan={1}>STORE</th>
                <th className="py-2 px-4 text-left border-r" colSpan={1}>ZONE</th>
                
                {/* HELMETS KEYS */}
                <th className="py-2 px-2 text-center border-r">O</th><th className="py-2 px-2 text-center border-r">P</th><th className="py-2 px-2 text-center border-r">S</th><th className="py-2 px-2 text-center border-r bg-slate-100 font-extrabold text-slate-950">C</th><th className="py-2 px-2 text-center bg-red-50 text-red-650 border-r">Sug</th>
                
                {/* TYRES KEYS */}
                <th className="py-2 px-2 text-center border-r">O</th><th className="py-2 px-2 text-center border-r">P</th><th className="py-2 px-2 text-center border-r">S</th><th className="py-2 px-2 text-center border-r bg-slate-100 font-extrabold text-slate-950">C</th><th className="py-2 px-2 text-center bg-red-50 text-red-650 border-r">Sug</th>
                
                {/* BATTERIES KEYS */}
                <th className="py-2 px-2 text-center border-r">O</th><th className="py-2 px-2 text-center border-r">P</th><th className="py-2 px-2 text-center border-r">S</th><th className="py-2 px-2 text-center border-r bg-slate-100 font-extrabold text-slate-950">C</th><th className="py-2 px-2 text-center bg-red-50 text-red-650 border-r">Sug</th>
                
                {/* CONSUMABLES KEYS */}
                <th className="py-2 px-2 text-center border-r">O</th><th className="py-2 px-2 text-center border-r">P</th><th className="py-2 px-2 text-center border-r">S</th><th className="py-2 px-2 text-center border-r bg-slate-100 font-extrabold text-slate-950">C</th><th className="py-2 px-2 text-center bg-red-50 text-red-650 border-r">Sug</th>
                
                {/* ACCESSORIES KEYS */}
                <th className="py-2 px-2 text-center border-r">O</th><th className="py-2 px-2 text-center border-r">P</th><th className="py-2 px-2 text-center border-r">S</th><th className="py-2 px-2 text-center border-r bg-slate-100 font-extrabold text-slate-950">C</th><th className="py-2 px-2 text-center bg-red-50 text-red-650">Sug</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-100 text-center font-bold">
              {filteredDistributors.map((dist, idx) => {
                // Compile metrics
                const depts = ['HELMET', 'TYRE', 'BATTERY', 'CONSUMABLES', 'ACCESSORIES'];
                const storeVals: Record<string, { o: number; p: number; s: number; c: number; sug: number }> = {};
                
                depts.forEach(d => {
                  storeVals[d] = { o: 0, p: 0, s: 0, c: 0, sug: 0 };
                });

                // Calculate local 30 day sales log
                const map30D: Record<string, number> = {};
                const now = Date.now();
                const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
                dist.logs.forEach(log => {
                  if (log.type === 'SALE' && (now - log.timestamp <= thirtyDaysMs)) {
                    map30D[log.part] = (map30D[log.part] || 0) + log.qty;
                  }
                });

                dist.inventory.forEach(item => {
                  let cat = item.category === 'CONSUMABLE' ? 'CONSUMABLES' : item.category;
                  if (!storeVals[cat]) cat = 'ACCESSORIES';

                  const closing = item.opening + item.purchase - item.sales;
                  const itemSales30D = map30D[item.partNo] || 0;
                  const effectiveTargetMin = Math.max(item.min, itemSales30D);
                  const orderAmt = closing < effectiveTargetMin ? (effectiveTargetMin - closing) : 0;

                  storeVals[cat].o += item.opening;
                  storeVals[cat].p += item.purchase;
                  storeVals[cat].s += item.sales;
                  storeVals[cat].c += closing;
                  storeVals[cat].sug += orderAmt;
                });

                return (
                  <tr key={idx} className="hover:bg-slate-50 font-semibold text-slate-800">
                    
                    {/* SAP DEALER STICKY HEADERS */}
                    <td className="py-2.5 px-4 text-left font-mono text-[11px] font-black tracking-wider text-slate-400 sticky left-0 z-10 bg-white border-r border-slate-200 shadow-[2px_0_4px_rgba(0,0,0,0.03)] uppercase">
                      {dist.code}
                    </td>
                    <td className="py-2.5 px-4 text-left font-extrabold text-slate-900 sticky left-[80px] z-10 bg-white border-r border-slate-200 outline-none truncate max-w-[140px]" title={dist.name}>
                      {dist.name}
                    </td>
                    <td className="py-2.5 px-4 text-left text-slate-500 font-semibold text-xs border-r">
                      {dist.area}
                    </td>

                    {/* DEPARTMENTS CYCLES */}
                    {depts.map(cat => {
                      const v = storeVals[cat];
                      return (
                        <React.Fragment key={cat}>
                          <td className="py-2 px-1 text-slate-400 font-medium">{v.o}</td>
                          <td className="py-2 px-1 text-emerald-600">+{v.p}</td>
                          <td className="py-2 px-1 text-rose-500">-{v.s}</td>
                          <td className="py-2 px-1 bg-slate-50 font-black text-slate-950 border-x">{v.c}</td>
                          <td className={`py-2 px-1 border-r text-center font-extrabold ${v.sug > 0 ? 'text-red-500 bg-red-50/40' : 'text-slate-400 font-semibold'}`}>
                            {v.sug > 0 ? v.sug : '—'}
                          </td>
                        </React.Fragment>
                      );
                    })}

                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>

      </div>

      {/* 4. CONSOLIDATED REGIONAL FIELD FORCE VISITS LOG */}
      <div className="bg-white border p-6 rounded-3xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3 border-slate-100">
          <div className="flex items-center gap-2">
            <UserCheck size={18} className="text-blue-600" />
            <div>
              <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Consolidated Regional Partner Visits Log</h3>
              <p className="text-xs text-slate-500 font-semibold">Real-Time logs of audits and liaison visits paid to all 41 South Zone stores.</p>
            </div>
          </div>
          {allVisits.length > 0 && (
            <button 
              onClick={handleExportConsolidatedVisits}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-black uppercase tracking-wider transition cursor-pointer active:scale-95 shadow-sm"
            >
              <Download size={12} /> Export Visits (CSV)
            </button>
          )}
        </div>

        {/* Search filter for global visits */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2 text-slate-400" size={15} />
            <input 
              type="text"
              placeholder="Filter visits by Store name, SAP code, Visitor name, observation keywords..."
              value={visitsSearchQuery}
              onChange={(e) => setVisitsSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs border rounded-lg outline-none focus:border-slate-400 bg-white"
            />
          </div>
          <div className="bg-slate-50 rounded-lg py-1.5 px-3 border text-center font-bold text-[10px] uppercase text-slate-500 whitespace-nowrap">
            Total Logs: <span className="text-slate-900 font-black">{allVisits.length}</span>
          </div>
        </div>

        {/* Global visits table */}
        <div className="border rounded-2xl overflow-hidden bg-white shadow-sm overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs min-w-[850px]">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b">
                <th className="py-2.5 px-4">Store Name / Dealer</th>
                <th className="py-2.5 px-4">Visit Date</th>
                <th className="py-2.5 px-4">Representative</th>
                <th className="py-2.5 px-4">Purpose</th>
                <th className="py-2.5 px-4">Invoice Audit?</th>
                <th className="py-2.5 px-4">Observations / Feedback Notes</th>
                <th className="py-2.5 px-4">Next Steps / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 font-medium text-slate-700">
              {allVisits.filter(v => {
                const q = visitsSearchQuery.toLowerCase();
                return (
                  v.distributorName.toLowerCase().includes(q) ||
                  v.distributorCode.toLowerCase().includes(q) ||
                  v.visitorName.toLowerCase().includes(q) ||
                  v.purpose.toLowerCase().includes(q) ||
                  v.notes.toLowerCase().includes(q) ||
                  v.actionItems.toLowerCase().includes(q)
                );
              }).length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-bold">
                    <Calendar className="mx-auto mb-1.5 text-slate-300" size={24} />
                    {allVisits.length === 0 ? 'No regional visits have been logged yet.' : 'No visits match your filter query.'}
                  </td>
                </tr>
              ) : (
                allVisits.filter(v => {
                  const q = visitsSearchQuery.toLowerCase();
                  return (
                    v.distributorName.toLowerCase().includes(q) ||
                    v.distributorCode.toLowerCase().includes(q) ||
                    v.visitorName.toLowerCase().includes(q) ||
                    v.purpose.toLowerCase().includes(q) ||
                    v.notes.toLowerCase().includes(q) ||
                    v.actionItems.toLowerCase().includes(q)
                  );
                }).map((v, i) => (
                  <tr key={v.id || i} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-black text-slate-900">
                      <div>{v.distributorName}</div>
                      <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{v.distributorCode}</div>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-800 whitespace-nowrap">{v.date}</td>
                    <td className="py-2.5 px-4 font-bold text-slate-900">{v.visitorName}</td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-0.5 text-[10px] text-zinc-650 bg-slate-50 border rounded px-1.5 py-0.5 select-none font-bold">
                        <Briefcase size={10} className="text-slate-400" />
                        {v.purpose}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      {v.stockVerified ? (
                        <span className="px-1.5 py-0.5 rounded-full text-[8px] font-black text-emerald-700 bg-emerald-50 border border-emerald-100">
                          VERIFIED
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-full text-[8px] font-bold text-slate-500 bg-slate-100 border">
                          UNAUDITED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 font-semibold max-w-[220px] truncate" title={v.notes}>
                      {v.notes}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 text-[11px] italic max-w-[180px] truncate font-medium" title={v.actionItems || "—"}>
                      {v.actionItems || <span className="text-slate-405 font-normal">—</span>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
