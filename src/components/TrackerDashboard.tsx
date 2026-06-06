/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { ArrowLeft, Search, Layers, Clock, Settings, TrendingUp, AlertTriangle, Download, Upload, Plus, Edit, Trash2, CheckCircle2, RefreshCw, X, UserCheck, Calendar, BarChart3 } from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { Distributor, InventoryItem, TransactionLog, PartnerVisit, SupportIssue } from '../types';
import VisitsTabPane from './VisitsTabPane';

interface TrackerDashboardProps {
  distributor: Distributor;
  onBack: () => void;
  onUpdateInventory: (inventory: InventoryItem[], logs: TransactionLog[], visits?: PartnerVisit[], supportIssues?: SupportIssue[]) => void;
}

type TabType = 'master' | 'daily' | 'analytics' | 'visits' | 'support' | 'metrics' | 'logs' | 'config';

export default function TrackerDashboard({
  distributor,
  onBack,
  onUpdateInventory
}: TrackerDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('master');
  const [searchQuery, setSearchQuery] = useState('');
  
  // New Partner Visit States
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [vDate, setVDate] = useState(new Date().toISOString().split('T')[0]);
  const [vVisitorName, setVVisitorName] = useState('');
  const [vPurpose, setVPurpose] = useState('Regular Audit');
  const [vNotes, setVNotes] = useState('');
  const [vActionItems, setVActionItems] = useState('');
  const [vStockVerified, setVStockVerified] = useState(false);

  // New Support Issue / Ticket States
  const [showSupportForm, setShowSupportForm] = useState(false);
  const [ticketCategory, setTicketCategory] = useState<'Billing & Ledger' | 'Logistics Delay' | 'Shortage of Parts' | 'Transit Damage' | 'Technical / SAP Portal' | 'Other'>('Shortage of Parts');
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketPriority, setTicketPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [supportStatusFilter, setSupportStatusFilter] = useState<'ALL' | 'OPEN' | 'IN PROGRESS' | 'RESOLVED'>('ALL');
  const [supportSearchQuery, setSupportSearchQuery] = useState('');
  const [resolvingTicketId, setResolvingTicketId] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  // Transaction recording state
  const [recordCatFilter, setRecordCatFilter] = useState('ALL');
  const [recordSearch, setRecordSearch] = useState('');
  const [selectedProductIndex, setSelectedProductIndex] = useState<number | null>(null);
  const [transType, setTransType] = useState<'SALE' | 'PURCHASE'>('SALE');
  const [transQty, setTransQty] = useState(1);
  const [successMessage, setSuccessMessage] = useState('');

  // Custom confirmation modal state
  const [customConfirm, setCustomConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Individual config state
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [selectedSKUPartNos, setSelectedSKUPartNos] = useState<string[]>([]);
  const [cfgCategory, setCfgCategory] = useState('HELMET');
  const [cfgPartNo, setCfgPartNo] = useState('');
  const [cfgDesc, setCfgDesc] = useState('');
  const [cfgMin, setCfgMin] = useState(5);
  const [cfgOpening, setCfgOpening] = useState(0);

  // Journal filter state
  const [logDateFilter, setLogDateFilter] = useState('');

  // 30 day sales mapping
  const sales30DMap = useMemo(() => {
    const map: Record<string, number> = {};
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    
    distributor.logs.forEach(log => {
      if (log.type === 'SALE') {
        const logTime = log.timestamp;
        if (now - logTime <= thirtyDaysMs) {
          map[log.part] = (map[log.part] || 0) + log.qty;
        }
      }
    });
    return map;
  }, [distributor.logs]);

  // Handle Recording Single Transaction
  const handleRecordTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProductIndex === null || transQty <= 0) {
      alert("Please select a valid product and enter a quantity.");
      return;
    }

    const nextInventory = [...distributor.inventory];
    const item = { ...nextInventory[selectedProductIndex] };

    if (transType === 'SALE') {
      item.sales += transQty;
    } else {
      item.purchase += transQty;
    }
    nextInventory[selectedProductIndex] = item;

    const logEntry: TransactionLog = {
      timestamp: Date.now(),
      date: new Date().toLocaleString(),
      type: transType,
      part: item.partNo,
      desc: item.desc,
      qty: transQty
    };

    const nextLogs = [logEntry, ...distributor.logs];
    onUpdateInventory(nextInventory, nextLogs);

    setTransQty(1);
    setSuccessMessage(`Recorded ${transType} of ${transQty} x ${item.partNo} successfully!`);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Bulk Upload Transactions (CSV Parser)
  const handleBulkTransactionsUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'SALE' | 'PURCHASE') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/);
        if (lines.length < 2) {
          alert("File has no transaction rows.");
          return;
        }

        const nextInventory = [...distributor.inventory];
        const nextLogs = [...distributor.logs];
        let importedCount = 0;
        const timestamp = Date.now();
        const dateStr = new Date().toLocaleString();

        // Standard CSV reader column index finder
        const headers = lines[0].toLowerCase().split(',');
        const partIdx = headers.findIndex(h => h.includes('part'));
        const qtyIdx = headers.findIndex(h => h.includes('qty') || h.includes('quant'));

        if (partIdx === -1 || qtyIdx === -1) {
          alert("CSV must contain 'Part Number' and 'Qty' headers.");
          return;
        }

        for (let i = 1; i < lines.length; i++) {
          const row = lines[i].split(',');
          if (row.length < Math.max(partIdx, qtyIdx) + 1) continue;

          const partNo = row[partIdx]?.trim();
          const qty = parseInt(row[qtyIdx]?.trim()) || 0;

          if (partNo && qty > 0) {
            const index = nextInventory.findIndex(item => item.partNo.toLowerCase() === partNo.toLowerCase());
            if (index !== -1) {
              const item = { ...nextInventory[index] };
              if (type === 'SALE') {
                item.sales += qty;
              } else {
                item.purchase += qty;
              }
              nextInventory[index] = item;

              nextLogs.unshift({
                timestamp,
                date: dateStr,
                type,
                part: item.partNo,
                desc: item.desc,
                qty
              });
              importedCount++;
            }
          }
        }

        if (importedCount > 0) {
          onUpdateInventory(nextInventory, nextLogs);
          alert(`Successfully imported ${importedCount} bulk ${type} entries!`);
        } else {
          alert("No matching part numbers with positive quantities found.");
        }
      } catch (err) {
        alert("Error parsing CSV template.");
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Bulk Upload Opening Stock Balance
  const handleBulkOpeningUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/);
        
        const headers = lines[0].toLowerCase().split(',');
        const partIdx = headers.findIndex(h => h.includes('part'));
        const openIdx = headers.findIndex(h => h.includes('open') || h.includes('stock') || h.includes('quantity'));

        if (partIdx === -1 || openIdx === -1) {
          alert("CSV must contain 'Part Number' and 'Opening' headers.");
          return;
        }

        const nextInventory = [...distributor.inventory];
        let updatedCount = 0;

        for (let i = 1; i < lines.length; i++) {
          const row = lines[i].split(',');
          if (row.length < Math.max(partIdx, openIdx) + 1) continue;

          const partNo = row[partIdx]?.trim();
          const openQty = parseInt(row[openIdx]?.trim()) || 0;

          if (partNo) {
            const index = nextInventory.findIndex(item => item.partNo.toLowerCase() === partNo.toLowerCase());
            if (index !== -1) {
              nextInventory[index].opening = openQty;
              updatedCount++;
            }
          }
        }

        if (updatedCount > 0) {
          onUpdateInventory(nextInventory, distributor.logs);
          alert(`Overwrote opening balance counts for ${updatedCount} parts successfully!`);
        } else {
          alert("No matching part numbers found to update.");
        }
      } catch (err) {
        alert("Error reading CSV opening stock sheet.");
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Export Templates & Current Ledger Reports
  const handleDownloadTemplate = (type: 'transaction' | 'opening' | 'ledger') => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    if (type === 'transaction') {
      headers = ['Part Number', 'Description', 'Qty'];
      rows = distributor.inventory.map(item => [item.partNo, `"${item.desc.replace(/"/g, '""')}"`, '0']);
      filename = `Bulk_Transaction_Template_${distributor.name.replace(/\s+/g, '_')}.csv`;
    } else if (type === 'opening') {
      headers = ['Part Number', 'Description', 'Opening Stock Amount'];
      rows = distributor.inventory.map(item => [item.partNo, `"${item.desc.replace(/"/g, '""')}"`, '0']);
      filename = `Initial_Opening_Template_${distributor.name.replace(/\s+/g, '_')}.csv`;
    } else {
      headers = ['Category', 'Part Number', 'Description', 'Min Limit', '30D Sales', 'Opening stock', 'Purchased Qty', 'Sold Qty', 'Available ClosingStock', 'Reorder Suggestion'];
      rows = distributor.inventory.map(item => {
        const currentStock = item.opening + item.purchase - item.sales;
        const sales30D = sales30DMap[item.partNo] || 0;
        const effectiveMin = Math.max(item.min, sales30D);
        const suggested = currentStock < effectiveMin ? String(effectiveMin - currentStock) : '0';
        return [
          item.category,
          item.partNo,
          `"${item.desc.replace(/"/g, '""')}"`,
          String(item.min),
          String(sales30D),
          String(item.opening),
          String(item.purchase),
          String(item.sales),
          String(currentStock),
          suggested
        ];
      });
      filename = `Store_Ledger_Report_${distributor.name.replace(/\s+/g, '_')}.csv`;
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Config item save
  const handleSaveProductConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfgPartNo.trim() || !cfgDesc.trim()) {
      alert("Part Number and Description are required.");
      return;
    }

    const nextInventory = [...distributor.inventory];
    if (editingItemIndex === null) {
      // Check duplicated key
      if (nextInventory.some(i => i.partNo.toLowerCase() === cfgPartNo.trim().toLowerCase())) {
        alert("This Part Number already exists in the local store catalog.");
        return;
      }
      nextInventory.unshift({
        category: cfgCategory,
        partNo: cfgPartNo.trim().toUpperCase(),
        desc: cfgDesc.trim(),
        min: cfgMin,
        opening: cfgOpening,
        purchase: 0,
        sales: 0
      });
    } else {
      const original = nextInventory[editingItemIndex];
      nextInventory[editingItemIndex] = {
        ...original,
        category: cfgCategory,
        partNo: cfgPartNo.trim().toUpperCase(),
        desc: cfgDesc.trim(),
        min: cfgMin,
        opening: cfgOpening
      };
    }

    onUpdateInventory(nextInventory, distributor.logs);
    handleResetConfigForm();
  };

  const handleResetConfigForm = () => {
    setEditingItemIndex(null);
    setCfgCategory('HELMET');
    setCfgPartNo('');
    setCfgDesc('');
    setCfgMin(5);
    setCfgOpening(0);
  };

  const handleDeleteProduct = (index: number) => {
    const target = distributor.inventory[index];
    setCustomConfirm({
      isOpen: true,
      title: "Delete SKU Entry",
      message: `Are you sure you want to permanently delete parts entry "${target.partNo}"? This wipes logged entries linked to this SKU.`,
      onConfirm: () => {
        const nextInventory = [...distributor.inventory];
        nextInventory.splice(index, 1);
        
        const nextLogs = distributor.logs.filter(log => log.part !== target.partNo);
        onUpdateInventory(nextInventory, nextLogs);
        setSelectedSKUPartNos(prev => prev.filter(p => p !== target.partNo));
        setCustomConfirm(null);
      }
    });
  };

  const handleBulkDeleteSKUs = () => {
    if (selectedSKUPartNos.length === 0) return;
    setCustomConfirm({
      isOpen: true,
      title: `Bulk Delete ${selectedSKUPartNos.length} SKUs`,
      message: `Are you sure you want to permanently delete these ${selectedSKUPartNos.length} selected SKU items? This will wipe all recorded transactions linked to these parts as well. This action is final and cannot be undone.`,
      onConfirm: () => {
        const nextInventory = distributor.inventory.filter(item => !selectedSKUPartNos.includes(item.partNo));
        const nextLogs = distributor.logs.filter(log => !selectedSKUPartNos.includes(log.part));
        onUpdateInventory(nextInventory, nextLogs);
        setSelectedSKUPartNos([]);
        setCustomConfirm(null);
      }
    });
  };

  const handleStartEdit = (index: number) => {
    const item = distributor.inventory[index];
    setEditingItemIndex(index);
    setCfgCategory(item.category);
    setCfgPartNo(item.partNo);
    setCfgDesc(item.desc);
    setCfgMin(item.min);
    setCfgOpening(item.opening);
    
    const panel = document.getElementById('cfgEditFormAnchor');
    if (panel) {
      panel.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Computations for Analytics
  const metrics = useMemo(() => {
    let totalItems = 0;
    let totalInStock = 0;
    let totalSales = 0;
    let totalPurchases = 0;
    const catSales: Record<string, number> = { HELMET: 0, TYRE: 0, BATTERY: 0, CONSUMABLES: 0, ACCESSORIES: 0 };
    const catStock: Record<string, number> = { HELMET: 0, TYRE: 0, BATTERY: 0, CONSUMABLES: 0, ACCESSORIES: 0 };

    distributor.inventory.forEach(item => {
      const qty = item.opening + item.purchase - item.sales;
      totalItems++;
      totalInStock += qty;
      totalSales += item.sales;
      totalPurchases += item.purchase;
      
      const c = item.category === 'CONSUMABLE' ? 'CONSUMABLES' : item.category;
      catSales[c] = (catSales[c] || 0) + item.sales;
      catStock[c] = (catStock[c] || 0) + qty;
    });

    return { totalItems, totalInStock, totalSales, totalPurchases, catSales, catStock };
  }, [distributor.inventory]);

  // Top Products Leaders
  const topProducts = useMemo(() => {
    return [...distributor.inventory]
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5)
      .filter(item => item.sales > 0);
  }, [distributor.inventory]);

  // Master Inventory Filtering
  const filteredInventory = distributor.inventory.filter(item => {
    const q = searchQuery.toLowerCase();
    return item.partNo.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

  // Action Handlers for Support Tickets
  const handleCreateSupportIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketTitle.trim() || !ticketDescription.trim()) {
      alert("Title and Description are required");
      return;
    }

    const newIssue: SupportIssue = {
      id: `SUP-${Math.floor(Math.random() * 90000 + 10000)}`,
      category: ticketCategory,
      title: ticketTitle.trim(),
      description: ticketDescription.trim(),
      priority: ticketPriority,
      status: 'OPEN',
      dateReported: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toLocaleString(),
      actionTaken: ''
    };

    const nextIssues = [...(distributor.supportIssues || []), newIssue];
    onUpdateInventory(distributor.inventory, distributor.logs, distributor.visits || [], nextIssues);

    setTicketTitle('');
    setTicketDescription('');
    setShowSupportForm(false);
  };

  const handleUpdateSupportIssueStatus = (issueId: string, nextStatus: 'OPEN' | 'IN PROGRESS' | 'RESOLVED', actionTakenMsg?: string) => {
    const nextIssues = (distributor.supportIssues || []).map(issue => {
      if (issue.id === issueId) {
        return {
          ...issue,
          status: nextStatus,
          actionTaken: actionTakenMsg !== undefined ? actionTakenMsg : issue.actionTaken,
          lastUpdated: new Date().toLocaleString()
        };
      }
      return issue;
    });
    onUpdateInventory(distributor.inventory, distributor.logs, distributor.visits || [], nextIssues);
  };

  const handleDeleteSupportIssue = (issueId: string) => {
    setCustomConfirm({
      isOpen: true,
      title: "Delete Support Issue",
      message: "Are you sure you want to delete this support escalation ticket?",
      onConfirm: () => {
        const nextIssues = (distributor.supportIssues || []).filter(issue => issue.id !== issueId);
        onUpdateInventory(distributor.inventory, distributor.logs, distributor.visits || [], nextIssues);
        setCustomConfirm(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER CONTROLLER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="inline-flex h-10 w-10 border bg-white text-slate-700 hover:bg-slate-50 rounded-xl items-center justify-center transition shadow-sm active:scale-95"
            title="Return to Hub"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="text-[10px] font-mono font-black uppercase text-slate-400 bg-slate-100 border px-2 py-0.5 rounded-md inline-block mb-1">
              SAP Store: {distributor.code}
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-tight uppercase font-sansHeading">
              {distributor.name}
            </h1>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
              {distributor.town} Area Network Office
            </p>
          </div>
        </div>
        
        {/* DOWNLOAD BUTTON REPORT */}
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleDownloadTemplate('ledger')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-50 text-blue-700 text-xs font-black uppercase tracking-wider transition active:scale-95 cursor-pointer"
          >
            <Download size={14} /> Download CSV Ledger
          </button>
        </div>
      </div>

      {/* OPERATIONS SUB-NAVBAR */}
      <div className="flex justify-start border bg-slate-100 p-1.5 rounded-2xl overflow-x-auto gap-2 scrollbar-thin pr-6">
        <button 
          onClick={() => setActiveTab('master')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'master' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Layers size={14} /> Live Stock Ledger
        </button>
        
        <button 
          onClick={() => setActiveTab('daily')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'daily' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Plus size={14} /> Record Entry
        </button>

        <button 
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'analytics' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <TrendingUp size={14} /> Store Charts
        </button>

        <button 
          onClick={() => setActiveTab('metrics')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'metrics' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <BarChart3 size={14} className="text-indigo-650" /> Performance Metrics
        </button>

        <button 
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'logs' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Clock size={14} /> Transaction Log ({distributor.logs.length})
        </button>

        <button 
          onClick={() => setActiveTab('visits')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'visits' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <UserCheck size={14} /> Visit Logs ({(distributor.visits || []).length})
        </button>

        <button 
          onClick={() => setActiveTab('support')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'support' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <AlertTriangle size={14} className="text-amber-500" /> Support Desk ({(distributor.supportIssues || []).length})
        </button>

        <button 
          onClick={() => setActiveTab('config')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 shrink-0 ${activeTab === 'config' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Settings size={14} /> Store Config
        </button>
      </div>

      {/* RENDER ACTIVE OPERATIONS TABS */}

      {/* TAB 1: MASTER STOCK LEDGER */}
      {activeTab === 'master' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 text-slate-400" size={17} />
            <input 
              type="text"
              placeholder="Search by SKU Part Number, Description or Category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border rounded-xl outline-none focus:border-slate-400 transition"
            />
          </div>

          <div className="bg-white rounded-3xl border shadow-sm overflow-hidden border-slate-200">
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] border-collapse min-w-[900px] text-slate-700">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                    <th className="py-3 px-4 text-left">Category</th>
                    <th className="py-3 px-4 text-left">PART NUMBER</th>
                    <th className="py-3 px-4 text-left">DESCRIPTION</th>
                    <th className="py-3 px-4 text-center">Safety Limit</th>
                    <th className="py-3 px-4 text-center bg-blue-50/20 text-blue-800">30D Dynamic target</th>
                    <th className="py-3 px-4 text-center">Open Stock</th>
                    <th className="py-3 px-4 text-center">Purchases</th>
                    <th className="py-3 px-4 text-center">Sales</th>
                    <th className="py-3 px-4 text-center font-bold">Closing Balance</th>
                    <th className="py-3 px-4 text-center text-red-700">Order suggestion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredInventory.map((item, idx) => {
                    const currentStock = item.opening + item.purchase - item.sales;
                    const recentSales = sales30DMap[item.partNo] || 0;
                    const safetyMin = item.min;
                    const dynamicMin = Math.max(safetyMin, recentSales);
                    const suggested = currentStock < dynamicMin ? (dynamicMin - currentStock) : 0;
                    
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4">
                          <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 border text-slate-700">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col items-start gap-1">
                            <span className="font-mono font-extrabold text-slate-900">{item.partNo}</span>
                            {currentStock < safetyMin && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-rose-50 text-rose-600 border border-rose-150 animate-pulse">
                                <AlertTriangle size={10} className="shrink-0 text-rose-500" /> Low Stock
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-semibold line-clamp-1 max-w-[240px]" title={item.desc}>{item.desc}</td>
                        <td className="py-3 px-4 text-center border-slate-100">{safetyMin}</td>
                        <td className="py-3 px-4 text-center bg-blue-50/10 font-bold border-x text-blue-700">
                          {recentSales > safetyMin ? (
                            <span className="text-red-500 font-black">{recentSales} ⬆️</span>
                          ) : (
                            recentSales
                          )}
                        </td>
                        <td className="py-3 px-4 text-center text-slate-500">{item.opening}</td>
                        <td className="py-3 px-4 text-center text-emerald-600 font-bold">+{item.purchase}</td>
                        <td className="py-3 px-4 text-center text-rose-500 font-bold">-{item.sales}</td>
                        <td className={`py-3 px-4 text-center font-black ${currentStock < safetyMin ? 'text-rose-600 bg-rose-50/30' : 'text-slate-900'}`}>{currentStock}</td>
                        <td className="py-3 px-4 text-center">
                          {suggested > 0 ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-black bg-red-50 text-red-600 border border-red-200">
                              Order {suggested}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-semibold text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredInventory.length === 0 && (
              <div className="text-center py-12 text-slate-400 font-medium">No items matched search.</div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RECORD ENTRIES */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          
          {/* BULK CSV TRANSACTIONS EXPORTS AND UPLOADERS */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-tr from-blue-50/40 via-white to-blue-50/20 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-blue-900">📦 Import Transactions via CSV Sheet</h3>
                <p className="text-xs text-slate-500 mt-1">Download your template spreadsheet, key in quantities, and click upload to update entries in seconds.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => handleDownloadTemplate('transaction')}
                  className="px-4 py-2.5 text-xs font-black uppercase bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow cursor-pointer transition active:scale-95"
                >
                  1. Get Template
                </button>
                <label className="px-4 py-2.5 text-xs font-black uppercase bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow cursor-pointer transition active:scale-95 block">
                  2. Upload SALES (CSV)
                  <input 
                    type="file" 
                    accept=".csv" 
                    className="hidden" 
                    onChange={(e) => handleBulkTransactionsUpload(e, 'SALE')} 
                  />
                </label>
                <label className="px-4 py-2.5 text-xs font-black uppercase bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow cursor-pointer transition active:scale-95 block">
                  2. Upload PURCHASES (CSV)
                  <input 
                    type="file" 
                    accept=".csv" 
                    className="hidden" 
                    onChange={(e) => handleBulkTransactionsUpload(e, 'PURCHASE')} 
                  />
                </label>
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* SINGLE TRANSACTION PANEL */}
          <div className="bg-white border rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-extrabold text-slate-800 mb-4 uppercase tracking-wider">Record Single Entry Manual</h3>
            
            {successMessage && (
              <div className="p-3 mb-4 rounded-xl bg-green-50 border border-green-200 text-green-700 text-xs font-extrabold flex items-center gap-2">
                <CheckCircle2 size={16} /> {successMessage}
              </div>
            )}

            <form onSubmit={handleRecordTransaction} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="categorySelector" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Filter Catalog Department</label>
                  <select 
                    id="categorySelector"
                    value={recordCatFilter}
                    onChange={(e) => { setRecordCatFilter(e.target.value); setSelectedProductIndex(null); }}
                    className="w-full px-4 py-2.5 border rounded-xl text-sm bg-slate-50 outline-none focus:bg-white"
                  >
                    <option value="ALL">ALL DEPARTMENTS</option>
                    <option value="HELMET">HELMET</option>
                    <option value="TYRE">TYRE</option>
                    <option value="BATTERY">BATTERY</option>
                    <option value="CONSUMABLES">CONSUMABLES</option>
                    <option value="ACCESSORIES">ACCESSORIES</option>
                  </select>
                </div>
                
                <div>
                  <label htmlFor="productSearchInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Search SKU Product</label>
                  <input 
                    id="productSearchInput"
                    type="text"
                    placeholder="Type part code or desc..."
                    value={recordSearch}
                    onChange={(e) => { setRecordSearch(e.target.value); setSelectedProductIndex(null); }}
                    className="w-full px-4 py-2.5 border rounded-xl text-sm bg-slate-50 outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="productSelector" className="block text-xs font-bold text-slate-700 uppercase mb-1.5 font-sansHeading">Select SKU Asset</label>
                <select 
                  id="productSelector"
                  value={selectedProductIndex ?? ''}
                  onChange={(e) => setSelectedProductIndex(e.target.value !== '' ? Number(e.target.value) : null)}
                  className="w-full px-4 py-2.5 border rounded-xl text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                >
                  <option value="">-- Click to Select Matching Product --</option>
                  {distributor.inventory.map((item, idx) => {
                    const matchesCat = recordCatFilter === 'ALL' || item.category === recordCatFilter;
                    const matchesSearch = item.partNo.toLowerCase().includes(recordSearch.toLowerCase()) || item.desc.toLowerCase().includes(recordSearch.toLowerCase());
                    if (matchesCat && matchesSearch) {
                      const curUnits = item.opening + item.purchase - item.sales;
                      return (
                        <option key={idx} value={idx}>
                          [{item.category}] {item.partNo} — {item.desc.substring(0, 50)}... (Stock: {curUnits})
                        </option>
                      );
                    }
                    return null;
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label htmlFor="transactionTypeSelector" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Transaction Type</label>
                  <select 
                    id="transactionTypeSelector"
                    value={transType}
                    onChange={(e) => setTransType(e.target.value as 'SALE' | 'PURCHASE')}
                    className="w-full px-4 py-2.5 border rounded-xl text-sm font-bold bg-slate-50 outline-none"
                  >
                    <option value="SALE">SALE (- RETAIL SOLD OUT)</option>
                    <option value="PURCHASE">PURCHASE (+ WHOLESALE STOCK REPLENISH)</option>
                  </select>
                </div>
                
                <div>
                  <label htmlFor="transactionQtyInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Quantity (Units)</label>
                  <input 
                    id="transactionQtyInput"
                    type="number"
                    min="1"
                    value={transQty}
                    onChange={(e) => setTransQty(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full px-4 py-2.5 border rounded-xl text-sm font-bold bg-slate-50 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button type="submit" className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm tracking-wide shadow shadow-blue-100 hover:scale-[1.01] transition cursor-pointer">
                  Save ledger transaction
                </button>
              </div>
            </form>
          </div>

        </div>
      )}

      {/* TAB 3: STORE ANALYTICS - CHARTS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          
          {/* STATS DECS METRICS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-6 bg-slate-50 hover:bg-slate-100/60 transition duration-200 border rounded-2xl text-center shadow-sm">
              <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Catalogued SKUs</h4>
              <p className="text-3xl font-black text-slate-900 mt-1">{metrics.totalItems}</p>
            </div>
            <div className="p-6 bg-slate-50 hover:bg-slate-100/60 transition duration-200 border rounded-2xl text-center shadow-sm">
              <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Replenishment Units</h4>
              <p className="text-3xl font-black text-emerald-600 mt-1">+{metrics.totalPurchases}</p>
            </div>
            <div className="p-6 bg-slate-50 hover:bg-slate-100/60 transition duration-200 border rounded-2xl text-center shadow-sm">
              <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Store Inventory Balance</h4>
              <p className="text-3xl font-black text-blue-600 mt-1">{metrics.totalInStock}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* DEPARTMENTAL STOCK PIE CHART REPRESENTING CUSTOM SVG GAUGE */}
            <div className="bg-white border rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest text-center mb-6">Stock Department Balance</h4>
                
                {/* DYNAMIC SVG SECTOR GAUGE */}
                <div className="relative h-44 w-44 mx-auto flex items-center justify-center">
                  <svg className="absolute inset-0 rotate-[-90deg]" viewBox="0 0 100 100">
                    {/* Simplified gorgeous layered sectors based on category stocks ratios */}
                    <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                    
                    {/* Custom dynamic circle markers derived from stocks ratios */}
                    {(Object.entries(metrics.catStock) as [string, number][]).map(([key, value], i) => {
                      const total = (Object.values(metrics.catStock) as number[]).reduce((a, b) => a + b, 0) || 1;
                      const percentage = value / total;
                      let strokeDashoffset = 100 * (1 - percentage);
                      
                      const colors = ["#4b7fd1", "#3b65a5", "#2c4b7c", "#f39c12", "#95a5a6"];
                      const dashArray = 2 * Math.PI * 40;
                      const offsetSum = (Object.entries(metrics.catStock) as [string, number][]).slice(0, i).reduce((sum, [, val]) => sum + (val / total) * dashArray, 0);
                      
                      return (
                        <circle 
                          key={key}
                          cx="50" 
                          cy="50" 
                          r="40" 
                          stroke={colors[i % colors.length]} 
                          strokeWidth="12" 
                          strokeDasharray={dashArray}
                          strokeDashoffset={dashArray - (percentage * dashArray) + offsetSum}
                          fill="none" 
                        />
                      );
                    })}
                  </svg>
                  <div className="text-center z-10 select-none">
                    <p className="text-2xl font-black text-slate-900">{metrics.totalInStock}</p>
                    <p className="text-[9px] uppercase font-bold text-slate-400">Total Units</p>
                  </div>
                </div>
              </div>

              {/* GAUGES CHIPS */}
              <div className="grid grid-cols-2 gap-2 mt-6">
                {Object.entries(metrics.catStock).map(([key, value], i) => {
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

            {/* TOP SELLING PRODUCTS BAR CHART CUSTOM SVG LAYER */}
            <div className="bg-white border rounded-3xl p-6 shadow-sm lg:col-span-2 flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest mb-6">Top 5 Best Selling SKU Parts</h4>
                {topProducts.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">No Sales recorded in current database logs.</div>
                ) : (
                  <div className="space-y-4">
                    {topProducts.map((item, idx) => {
                      const maxSales = Math.max(...topProducts.map(p => p.sales)) || 1;
                      const widthPercent = (item.sales / maxSales) * 100;
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-extrabold text-slate-800">{item.partNo} — <span className="text-slate-400 font-normal">{item.desc.substring(0, 35)}...</span></span>
                            <span className="font-black text-red-500">{item.sales} Units</span>
                          </div>
                          <div className="h-4.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-slate-900 rounded-full transition-all duration-500"
                              style={{ width: `${widthPercent}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="text-[11px] text-slate-400 mt-4 leading-relaxed font-semibold">
                * Based on absolute cumulative metrics recorded across logs. Clear local store logs to resets these indicators.
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 4: DATE-WISE TRANSACTIONS HISTORY */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-wider">Transactional History Journal</h3>
            
            <div className="flex items-center gap-2">
              <label htmlFor="logDateFilterInput" className="text-xs font-bold text-slate-700 uppercase">Filter Date:</label>
              <input 
                id="logDateFilterInput"
                type="date"
                value={logDateFilter}
                onChange={(e) => setLogDateFilter(e.target.value)}
                className="px-3 py-1.5 text-xs text-slate-700 bg-white border border-slate-300 rounded-xl outline-none"
              />
              {logDateFilter && (
                <button 
                  onClick={() => setLogDateFilter('')}
                  className="px-2 py-1 text-xs font-bold text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="bg-white border rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 text-[10px] uppercase font-black tracking-wider border-b text-slate-500 border-slate-200">
                    <th className="py-3 px-5">Date & Time</th>
                    <th className="py-3 px-5">Type</th>
                    <th className="py-3 px-5">Part Number</th>
                    <th className="py-3 px-5">Description</th>
                    <th className="py-3 px-5 text-center">Amount (Qty)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {distributor.logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">Journal empty. Record standard or bulk operations first.</td>
                    </tr>
                  ) : (
                    distributor.logs
                      .filter(log => {
                        if (!logDateFilter) return true;
                        // Match ISO Date format safely
                        try {
                          const logDateObj = new Date(log.timestamp);
                          const localYMD = new Date(logDateObj.getTime() - (logDateObj.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
                          return localYMD === logDateFilter;
                        } catch (err) {
                          return true;
                        }
                      })
                      .map((log, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-3 px-5 text-slate-400 font-semibold">{log.date}</td>
                          <td className="py-3 px-5">
                            {log.type === 'SALE' ? (
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase text-rose-700 bg-rose-50 border border-rose-100">
                                SALE
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-100">
                                PURCHASE
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-5 font-mono font-bold text-slate-900">{log.part}</td>
                          <td className="py-3 px-5 text-slate-500 font-medium truncate max-w-[200px]" title={log.desc}>{log.desc}</td>
                          <td className="py-3 px-5 text-center font-bold">{log.qty} Units</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4.5: PARTNER VISIT LOG TRACKERS */}
      {activeTab === 'visits' && (
        <div className="space-y-6">
          <VisitsTabPane 
            distributor={distributor}
            onUpdateInventory={onUpdateInventory}
          />
        </div>
      )}

      {/* TAB 4.6: PERFORMANCE METRICS TAB */}
      {activeTab === 'metrics' && (() => {
        // Custom Tooltip component inside the render block
        const CustomTooltip = ({ active, payload, label }: any) => {
          if (active && payload && payload.length) {
            return (
              <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-xl border border-slate-800 text-xs font-sans max-w-[240px]">
                <p className="font-black mb-2 uppercase tracking-wider text-[9px] text-slate-400 border-b border-slate-800 pb-1.5">{label}</p>
                <div className="space-y-1.5">
                  {payload.map((p: any, i: number) => (
                    <div key={i} className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: p.color || p.fill }}></span>
                        <span className="font-bold text-[10px] text-slate-300 uppercase tracking-wide">{p.name || p.dataKey}</span>
                      </div>
                      <span className="font-extrabold text-white text-right">{p.value} Units</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          return null;
        };

        // 1. Calculate Category-level comparison (Purchases vs Sales)
        const categoryData = Object.keys(metrics.catStock).map(category => {
          let purchases = 0;
          let sales = 0;
          distributor.inventory.forEach(item => {
            const catItem = (item.category === 'CONSUMABLE' ? 'CONSUMABLES' : item.category);
            const catCompare = (category === 'CONSUMABLE' ? 'CONSUMABLES' : category);
            if (catItem === catCompare) {
              purchases += item.purchase;
              sales += item.sales;
            }
          });
          return {
            name: category,
            Purchases: purchases,
            Sales: sales
          };
        });

        // 2. Individual SKU Stock Status (Top 6 Items with highest turnover)
        const topSKUsData = [...distributor.inventory]
          .map(item => {
            const currentStock = item.opening + item.purchase - item.sales;
            return {
              name: item.partNo,
              Opening: item.opening,
              Purchases: item.purchase,
              Sales: item.sales,
              Current: currentStock,
              turnover: item.purchase + item.sales
            };
          })
          .sort((a, b) => b.turnover - a.turnover)
          .slice(0, 6);

        // 3. Historical Daily Activities (Grouped by Date)
        const dailyMovementMap: Record<string, { Date: string, Purchases: number, Sales: number }> = {};
        distributor.logs.forEach(log => {
          const dateStr = log.date;
          if (!dailyMovementMap[dateStr]) {
            dailyMovementMap[dateStr] = { Date: dateStr, Purchases: 0, Sales: 0 };
          }
          if (log.type === 'PURCHASE') {
            dailyMovementMap[dateStr].Purchases += log.qty;
          } else {
            dailyMovementMap[dateStr].Sales += log.qty;
          }
        });
        const dailyMovementData = Object.values(dailyMovementMap)
          .sort((a, b) => new Date(a.Date).getTime() - new Date(b.Date).getTime())
          .slice(-8); // Last 8 active days of activity

        // 4. Critical Stock alert list (Current < Min limit)
        const lowStockSKUs = distributor.inventory
          .map(item => {
            const currentStock = item.opening + item.purchase - item.sales;
            return {
              partNo: item.partNo,
              desc: item.desc,
              current: currentStock,
              min: item.min,
              deficit: item.min - currentStock
            };
          })
          .filter(item => item.current < item.min);

        // Turn Rate & Replenishment calculations
        const totalAvailable = distributor.inventory.reduce((sum, item) => sum + item.opening + item.purchase, 0) || 1;
        const totalSold = distributor.inventory.reduce((sum, item) => sum + item.sales, 0);
        const turnRate = ((totalSold / totalAvailable) * 100).toFixed(1);
        const refillingRate = metrics.totalSales > 0 ? ((metrics.totalPurchases / metrics.totalSales) * 100).toFixed(0) : "100";

        return (
          <div className="space-y-6 font-sans">
            {/* OVERVIEW STATS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-indigo-50/50 to-indigo-100/10 border border-indigo-100 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">Stock Turn Efficiency</h4>
                  <p className="text-3xl font-black text-indigo-950 mt-1">{turnRate}%</p>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Ratio of total sales against available stock volume</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                  <TrendingUp className="text-indigo-600" size={20} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-50/40 to-red-150/10 border border-red-100 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-[10px] font-black uppercase text-red-700 tracking-wider">Critical Reorders Pending</h4>
                  <p className={`text-3xl font-black mt-1 ${lowStockSKUs.length > 0 ? "text-red-700 animate-pulse" : "text-slate-800"}`}>
                    {lowStockSKUs.length} SKUs
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Catalog items below standard safety threshold limit</p>
                </div>
                <div className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 ${lowStockSKUs.length > 0 ? "bg-red-100 text-red-600" : "bg-slate-100 text-slate-550"}`}>
                  <AlertTriangle size={20} />
                </div>
              </div>

              <div className="bg-gradient-to-br from-teal-50/50 to-teal-100/10 border border-teal-100 p-5 rounded-2xl shadow-sm flex items-center justify-between">
                <div>
                  <h4 className="text-[10px] font-black uppercase text-teal-700 tracking-wider">Stock Replenishment Ratio</h4>
                  <p className="text-3xl font-black text-teal-950 mt-1">{refillingRate}%</p>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">Refill rate (Total Inflow Purchases divided by Sales)</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                  <RefreshCw className="text-teal-600" size={20} />
                </div>
              </div>
            </div>

            {/* DUAL CHARTS GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-sans">
              {/* CHART 1: Category Comparison */}
              <div className="bg-white border rounded-3xl p-5 shadow-xs space-y-4">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">Inflow vs Outflow by Product Category</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Summary of absolute stock purchase quantities versus sales dispatched</p>
                </div>
                
                <div className="h-[280px] w-full font-sans select-none">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                      <Legend verticalAlign="top" height={32} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                      <Bar name="Purchases Inflow" dataKey="Purchases" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                      <Bar name="Sales Outflow" dataKey="Sales" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* CHART 2: TOP SKU LEVEL STOCK DETAILS */}
              <div className="bg-white border rounded-3xl p-5 shadow-xs space-y-4">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">High Velocity SKU Depot Status</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Review stock level progressions for the top 6 active inventory parts</p>
                </div>
                
                <div className="h-[280px] w-full font-sans select-none">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topSKUsData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                      <Legend verticalAlign="top" height={32} iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                      <Bar name="Opening Stock" dataKey="Opening" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                      <Bar name="Refilled In" dataKey="Purchases" fill="#6366f1" radius={[3, 3, 0, 0]} />
                      <Bar name="Dispatched Out" dataKey="Sales" fill="#38bdf8" radius={[3, 3, 0, 0]} />
                      <Bar name="Closing Balance" dataKey="Current" fill="#10b981" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* LOWER TIMELINE & SHORTAGE SPLIT PANEL */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* HISTORICAL LOG ACTIVITIES */}
              <div className="bg-white border rounded-3xl p-5 shadow-xs space-y-4 lg:col-span-7">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">Recent Daily Transaction Timeline Volume</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Visual volume of stock ledger changes over recent historical active dates</p>
                </div>

                {dailyMovementData.length === 0 ? (
                  <div className="h-[220px] flex flex-col items-center justify-center border border-dashed rounded-2xl bg-slate-50/50 text-slate-400 text-center p-4">
                    <Clock size={28} className="text-slate-300 mb-1.5" />
                    <p className="text-xs font-bold">No ledger activities registered</p>
                    <p className="text-[10px]">Record a sales or purchase transaction log item to trigger timelines.</p>
                  </div>
                ) : (
                  <div className="h-[220px] w-full font-sans select-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyMovementData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="Date" tick={{ fill: '#64748b', fontSize: 9, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                        <Legend verticalAlign="top" height={32} iconType="circle" iconSize={7} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                        <Bar name="Purchased In" dataKey="Purchases" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar name="Sold Out" dataKey="Sales" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* OUT OF STOCK OR CRITICAL WARNINGS OVERVIEW */}
              <div className="bg-white border rounded-3xl p-5 shadow-xs space-y-4 lg:col-span-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">Safety Base Threshold Status</h3>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Critical reorder status checklist based on minimum safe stock</p>
                </div>

                <div className="flex-1 overflow-y-auto max-h-[220px] mt-2 pr-1 space-y-2.5 scrollbar-thin">
                  {lowStockSKUs.length === 0 ? (
                    <div className="h-full py-10 flex flex-col items-center justify-center text-center select-none">
                      <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
                      <p className="text-xs font-black text-emerald-800 uppercase tracking-wide font-sans">Pristine Stock Health</p>
                      <p className="text-[10px] text-slate-400 font-semibold max-w-[200px] mt-0.5 font-sans">All registered SKUs are currently running above standard safety thresholds.</p>
                    </div>
                  ) : (
                    lowStockSKUs.map((sku) => (
                      <div key={sku.partNo} className="p-3 bg-red-50/40 border border-red-100 rounded-2xl flex items-center justify-between gap-3 animate-fadeIn">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-[9px] font-black uppercase text-red-700 bg-red-100 pb-0.5 px-1.5 rounded">{sku.partNo}</span>
                            <span className="text-[9px] text-red-500 font-black uppercase tracking-wider">Deficit: -{sku.deficit} Unit(s)</span>
                          </div>
                          <p className="text-[10px] text-slate-600 font-bold truncate mt-1 animate-[fadeIn_0.15s_ease-out]" title={sku.desc}>{sku.desc}</p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs font-black text-slate-900">{sku.current} units</p>
                          <p className="text-[8px] font-mono font-bold text-slate-400 uppercase">Limit: {sku.min}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {lowStockSKUs.length > 0 && (
                  <div className="bg-amber-50/50 border border-amber-200/60 p-3 rounded-2xl text-[10px] text-amber-850 font-semibold flex items-start gap-2 select-none">
                    <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>Please coordinate immediate replenishment requests at HQ Support Desk to secure necessary stock.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 4.7: REAL-TIME SUPPORT DESK & FIELD ESCALATIONS */}
      {activeTab === 'support' && (() => {
        const issues = distributor.supportIssues || [];
        const stats = {
          total: issues.length,
          open: issues.filter(s => s.status === 'OPEN').length,
          progress: issues.filter(s => s.status === 'IN PROGRESS').length,
          resolved: issues.filter(s => s.status === 'RESOLVED').length
        };

        const filteredIssues = issues.filter(issue => {
          const matchesStatus = supportStatusFilter === 'ALL' || issue.status === supportStatusFilter;
          const matchesSearch = 
            issue.title.toLowerCase().includes(supportSearchQuery.toLowerCase()) || 
            issue.description.toLowerCase().includes(supportSearchQuery.toLowerCase()) ||
            issue.category.toLowerCase().includes(supportSearchQuery.toLowerCase()) ||
            issue.id.toLowerCase().includes(supportSearchQuery.toLowerCase());
          return matchesStatus && matchesSearch;
        });

        return (
          <div className="space-y-6">
            {/* 1. SUPPORT STATS COUNTERS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-sans">
              <div className="bg-slate-50 border p-4.5 rounded-2xl text-center shadow-xs">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Escalations</h4>
                <p className="text-xl font-black text-slate-900 mt-0.5">{stats.total}</p>
              </div>
              <div className="bg-rose-50/40 border border-rose-100 p-4.5 rounded-2xl text-center shadow-xs">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-rose-600">Open Incidents</h4>
                <p className="text-xl font-black text-rose-700 mt-0.5">{stats.open}</p>
              </div>
              <div className="bg-amber-50/40 border border-amber-100 p-4.5 rounded-2xl text-center shadow-xs">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-600 font-bold">In-Progress</h4>
                <p className="text-xl font-black text-amber-700 mt-0.5">{stats.progress}</p>
              </div>
              <div className="bg-emerald-50/40 border border-emerald-100 p-4.5 rounded-2xl text-center shadow-xs">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Resolved Cases</h4>
                <p className="text-xl font-black text-emerald-700 mt-0.5">{stats.resolved}</p>
              </div>
            </div>

            {/* 2. NEW SUPPORT TICKET TRIGGER AREA */}
            <div className="flex justify-between items-center bg-slate-100/60 border border-slate-200/50 p-4 rounded-2xl select-none">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Support Desk Actions</h4>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Report transit damage, ledger errors, or stock shortages directly to HQ.</p>
              </div>
              
              <button
                type="button"
                onClick={() => setShowSupportForm(!showSupportForm)}
                className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider rounded-xl transition shadow shadow-rose-200 cursor-pointer select-none"
              >
                {showSupportForm ? <X size={12} /> : <Plus size={12} />}
                {showSupportForm ? "Close Form" : "Escalate Issue"}
              </button>
            </div>

            {/* 3. NEW ISSUE TICKET ESCALATION FORM */}
            {showSupportForm && (
              <form onSubmit={handleCreateSupportIssue} className="p-5 bg-white border border-rose-200 rounded-3xl space-y-4 shadow-sm animate-fadeIn">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-black uppercase tracking-wider text-rose-700">HQ Support Ticket Escalation Request</h3>
                  <p className="text-[10px] text-slate-500 font-semibold">Ensure clear description of damaged or missing catalog parts to accelerate processing.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
                  <div className="sm:col-span-2">
                    <label htmlFor="ticketTitleInput" className="block text-[10px] font-black text-slate-500 uppercase mb-1">Issue Headline Title *</label>
                    <input
                      id="ticketTitleInput"
                      type="text"
                      required
                      placeholder="e.g. Received 5 x damaged Xtrac Helmets in invoice INV-0492"
                      value={ticketTitle}
                      onChange={(e) => setTicketTitle(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-slate-50 focus:bg-white transition outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="ticketCategorySelector" className="block text-[10px] font-black text-slate-500 uppercase mb-1">Escalation Department Category</label>
                    <select
                      id="ticketCategorySelector"
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                    >
                      <option value="Shortage of Parts">Shortage of Parts</option>
                      <option value="Transit Damage">Transit Damage</option>
                      <option value="Billing & Ledger">Billing & Ledger</option>
                      <option value="Logistics Delay">Logistics Delay</option>
                      <option value="Technical / SAP Portal">Technical / SAP Portal</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
                  <div className="sm:col-span-2">
                    <label htmlFor="ticketDescriptionInput" className="block text-[10px] font-black text-slate-500 uppercase mb-1">Detailed Description *</label>
                    <textarea
                      id="ticketDescriptionInput"
                      required
                      rows={3}
                      placeholder="Detail specific part numbers, box consignment numbers, and feedback logs for investigation..."
                      value={ticketDescription}
                      onChange={(e) => setTicketDescription(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-slate-50 focus:bg-white transition outline-none resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Priority Severity Level</label>
                    <div className="space-y-1.5">
                      {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((level) => (
                        <label key={level} className="flex items-center gap-2 text-xs font-black text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="priority"
                            value={level}
                            checked={ticketPriority === level}
                            onChange={() => setTicketPriority(level)}
                            className="h-4 w-4 accent-rose-600 rounded cursor-pointer"
                          />
                          <span className={`px-2 py-0.5 text-[9px] rounded font-black ${
                            level === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                            level === 'HIGH' ? 'bg-orange-100 text-orange-850' :
                            level === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {level}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowSupportForm(false)}
                    className="px-4 py-2 border rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black uppercase text-xs transition"
                  >
                    Escalate to HQ Direct
                  </button>
                </div>
              </form>
            )}

            {/* 4. ACTIONS AND SEARCH BAR */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 font-sans">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-2.5 text-slate-400" size={17} />
                <input 
                  type="text"
                  placeholder="Search escalations by ID, category or title..."
                  value={supportSearchQuery}
                  onChange={(e) => setSupportSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border rounded-xl outline-none focus:border-slate-400 bg-white placeholder-slate-400 text-slate-700"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0 justify-end overflow-x-auto pr-2">
                {(['ALL', 'OPEN', 'IN PROGRESS', 'RESOLVED'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setSupportStatusFilter(filter)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 transition cursor-pointer border ${
                      supportStatusFilter === filter 
                        ? 'bg-slate-900 border-slate-900 text-white' 
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. LIST OF SUPPORT ISSUES */}
            <div className="space-y-4 font-sans">
              {filteredIssues.length === 0 ? (
                <div className="p-16 text-center text-slate-400 border border-dashed rounded-3xl bg-slate-50/50">
                  <AlertTriangle className="mx-auto text-slate-300 mb-2" size={32} />
                  <p className="font-bold text-sm">No matched support escalations found</p>
                  <p className="text-xs">Adjust your status filter keyword or escalate a new query above.</p>
                </div>
              ) : (
                filteredIssues.map((issue) => (
                  <div key={issue.id} className="bg-white border hover:shadow-xs transition duration-200 rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] font-black text-slate-400 bg-slate-150 px-2 py-0.5 rounded-md border">{issue.id}</span>
                          <span className="px-2 py-0.5 text-[9px] rounded font-black bg-purple-50 text-purple-700 border border-purple-100 uppercase tracking-wide">{issue.category}</span>
                          <span className={`px-2 py-0.5 text-[9px] rounded font-black uppercase tracking-wide ${
                            issue.priority === 'CRITICAL' ? 'bg-red-100 text-red-800 border border-red-200' :
                            issue.priority === 'HIGH' ? 'bg-orange-100 text-orange-850 border border-orange-200' :
                            issue.priority === 'MEDIUM' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-650'
                          }`}>
                            {issue.priority} Priority
                          </span>
                        </div>
                        <h3 className="text-sm font-black text-slate-800 mt-2">{issue.title}</h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                          issue.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' :
                          issue.status === 'IN PROGRESS' ? 'bg-amber-50 text-amber-800 border border-amber-100' :
                          'bg-red-50 text-red-800 border border-red-100 animate-pulse'
                        }`}>
                          {issue.status === 'RESOLVED' && '✔ '}
                          {issue.status}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleDeleteSupportIssue(issue.id)}
                          className="p-1.5 bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500 border border-slate-200 rounded-lg transition"
                          title="Purge Ticket"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 p-3 rounded-xl border">
                      <strong className="text-slate-800 font-bold uppercase text-[9px] block mb-1">Issue Details Escales Description:</strong>
                      <p className="font-medium whitespace-pre-wrap">{issue.description}</p>
                    </div>

                    {/* Resolution comments */}
                    {issue.actionTaken && (
                      <div className="text-xs text-emerald-800 leading-relaxed bg-emerald-50/30 p-3.5 rounded-xl border border-emerald-100">
                        <strong className="text-emerald-700 font-black uppercase text-[9px] block mb-1">✔ HQ Technical Action Resolution Remarks:</strong>
                        <p className="font-semibold whitespace-pre-wrap">{issue.actionTaken}</p>
                      </div>
                    )}

                    {/* Operational ticket resolution drawer/row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-slate-400 font-medium">
                      <div>
                        <span>Reported on {issue.dateReported}</span>
                        <span className="mx-2">•</span>
                        <span>Updated: {issue.lastUpdated}</span>
                      </div>

                      <div className="flex gap-2">
                        {issue.status !== 'RESOLVED' && resolvingTicketId !== issue.id && (
                          <>
                            {issue.status === 'OPEN' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateSupportIssueStatus(issue.id, 'IN PROGRESS')}
                                className="px-2.5 py-1 text-[10px] bg-slate-50 hover:bg-slate-100 border text-slate-600 font-black uppercase tracking-wider rounded-lg transition"
                              >
                                Mark In Progress
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setResolvingTicketId(issue.id);
                                setResolutionText(issue.actionTaken || '');
                              }}
                              className="px-2.5 py-1 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-wider rounded-lg transition shadow"
                            >
                              Resolve Ticket
                            </button>
                          </>
                        )}

                        {issue.status === 'RESOLVED' && resolvingTicketId !== issue.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingTicketId(issue.id);
                              setResolutionText(issue.actionTaken || '');
                            }}
                            className="px-2.5 py-1 text-[10px] bg-slate-50 hover:bg-slate-150 border text-slate-700 font-black uppercase tracking-wider rounded-lg transition"
                            title="Reopen or update resolution comments"
                          >
                            Update Remarks
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Resolving action panel drawer */}
                    {resolvingTicketId === issue.id && (
                      <div className="p-4 border border-emerald-100 bg-emerald-50/15 rounded-xl space-y-3 animate-fadeIn font-sans">
                        <div>
                          <label className="block text-[9px] font-black text-emerald-800 uppercase mb-1">Action Remarks / Resolution Details *</label>
                          <textarea
                            rows={2}
                            placeholder="Detail actions taken, credit note references, or logistical updates to resolve this incident..."
                            value={resolutionText}
                            onChange={(e) => setResolutionText(e.target.value)}
                            className="w-full p-2.5 text-xs border border-emerald-200 bg-white rounded-lg outline-none text-emerald-900 font-medium font-sans"
                          />
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingTicketId(null);
                              setResolutionText('');
                            }}
                            className="px-2.5 py-1 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-black uppercase tracking-wide transition border-none"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!resolutionText.trim()) {
                                alert("Resolution details are required to resolve/update remarks");
                                return;
                              }
                              handleUpdateSupportIssueStatus(issue.id, 'RESOLVED', resolutionText.trim());
                              setResolvingTicketId(null);
                              setResolutionText('');
                            }}
                            className="px-3 py-1 text-[10px] bg-emerald-650 hover:bg-emerald-700 text-white rounded-lg font-black uppercase tracking-wide transition shadow"
                          >
                            Save Resolution
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB 5: INDIVIDUAL CATALOG CONFIGS */}
      {activeTab === 'config' && (
        <div className="space-y-6">
          
          {/* BULK UPLOAD STOCK OPENING BALANCE CARD */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/20 p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-amber-900">⚡ Overwrite Opening Stocks (Bulk CSV)</h3>
                <p className="text-xs text-slate-500 mt-1">Export original template form, populate current balance, and upload below to perform bulk audit corrections.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => handleDownloadTemplate('opening')}
                  className="px-4 py-2.5 text-xs font-black uppercase bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow cursor-pointer transition active:scale-95"
                >
                  1. Get CSV Grid
                </button>
                <label className="px-4 py-2.5 text-xs font-black uppercase bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow cursor-pointer transition active:scale-95 block">
                  2. Upload balance count
                  <input 
                    type="file" 
                    accept=".csv" 
                    className="hidden" 
                    onChange={handleBulkOpeningUpload} 
                  />
                </label>
              </div>
            </div>
          </div>

          {/* EDIT FORM PANELS ANCHOR */}
          <div id="cfgEditFormAnchor" className="bg-slate-50/80 border p-6 rounded-3xl">
            <h3 className="text-base font-black text-slate-800 mb-4 uppercase tracking-wider">
              {editingItemIndex === null ? '➕ Add Custom Product Entry' : '✏️ Editing Existing Catalog SKU'}
            </h3>
            
            <form onSubmit={handleSaveProductConfig} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label htmlFor="formCategorySelector" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Department</label>
                <select 
                  id="formCategorySelector"
                  value={cfgCategory}
                  onChange={(e) => setCfgCategory(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
                >
                  <option value="HELMET">HELMET</option>
                  <option value="TYRE">TYRE</option>
                  <option value="BATTERY">BATTERY</option>
                  <option value="CONSUMABLES">CONSUMABLES</option>
                  <option value="ACCESSORIES">ACCESSORIES</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfgPartNoInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Part Code SKU</label>
                <input 
                  id="cfgPartNoInput"
                  type="text"
                  placeholder="e.g. GA300080"
                  value={cfgPartNo}
                  onChange={(e) => setCfgPartNo(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                  disabled={editingItemIndex !== null} // Lock part identification
                />
              </div>

              <div className="sm:col-span-2 md:col-span-2">
                <label htmlFor="cfgDescInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5">Full Description</label>
                <input 
                  id="cfgDescInput"
                  type="text"
                  placeholder="e.g. TYRE 90/100-10 TL PM"
                  value={cfgDesc}
                  onChange={(e) => setCfgDesc(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 md:col-span-1">
                <div>
                  <label htmlFor="cfgMinInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5" title="Base Min limit before raising reorder suggestion">Safety Base</label>
                  <input 
                    id="cfgMinInput"
                    type="number"
                    min="0"
                    value={cfgMin}
                    onChange={(e) => setCfgMin(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-bold text-center"
                  />
                </div>
                <div>
                  <label htmlFor="cfgOpeningInput" className="block text-xs font-bold text-slate-700 uppercase mb-1.5" title="Initial stock counts balance">Opening</label>
                  <input 
                    id="cfgOpeningInput"
                    type="number"
                    min="0"
                    value={cfgOpening}
                    onChange={(e) => setCfgOpening(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-3 py-2 border rounded-xl text-sm font-bold text-center"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 md:col-span-5 flex justify-end gap-2 pt-2 border-t border-slate-200">
                {editingItemIndex !== null && (
                  <button 
                    type="button" 
                    onClick={handleResetConfigForm}
                    className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border rounded-xl hover:bg-slate-50 transition"
                  >
                    Cancel Edit
                  </button>
                )}
                <button 
                  type="submit" 
                  className="px-5 py-2 text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow shadow-blue-100 transition duration-150"
                >
                  {editingItemIndex === null ? '➕ Create SKU' : '💾 Save Modifications'}
                </button>
              </div>
            </form>
          </div>

          {/* EDIT SKU PARTS LIST GRID */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Available Local SKUs ({distributor.inventory.length})</h3>
              {selectedSKUPartNos.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkDeleteSKUs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-rose-50 text-rose-600 border border-rose-150 hover:bg-rose-100 transition active:scale-95"
                >
                  <Trash2 size={13} className="shrink-0" /> Bulk Delete Selected ({selectedSKUPartNos.length})
                </button>
              )}
            </div>
            <div className="bg-white border rounded-3xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <th className="py-3 px-5 text-center w-12 select-none">
                        <input 
                          type="checkbox" 
                          checked={distributor.inventory.length > 0 && selectedSKUPartNos.length === distributor.inventory.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedSKUPartNos(distributor.inventory.map(item => item.partNo));
                            } else {
                              setSelectedSKUPartNos([]);
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5 border-slate-200 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-5">Category</th>
                      <th className="py-3 px-5">Part Code</th>
                      <th className="py-3 px-5">Specification Description</th>
                      <th className="py-3 px-5 text-center">Base Safety Limit</th>
                      <th className="py-3 px-5 text-center">Corrected Opening</th>
                      <th className="py-3 px-5 text-center">Operational Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {distributor.inventory.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/40">
                        <td className="py-3 px-5 text-center w-12">
                          <input 
                            type="checkbox" 
                            checked={selectedSKUPartNos.includes(item.partNo)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSKUPartNos(prev => [...prev, item.partNo]);
                              } else {
                                setSelectedSKUPartNos(prev => prev.filter(p => p !== item.partNo));
                              }
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5 border-slate-200 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-5">
                          <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-mono font-black text-slate-900">{item.partNo}</td>
                        <td className="py-3 px-5 font-semibold text-slate-500 truncate max-w-[200px]" title={item.desc}>{item.desc}</td>
                        <td className="py-3 px-5 text-center">{item.min}</td>
                        <td className="py-3 px-5 text-center">{item.opening}</td>
                        <td className="py-3 px-5">
                          <div className="flex justify-center items-center gap-2">
                            <button 
                              onClick={() => handleStartEdit(idx)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition"
                              title="Edit SKU Properties"
                            >
                              <Edit size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteProduct(idx)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-red-500 transition"
                              title="Delete SKU Entry"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* CUSTOM CONFIRMATION MODAL (Required as iframes block browser native confirm prompts) */}
      {customConfirm && customConfirm.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl flex flex-col space-y-4 animate-scaleDown">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} className="shrink-0" />
              <h3 className="text-xs font-black uppercase tracking-widest">{customConfirm.title}</h3>
            </div>
            
            <p className="text-xs text-slate-600 leading-relaxed font-semibold">
              {customConfirm.message}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setCustomConfirm(null)}
                className="px-4 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition active:scale-95"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={customConfirm.onConfirm}
                className="px-4 py-2 text-[11px] font-black text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md shadow-rose-100 transition active:scale-95"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
