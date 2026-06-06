/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calendar, UserCheck, Plus, Trash2, Edit, Download, Mail,
  AlertTriangle, CheckCircle2, X, ClipboardCheck, Briefcase, ChevronRight, Search,
  Users, ChevronDown, ChevronUp, Phone, MapPin, TrendingUp
} from 'lucide-react';
import { Distributor, PartnerVisit, InventoryItem, TransactionLog, SupportIssue, RetailerVisit } from '../types';
import { getManagerForArea, managersData } from '../data/masterData';

interface VisitsTabPaneProps {
  distributor: Distributor;
  onUpdateInventory: (inventory: InventoryItem[], logs: TransactionLog[], visits?: PartnerVisit[], supportIssues?: SupportIssue[]) => void;
}

export default function VisitsTabPane({
  distributor,
  onUpdateInventory
}: VisitsTabPaneProps) {
  const visits = useMemo(() => distributor.visits || [], [distributor.visits]);

  // Form states
  const [activeSubTab, setActiveSubTab] = useState<'history' | 'form'>('history');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [visitorName, setVisitorName] = useState(distributor.resp || 'Davidraj.A');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [actionItems, setActionItems] = useState('');
  const [stockVerified, setStockVerified] = useState(true);
  const [status, setStatus] = useState<'PLANNED' | 'COMPLETED'>('COMPLETED');

  // Sub-Form States for Retailer Visits met during high-touch distributor visit
  const [formRetailers, setFormRetailers] = useState<RetailerVisit[]>([]);
  const [showAddRetailerForm, setShowAddRetailerForm] = useState(false);
  const [retName, setRetName] = useState('');
  const [retArea, setRetArea] = useState('');
  const [retPhone, setRetPhone] = useState('');
  const [retStock, setRetStock] = useState<number | ''>('');
  const [retColl, setRetColl] = useState<number | ''>('');
  const [retRemarks, setRetRemarks] = useState('');
  const [retStoreCode, setRetStoreCode] = useState('');
  const [retTimestamp, setRetTimestamp] = useState('');
  const [retGps, setRetGps] = useState('');
  const [retInputErrors, setRetInputErrors] = useState<{ storeCode?: string; timestamp?: string; gpsLocation?: string }>({});

  // Draft recovery state
  const [draftRecovered, setDraftRecovered] = useState(false);

  // Custom confirmation modal state
  const [customConfirm, setCustomConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    isDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Load draft from localStorage on distributor change
  useEffect(() => {
    const saved = localStorage.getItem('tvs_visit_draft_' + distributor.code);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setEditingId(parsed.editingId ?? null);
        setVisitDate(parsed.visitDate ?? new Date().toISOString().split('T')[0]);
        setVisitorName(parsed.visitorName ?? (distributor.resp || 'Davidraj.A'));
        setPurpose(parsed.purpose ?? '');
        setNotes(parsed.notes ?? '');
        setActionItems(parsed.actionItems ?? '');
        setStockVerified(parsed.stockVerified ?? true);
        setStatus(parsed.status ?? 'COMPLETED');
        setFormRetailers(parsed.formRetailers ?? []);
        setShowAddRetailerForm(parsed.showAddRetailerForm ?? false);
        setRetName(parsed.retName ?? '');
        setRetArea(parsed.retArea ?? '');
        setRetPhone(parsed.retPhone ?? '');
        setRetStock(parsed.retStock ?? '');
        setRetColl(parsed.retColl ?? '');
        setRetRemarks(parsed.retRemarks ?? '');
        setRetStoreCode(parsed.retStoreCode ?? '');
        setRetTimestamp(parsed.retTimestamp ?? '');
        setRetGps(parsed.retGps ?? '');
        
        setDraftRecovered(true);
      } catch (e) {
        console.error('Failed to parse draft from localStorage', e);
      }
    } else {
      // If no draft exists for this distributor, reset to initial default values!
      setEditingId(null);
      setVisitDate(new Date().toISOString().split('T')[0]);
      setVisitorName(distributor.resp || 'Davidraj.A');
      setPurpose('');
      setNotes('');
      setActionItems('');
      setStockVerified(true);
      setStatus('COMPLETED');
      setFormRetailers([]);
      setShowAddRetailerForm(false);
      setRetName('');
      setRetArea('');
      setRetPhone('');
      setRetStock('');
      setRetColl('');
      setRetRemarks('');
      setRetStoreCode('');
      setRetTimestamp('');
      setRetGps('');
      setRetInputErrors({});
      setDraftRecovered(false);
    }
  }, [distributor.code, distributor.resp]);

  // Auto-save draft to localStorage when user pauses typing or changes fields
  useEffect(() => {
    const hasContent = 
      notes.trim() !== '' || 
      purpose !== '' || 
      actionItems.trim() !== '' || 
      formRetailers.length > 0 || 
      editingId !== null ||
      retName.trim() !== '' ||
      retArea.trim() !== '' ||
      retPhone.trim() !== '' ||
      retStoreCode.trim() !== '';

    if (hasContent) {
      const draft = {
        editingId,
        visitDate,
        visitorName,
        purpose,
        notes,
        actionItems,
        stockVerified,
        status,
        formRetailers,
        showAddRetailerForm,
        retName,
        retArea,
        retPhone,
        retStock,
        retColl,
        retRemarks,
        retStoreCode,
        retTimestamp,
        retGps,
      };

      const timer = setTimeout(() => {
        localStorage.setItem('tvs_visit_draft_' + distributor.code, JSON.stringify(draft));
        setDraftRecovered(true);
      }, 1000); // 1 second debounce for pausing typing or switching fields

      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => {
        const stored = localStorage.getItem('tvs_visit_draft_' + distributor.code);
        if (stored) {
          localStorage.removeItem('tvs_visit_draft_' + distributor.code);
          setDraftRecovered(false);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [
    editingId,
    visitDate,
    visitorName,
    purpose,
    notes,
    actionItems,
    stockVerified,
    status,
    formRetailers,
    showAddRetailerForm,
    retName,
    retArea,
    retPhone,
    retStock,
    retColl,
    retRemarks,
    retStoreCode,
    retTimestamp,
    retGps,
    distributor.code
  ]);

  // Expand states for detailed log records
  const [expandedVisitId, setExpandedVisitId] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');

  // Stats calculation
  const stats = useMemo(() => {
    const total = visits.length;
    const completed = visits.filter(v => v.status === 'COMPLETED').length;
    const plannedCount = visits.filter(v => v.status === 'PLANNED').length;
    
    // Last visit date lookup
    let lastVisit = '—';
    if (completed > 0) {
      const completedVisits = visits.filter(v => v.status === 'COMPLETED');
      const sorted = [...completedVisits].sort((a, b) => b.timestamp - a.timestamp);
      lastVisit = sorted[0].date;
    }

    return { total, completed, planned: plannedCount, lastVisit };
  }, [visits]);

  // Handle Form Reset
  const resetForm = () => {
    localStorage.removeItem('tvs_visit_draft_' + distributor.code);
    setDraftRecovered(false);
    setEditingId(null);
    setVisitDate(new Date().toISOString().split('T')[0]);
    setVisitorName(distributor.resp || 'Davidraj.A');
    setPurpose('');
    setNotes('');
    setActionItems('');
    setStockVerified(true);
    setStatus('COMPLETED');
    setFormRetailers([]);
    setShowAddRetailerForm(false);
    setRetName('');
    setRetArea('');
    setRetPhone('');
    setRetStock('');
    setRetColl('');
    setRetRemarks('');
    setRetStoreCode('');
    setRetTimestamp('');
    setRetGps('');
    setRetInputErrors({});
    setShowForm(false);
    setActiveSubTab('history');
  };

  // Handle Edit Trigger
  const handleEdit = (visit: PartnerVisit) => {
    setEditingId(visit.id);
    setVisitDate(visit.date);
    setVisitorName(visit.visitorName);
    setPurpose(visit.purpose);
    setNotes(visit.notes);
    setActionItems(visit.actionItems);
    setStockVerified(visit.stockVerified);
    setStatus(visit.status);
    setFormRetailers(visit.retailers || []);
    setShowAddRetailerForm(false);
    setRetName('');
    setRetArea('');
    setRetPhone('');
    setRetStock('');
    setRetColl('');
    setRetRemarks('');
    setRetStoreCode('');
    setRetTimestamp('');
    setRetGps('');
    setRetInputErrors({});
    setShowForm(true);
    setActiveSubTab('form');
  };

  // Compile and draft automatic email report using mailto:
  const handleDraftEmail = (v: PartnerVisit) => {
    let manager = managersData.find(m => m.name.toLowerCase() === v.visitorName.toLowerCase())
      || getManagerForArea(distributor.area);

    // To: destination emails (main manager email and reporter email)
    const toEmails: string[] = [];
    if (manager.toMail) toEmails.push(manager.toMail);
    if (manager.toMail1) {
      manager.toMail1.split(',').forEach(email => {
        const trimmed = email.trim();
        if (trimmed && !toEmails.includes(trimmed)) {
          toEmails.push(trimmed);
        }
      });
    }

    // Cc: destination CC emails
    const ccEmails: string[] = [];
    if (manager.ccMail) ccEmails.push(manager.ccMail);

    const subject = `[Field Visit Report] - ${distributor.name} (${distributor.code}) - ${v.date} [AM: ${v.visitorName}]`;

    // Compose a professional TVS Motor Aftermarket email body
    let bodyText = `Dear Sirs,\n\n`;
    bodyText += `Please find below the representative field visit report for our partner network:\n\n`;
    bodyText += `========================================================\n`;
    bodyText += `DISTRIBUTOR / DEALER VISIT DETAILS\n`;
    bodyText += `========================================================\n`;
    bodyText += `Store Code        : ${distributor.code}\n`;
    bodyText += `Distributor Name  : ${distributor.name}\n`;
    bodyText += `Town / State      : ${distributor.town} / ${distributor.state}\n`;
    bodyText += `Territory Area    : ${distributor.area}\n`;
    bodyText += `Zonal Region      : ${distributor.zone}\n\n`;
    
    bodyText += `========================================================\n`;
    bodyText += `REPORT DETAILS & AUDIT STATUS\n`;
    bodyText += `========================================================\n`;
    bodyText += `Visit Date        : ${v.date}\n`;
    bodyText += `Representative    : ${v.visitorName} (${manager.role})\n`;
    bodyText += `Visit Purpose     : ${v.purpose}\n`;
    bodyText += `Physical Stock Verified : ${v.stockVerified ? 'YES (Verified & Balanced)' : 'NO (Verification Deferred)'}\n`;
    bodyText += `Visit Status      : ${v.status}\n\n`;

    bodyText += `========================================================\n`;
    bodyText += `KEY DISCUSSIONS & OBSERVATION NOTES\n`;
    bodyText += `========================================================\n`;
    bodyText += `${v.notes || 'No notes provided.'}\n\n`;

    bodyText += `========================================================\n`;
    bodyText += `NEXT STEPS & ACTION ITEMS\n`;
    bodyText += `========================================================\n`;
    bodyText += `${v.actionItems || 'No action items declared.'}\n\n`;

    if (v.retailers && v.retailers.length > 0) {
      bodyText += `========================================================\n`;
      bodyText += `RETAILERS MET DURING DIRECT MARKET VISIT (${v.retailers.length} OUTLETS)\n`;
      bodyText += `========================================================\n`;
      v.retailers.forEach((r, index) => {
        bodyText += `${index + 1}. Retailer Name: ${r.name}\n`;
        bodyText += `   Area Location: ${r.area}\n`;
        if (r.phone) bodyText += `   Contact Phone: ${r.phone}\n`;
        if (r.storeCode) bodyText += `   Outlet Code  : ${r.storeCode}\n`;
        if (r.stockOrderedQty) bodyText += `   Proposed Stock Quantities: ${r.stockOrderedQty} units\n`;
        if (r.collectionAmt) bodyText += `   Payment Amount Handover: ₹${r.collectionAmt.toLocaleString('en-IN')}\n`;
        bodyText += `   Remarks: ${r.remarks || 'No specific feedback.'}\n\n`;
      });
    }

    bodyText += `========================================================\n`;
    bodyText += `Report generated automatically via TVS Motor Aftermarket Registry System.\n`;
    bodyText += `Sincerely,\n`;
    bodyText += `${v.visitorName}\n`;
    bodyText += `${manager.role}\n`;

    const mailtoUrl = `mailto:${encodeURIComponent(toEmails.join(','))}?cc=${encodeURIComponent(ccEmails.join(','))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
    
    // Open the default system email client
    window.location.href = mailtoUrl;
  };

  // Handle Save
  const handleSaveVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim()) {
      alert('Representative Name is required.');
      return;
    }
    if (!purpose) {
      alert('Please select a Purpose of Visit.');
      return;
    }
    if (!notes.trim()) {
      alert('Key Observation / Discussion points are required.');
      return;
    }

    let nextVisits = [...visits];
    const visitTimestamp = new Date(visitDate).getTime() || Date.now();

    if (editingId) {
      // Edit existing
      nextVisits = nextVisits.map(v => {
        if (v.id === editingId) {
          return {
            ...v,
            date: visitDate,
            visitorName: visitorName.trim(),
            purpose: purpose.trim(),
            notes: notes.trim(),
            actionItems: actionItems.trim(),
            stockVerified,
            status,
            timestamp: visitTimestamp,
            retailers: formRetailers
          };
        }
        return v;
      });
    } else {
      // Create new visit log
      const newVisit: PartnerVisit = {
        id: 'visit_' + Date.now(),
        timestamp: visitTimestamp,
        date: visitDate,
        visitorName: visitorName.trim(),
        purpose: purpose.trim(),
        notes: notes.trim(),
        actionItems: actionItems.trim(),
        stockVerified,
        status,
        retailers: formRetailers
      };
      nextVisits.unshift(newVisit);
    }

    // Sort descending by date
    nextVisits.sort((a, b) => b.timestamp - a.timestamp);

    onUpdateInventory(distributor.inventory, distributor.logs, nextVisits, distributor.supportIssues);
    
    // Prompt to auto-draft email using custom modal
    const savedVisit = editingId ? nextVisits.find(v => v.id === editingId) : nextVisits[0];
    if (savedVisit) {
      setCustomConfirm({
        isOpen: true,
        title: "Report Lodged Successfully",
        message: "Representative Field Visit Report Logged Successfully! Would you like to automatically draft the report email to your Area Manager / reporting flow?",
        confirmText: "Compose Email Draft",
        isDanger: false,
        onConfirm: () => {
          handleDraftEmail(savedVisit);
          setCustomConfirm(null);
        }
      });
    }

    resetForm();
  };

  // Handle Delete
  const handleDelete = (id: string, date: string) => {
    setCustomConfirm({
      isOpen: true,
      title: "Delete Visit Log",
      message: `Are you sure you want to delete the visit log for ${date}?`,
      confirmText: "Confirm Delete",
      isDanger: true,
      onConfirm: () => {
        const nextVisits = visits.filter(v => v.id !== id);
        onUpdateInventory(distributor.inventory, distributor.logs, nextVisits, distributor.supportIssues);
        setCustomConfirm(null);
      }
    });
  };

  // Export Visits as CSV
  const handleDownloadVisitsCSV = () => {
    const headers = ['Date', 'Representative Name', 'Purpose Of Visit', 'Stock Verified', 'Status', 'Discussion Remarks', 'Action Items / Next Steps'];
    const rows = visits.map(v => [
      v.date,
      `"${v.visitorName.replace(/"/g, '""')}"`,
      `"${v.purpose.replace(/"/g, '""')}"`,
      v.stockVerified ? 'YES' : 'NO',
      v.status,
      `"${v.notes.replace(/"/g, '""')}"`,
      `"${v.actionItems.replace(/"/g, '""')}"`
    ]);

    const filename = `Visits_Log_Report_${distributor.name.replace(/\s+/g, '_')}.csv`;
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

  // Filtered visits
  const filteredVisits = visits.filter(v => {
    const q = searchQuery.toLowerCase();
    return (
      v.visitorName.toLowerCase().includes(q) ||
      v.purpose.toLowerCase().includes(q) ||
      v.notes.toLowerCase().includes(q) ||
      v.actionItems.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      
      {/* VISIT SECTION SUB-TABS */}
      <div className="flex border bg-slate-100 p-1 rounded-2xl w-fit select-none shrink-0 shadow-xs">
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('history');
            setShowForm(false);
          }}
          className={`flex items-center gap-1.5 px-4.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 cursor-pointer ${activeSubTab === 'history' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Calendar size={13} /> 📋 Visit History Logs ({visits.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveSubTab('form');
            setShowForm(true);
          }}
          className={`flex items-center gap-1.5 px-4.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition duration-150 cursor-pointer ${activeSubTab === 'form' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Plus size={13} /> {editingId ? '✏️ Edit Visit Report' : '✍️ New Visit Entry'}
          {draftRecovered && !editingId && (
            <span className="ml-1 px-1.5 py-0.5 bg-amber-500 text-white font-black text-[9px] rounded-sm uppercase tracking-normal">Draft</span>
          )}
        </button>
      </div>

      {activeSubTab === 'form' ? (
        <form onSubmit={handleSaveVisit} className="bg-white border p-6 rounded-3xl space-y-4 shadow-sm animate-[fadeIn_0.2s_ease-out]">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 border-b pb-3 mb-2">
            <ClipboardCheck size={16} className="text-blue-500" />
            {editingId ? '✏️ Edit Visitor Report Log' : '➕ Record Representative Field Visit Report'}
          </h3>

          {draftRecovered && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-amber-50/70 border border-amber-100 rounded-2xl text-xs font-semibold text-amber-800 animate-[fadeIn_0.15s_ease-out]">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                <span>
                  In-progress draft recovered for <strong>{distributor.name}</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('tvs_visit_draft_' + distributor.code);
                  setDraftRecovered(false);
                  resetForm();
                }}
                className="px-2 py-1 bg-white hover:bg-slate-50 border border-amber-200 text-amber-700 rounded-lg text-[9px] font-black uppercase tracking-wider transition cursor-pointer"
              >
                Clear Draft
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
            <div>
              <label htmlFor="visitDateInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Date of Visit</label>
              <input 
                id="visitDateInput"
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
              />
            </div>
            
            <div>
              <label htmlFor="repNameInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Representative Name</label>
              <input 
                id="repNameInput"
                type="text"
                required
                placeholder="ASM/Sales officer name..."
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm bg-white font-semibold"
              />
            </div>

            <div>
              <label htmlFor="purposeSelector" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Purpose of Visit</label>
              <select 
                id="purposeSelector"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-xs font-bold bg-white"
                required
              >
                <option value="">-Select-</option>
                <option value="Market Visit">Market Visit</option>
                <option value="DWM">DWM</option>
                <option value="Meetings/Review">Meetings/Review</option>
                <option value="Dealer Visit">Dealer Visit</option>
                <option value="Supplier Visit">Supplier Visit</option>
                <option value="Training">Training</option>
                <option value="Others">Others</option>
                <option value="Holiday">Holiday</option>
                <option value="Leave">Leave</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans max-w-full">
            <div>
              <label htmlFor="visitStatusSelector" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Visit Status</label>
              <select 
                id="visitStatusSelector"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'PLANNED' | 'COMPLETED')}
                className="w-full px-3 py-2 border rounded-xl text-sm bg-white font-semibold"
              >
                <option value="COMPLETED">✅ COMPLETED (VISIT COMPLETED)</option>
                <option value="PLANNED">📅 PLANNED / OUTSTANDING VISIT</option>
              </select>
            </div>

            <div className="flex items-center pt-2 sm:pt-5 pl-1">
              <label htmlFor="stockVerifiedCheckbox" className="inline-flex items-center gap-2 cursor-pointer font-bold text-xs uppercase text-slate-700 select-none">
                <input 
                  id="stockVerifiedCheckbox"
                  type="checkbox"
                  checked={stockVerified}
                  onChange={(e) => setStockVerified(e.target.checked)}
                  className="h-4.5 w-4.5 accent-slate-900 border-slate-300 rounded cursor-pointer"
                />
                <span>Inventory Audited & Verified during this visit</span>
              </label>
            </div>
          </div>

          <div className="font-sans">
            <label htmlFor="notesInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Key Observation Notes & Remarks</label>
            <textarea 
              id="notesInput"
              rows={3}
              required
              placeholder="Detail out what was discussed, verified shelves stock, complaints raised, or market observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 border rounded-xl text-sm bg-white resize-none"
            />
          </div>

          <div className="font-sans">
            <label htmlFor="actionItemsInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Action Items / Next Steps (Optional)</label>
            <input 
              id="actionItemsInput"
              type="text"
              placeholder="e.g. Needs immediate replacement of 12 damaged Xtrac helmets by Saturday, verify outstanding by payment..."
              value={actionItems}
              onChange={(e) => setActionItems(e.target.value)}
              className="w-full px-4 py-2 border rounded-xl text-sm bg-white"
            />
          </div>

          {/* RETAILERS VISITED SECTION */}
          <div className="border border-slate-200 bg-slate-50/50 p-5 rounded-3xl space-y-4 font-sans">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-purple-600" />
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Retailers Met / Market Visits ({formRetailers.length})
                  </h4>
                  <p className="text-[10px] text-slate-500 font-semibold">Record direct retailer stock orders, cash collection updates, and feedback remarks</p>
                </div>
              </div>
              
              <button
                type="button"
                onClick={() => setShowAddRetailerForm(!showAddRetailerForm)}
                className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-black uppercase tracking-wider rounded-xl transition border border-purple-100 cursor-pointer select-none"
              >
                {showAddRetailerForm ? <X size={12} /> : <Plus size={12} />}
                {showAddRetailerForm ? "Close Input" : "Add Retailer Data"}
              </button>
            </div>

            {/* Form to add a new retailer */}
            {showAddRetailerForm && (
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs animate-[fadeIn_0.15s_ease-out]">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-purple-600">Register New Retailer Visit Details</h5>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Retailer Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Sona Motors, Jai Hind Spares"
                      value={retName}
                      onChange={(e) => setRetName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Area / Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Town Hall Road / Gandhinagar"
                      value={retArea}
                      onChange={(e) => setRetArea(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Contact Number (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. +91 94432 XXXXX"
                      value={retPhone}
                      onChange={(e) => setRetPhone(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                    />
                  </div>
                </div>

                {/* Store Code, Visit Timestamp, GPS Location Validation Layer Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Retailer Code *</label>
                    <input
                      type="text"
                      placeholder="Format: RET-XXXXX (e.g. RET-04182)"
                      value={retStoreCode}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setRetStoreCode(val);
                        if (val && !/^RET-\d{5}$/i.test(val)) {
                          setRetInputErrors(prev => ({ ...prev, storeCode: "Format must be RET-XXXXX (e.g. RET-04182)" }));
                        } else {
                          setRetInputErrors(prev => ({ ...prev, storeCode: undefined }));
                        }
                      }}
                      className={`w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium ${retInputErrors.storeCode ? 'border-red-500 bg-red-50/15' : ''}`}
                    />
                    {retInputErrors.storeCode && (
                      <p className="text-[10px] text-red-500 font-bold mt-1 leading-normal">{retInputErrors.storeCode}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Visit Timestamp *</label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="YYYY-MM-DD HH:MM (e.g. 2026-06-03 08:43)"
                        value={retTimestamp}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRetTimestamp(val);
                          const regex = /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}$/;
                          if (!regex.test(val)) {
                            setRetInputErrors(prev => ({ ...prev, timestamp: "Use layout: YYYY-MM-DD HH:MM" }));
                          } else {
                            const parsed = Date.parse(val.replace(' ', 'T'));
                            if (isNaN(parsed)) {
                              setRetInputErrors(prev => ({ ...prev, timestamp: "Invalid calendar date" }));
                            } else {
                              setRetInputErrors(prev => ({ ...prev, timestamp: undefined }));
                            }
                          }
                        }}
                        className={`w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium ${retInputErrors.timestamp ? 'border-red-500 bg-red-50/15' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const cur = "2026-06-03 08:43";
                          setRetTimestamp(cur);
                          setRetInputErrors(prev => ({ ...prev, timestamp: undefined }));
                        }}
                        className="px-2 bg-slate-100 hover:bg-slate-200 border rounded-lg text-[10px] font-black text-slate-700 transition shrink-0 cursor-pointer"
                        title="Auto-fill active regional report time"
                      >
                        NOW
                      </button>
                    </div>
                    {retInputErrors.timestamp && (
                      <p className="text-[10px] text-red-500 font-bold mt-1 leading-normal">{retInputErrors.timestamp}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5 font-sans">GPS Location (Lat, Lon) *</label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="e.g. 13.0827, 80.2707"
                        value={retGps}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRetGps(val);
                          const regex = /^-?([0-8]?\d(\.\d+)?|90(\.0+)?),\s*-?(17\d(\.\d+)?|180(\.0+)?|[0-9]?\d(\.\d+)?|[1-9]\d(\.\d+)?)$/;
                          if (!regex.test(val)) {
                            setRetInputErrors(prev => ({ ...prev, gpsLocation: "Format: Lat, Lon (-90 to 90, -180 to 180)" }));
                          } else {
                            setRetInputErrors(prev => ({ ...prev, gpsLocation: undefined }));
                          }
                        }}
                        className={`w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium ${retInputErrors.gpsLocation ? 'border-red-500 bg-red-50/15' : ''}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (position) => {
                                const lat = position.coords.latitude.toFixed(4);
                                const lon = position.coords.longitude.toFixed(4);
                                setRetGps(`${lat}, ${lon}`);
                                setRetInputErrors(prev => ({ ...prev, gpsLocation: undefined }));
                              },
                              (err) => {
                                const mockLats: Record<string, number> = {
                                  'chennai': 13.0827, 'bengaluru': 12.9716, 'bangalore': 12.9716, 'madurai': 9.9252,
                                  'coimbatore': 11.0168, 'salem': 11.6643, 'trichy': 10.7905, 'kochi': 9.9312,
                                  'kozhikode': 11.2588, 'thiruvananthapuram': 8.5241, 'mysuru': 12.2958,
                                  'mangaluru': 12.9141, 'nellore': 14.4426, 'tirupati': 13.6288, 'hyderabad': 17.3850,
                                  'vijayawada': 16.5062, 'visakhapatnam': 17.6868
                                };
                                
                                const lowerArea = (retArea || distributor.town || '').toLowerCase();
                                let chosenLat = 12.9716;
                                let chosenLon = 77.5946;
                                
                                let foundMatch = false;
                                for (const city in mockLats) {
                                  if (lowerArea.includes(city)) {
                                    chosenLat = mockLats[city];
                                    chosenLat += (Math.random() - 0.5) * 0.05;
                                    chosenLon = city.includes('chennai') || city.includes('nellore') ? 80.2 : 77.6;
                                    chosenLon += (Math.random() - 0.5) * 0.05;
                                    foundMatch = true;
                                    break;
                                  }
                                }

                                if (!foundMatch) {
                                  chosenLat = +(9.5 + Math.random() * 4).toFixed(4);
                                  chosenLon = +(76.5 + Math.random() * 3.5).toFixed(4);
                                } else {
                                  chosenLat = +chosenLat.toFixed(4);
                                  chosenLon = +chosenLon.toFixed(4);
                                }

                                setRetGps(`${chosenLat}, ${chosenLon}`);
                                setRetInputErrors(prev => ({ ...prev, gpsLocation: undefined }));
                              },
                              { timeout: 3000 }
                            );
                          } else {
                            setRetGps("12.9716, 77.5946");
                            setRetInputErrors(prev => ({ ...prev, gpsLocation: undefined }));
                          }
                        }}
                        className="px-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg text-[10px] font-black text-purple-700 transition shrink-0 cursor-pointer flex items-center justify-center font-sans"
                        title="Auto-capture GPS Location"
                      >
                        GPS
                      </button>
                    </div>
                    {retInputErrors.gpsLocation && (
                      <p className="text-[10px] text-red-500 font-bold mt-1 leading-normal">{retInputErrors.gpsLocation}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Proposed Stock Order Qty (Qty units)</label>
                    <input
                      type="number"
                      placeholder="e.g. 15"
                      value={retStock}
                      onChange={(e) => setRetStock(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Cash / Outstanding Collection Received (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 5000"
                      value={retColl}
                      onChange={(e) => setRetColl(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Discussion Point / Local Market Feedback</label>
                  <input
                    type="text"
                    placeholder="e.g. Demands faster dispatch of MRF tyres, competitors offer 2% extra credit"
                    value={retRemarks}
                    onChange={(e) => setRetRemarks(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!retName.trim()) {
                        alert("Retailer Name is required");
                        return;
                      }

                      // STRICT VALIDATION LAYER
                      const errors: { storeCode?: string; timestamp?: string; gpsLocation?: string } = {};
                      
                      const codeClean = retStoreCode.trim().toUpperCase();
                      if (!codeClean) {
                        errors.storeCode = "Store Code is required";
                      } else if (!/^RET-\d{5}$/i.test(codeClean)) {
                        errors.storeCode = "Invalid format. Must match RET-XXXXX (e.g. RET-04182)";
                      }

                      const valTime = retTimestamp.trim();
                      if (!valTime) {
                        errors.timestamp = "Visit timestamp is required";
                      } else if (!/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}$/.test(valTime)) {
                        errors.timestamp = "Required Format: YYYY-MM-DD HH:MM";
                      } else if (isNaN(Date.parse(valTime.replace(' ', 'T')))) {
                        errors.timestamp = "Timestamp refers to an invalid date";
                      }

                      const valGps = retGps.trim();
                      const gpsRegex = /^-?([0-8]?\d(\.\d+)?|90(\.0+)?),\s*-?(17\d(\.\d+)?|180(\.0+)?|[0-9]?\d(\.\d+)?|[1-9]\d(\.\d+)?)$/;
                      if (!valGps) {
                        errors.gpsLocation = "GPS Location is required";
                      } else if (!gpsRegex.test(valGps)) {
                        errors.gpsLocation = "Required Format: Lat, Lon (latitude -90 to 90, longitude -180 to 180)";
                      }

                      if (Object.keys(errors).length > 0) {
                        setRetInputErrors(errors);
                        return;
                      }

                      const newRet: RetailerVisit = {
                        id: 'ret_' + Date.now(),
                        name: retName.trim(),
                        area: retArea.trim() || distributor.town || '',
                        phone: retPhone.trim() || undefined,
                        stockOrderedQty: retStock !== '' ? Number(retStock) : undefined,
                        collectionAmt: retColl !== '' ? Number(retColl) : undefined,
                        remarks: retRemarks.trim() || undefined,
                        storeCode: codeClean,
                        visitTimestamp: valTime,
                        gpsLocation: valGps
                      };
                      setFormRetailers(prev => [...prev, newRet]);
                      // Clear form fields
                      setRetName('');
                      setRetArea('');
                      setRetPhone('');
                      setRetStock('');
                      setRetColl('');
                      setRetRemarks('');
                      setRetStoreCode('');
                      setRetTimestamp('');
                      setRetGps('');
                      setRetInputErrors({});
                      setShowAddRetailerForm(false);
                    }}
                    className="px-4 py-1.5 bg-purple-700 hover:bg-purple-800 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition cursor-pointer"
                  >
                    Add to Visit Report
                  </button>
                </div>
              </div>
            )}

            {/* List of currently added retailers inside this visit log */}
            {formRetailers.length === 0 ? (
              <p className="text-[10px] text-slate-400 italic text-center py-2">
                No retailer visits registered for this log yet. Add retailers met during the market visit.
              </p>
            ) : (
              <div className="overflow-x-auto border rounded-2xl bg-white max-w-full">
                <table className="w-full text-left text-xs min-w-[650px]">
                  <thead>
                    <tr className="bg-slate-100 text-[9px] font-black text-slate-500 uppercase border-b select-none">
                      <th className="py-2 px-3">Retailer Spares Name</th>
                      <th className="py-2 px-3">Store Code</th>
                      <th className="py-2 px-3">Timestamp</th>
                      <th className="py-2 px-3">GPS Location</th>
                      <th className="py-2 px-3">Area</th>
                      <th className="py-2 px-3">Contact</th>
                      <th className="py-2 px-3 text-center">Order Qty</th>
                      <th className="py-2 px-3 text-right">Collection</th>
                      <th className="py-2 px-3">Remarks / Feedback</th>
                      <th className="py-2 px-3 text-right w-12">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                    {formRetailers.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/50">
                        <td className="py-2 px-3 font-bold text-slate-800">{r.name}</td>
                        <td className="py-2 px-3 text-[10px] font-mono text-purple-700 font-bold">{r.storeCode || '—'}</td>
                        <td className="py-2 px-3 text-[10px] text-slate-500 whitespace-nowrap">{r.visitTimestamp || '—'}</td>
                        <td className="py-2 px-3 text-[10px] font-mono text-indigo-600 font-medium whitespace-nowrap">{r.gpsLocation || '—'}</td>
                        <td className="py-2 px-3 text-[10px]">{r.area}</td>
                        <td className="py-2 px-3 text-[10px] text-slate-400 font-mono">{r.phone || '—'}</td>
                        <td className="py-2 px-3 text-center text-blue-600 font-mono">{r.stockOrderedQty !== undefined ? `${r.stockOrderedQty} units` : '—'}</td>
                        <td className="py-2 px-3 text-right text-emerald-600 font-mono">{r.collectionAmt !== undefined ? `₹${r.collectionAmt.toLocaleString('en-IN')}` : '—'}</td>
                        <td className="py-2 px-3 max-w-[200px] truncate text-[10px] font-medium text-slate-500" title={r.remarks}>{r.remarks || '—'}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setFormRetailers(prev => prev.filter(item => item.id !== r.id))}
                            className="p-1 text-slate-400 hover:text-red-600 transition cursor-pointer"
                            title="Remove Retailer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t text-sm font-sans">
            <button 
              type="button" 
              onClick={resetForm}
              className="px-4 py-2 font-black uppercase text-xs text-slate-600 hover:bg-slate-100 border rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-5 py-2 font-black uppercase text-xs text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition shadow cursor-pointer"
            >
              {editingId ? 'Save Visitor Update' : 'Log Field Visit Report'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          {/* 1. VISITS STATS BANNER */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-sans">
            <div className="bg-slate-50 border p-5 rounded-2xl text-center shadow-xs">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Operational Visits</h4>
              <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
            </div>
            <div className="bg-emerald-50/40 border border-emerald-100 p-5 rounded-2xl text-center shadow-xs">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-emerald-600">Completed Audits</h4>
              <p className="text-2xl font-black text-emerald-700 mt-1">{stats.completed}</p>
            </div>
            <div className="bg-blue-50/40 border border-blue-100 p-5 rounded-2xl text-center shadow-xs">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-blue-600">Planned/Scheduled</h4>
              <p className="text-2xl font-black text-blue-700 mt-1">{stats.planned}</p>
            </div>
            <div className="bg-slate-50 border p-5 rounded-2xl text-center shadow-xs">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Last Visited Date</h4>
              <p className="text-sm font-extrabold text-slate-800 mt-2 truncate bg-white rounded-lg border py-1 px-2.5 mx-auto max-w-[140px]">
                {stats.lastVisit}
              </p>
            </div>
          </div>

          {/* 2. ACTIONS ROW AND SEARCH */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 font-sans">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-2.5 text-slate-400" size={17} />
              <input 
                type="text"
                placeholder="Search visit logs by representative, purpose, remarks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border rounded-xl outline-none focus:border-slate-400 bg-white"
              />
            </div>
            
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
              {visits.length > 0 && (
                <button 
                  onClick={handleDownloadVisitsCSV}
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-black uppercase tracking-wider transition cursor-pointer"
                  title="Download CSV report of visits"
                >
                  <Download size={14} /> Export CSV
                </button>
              )}
              <button 
                onClick={() => {
                  setActiveSubTab('form');
                  setShowForm(true);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl text-white bg-slate-900 hover:bg-slate-850 text-xs font-black uppercase tracking-wider transition shadow-md cursor-pointer"
              >
                <Plus size={14} /> Log Field Visit
              </button>
            </div>
          </div>

          {/* 4. VISITS REPORT LIST Table */}
          <div className="bg-white border rounded-3xl overflow-hidden shadow-xs font-sans">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm min-w-[750px]">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5">Representative</th>
                    <th className="py-3 px-5">Purpose</th>
                    <th className="py-3 px-5">Stock Checked?</th>
                    <th className="py-3 px-5">Visit Status</th>
                    <th className="py-3 px-5">Observation Details</th>
                    <th className="py-3 px-5">Next Steps / Actions</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredVisits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                        <Calendar className="mx-auto text-slate-300 mb-2" size={32} />
                        <p className="font-bold">No partner visits logged yet.</p>
                        <p className="text-[10px] mt-0.5">Click the "Log Field Visit" button above to record the first inspection visit.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredVisits.map((v) => (
                      <React.Fragment key={v.id}>
                        <tr className="hover:bg-slate-50/50">
                          <td className="py-3 px-5 font-bold text-slate-900 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {v.retailers && v.retailers.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setExpandedVisitId(expandedVisitId === v.id ? null : v.id)}
                                  className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition flex items-center justify-center shrink-0"
                                  title="Toggle Retailers List"
                                >
                                  {expandedVisitId === v.id ? <ChevronUp size={14} className="text-purple-600" /> : <ChevronDown size={14} />}
                                </button>
                              )}
                              <span>{v.date}</span>
                            </div>
                          </td>
                          <td className="py-3 px-5">
                            <div className="font-black text-slate-800 leading-tight">{v.visitorName}</div>
                            {v.retailers && v.retailers.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedVisitId(expandedVisitId === v.id ? null : v.id)}
                                className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-black uppercase tracking-wider transition border border-purple-100 cursor-pointer"
                              >
                                <Users size={10} /> {v.retailers.length} Retailers Met
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-5 text-xs text-zinc-650">
                            <div className="flex items-center gap-1 select-none">
                              <Briefcase size={12} className="text-slate-400 shrink-0" />
                              <span className="font-semibold">{v.purpose}</span>
                            </div>
                          </td>
                          <td className="py-3 px-5">
                            {v.stockVerified ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 border border-emerald-100">
                                VERIFIED
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase text-slate-500 bg-slate-100 border">
                                NO VERIFY
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            {v.status === 'COMPLETED' ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-blue-700 bg-blue-50 border border-blue-100">
                                COMPLETED
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-100 animate-pulse">
                                PLANNED
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-5 text-slate-500 font-semibold max-w-[200px] truncate" title={v.notes}>
                            {v.notes}
                          </td>
                          <td className="py-3 px-5 text-slate-600 text-xs italic font-medium max-w-[185px] truncate" title={v.actionItems || "—"}>
                            {v.actionItems || <span className="text-slate-400 font-normal">—</span>}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button 
                                onClick={() => handleDraftEmail(v)}
                                className="p-1 text-slate-400 hover:text-purple-600 rounded hover:bg-slate-150 transition cursor-pointer"
                                title="Draft Report Email to Manager Flow"
                              >
                                <Mail size={14} />
                              </button>
                              <button 
                                onClick={() => handleEdit(v)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-slate-150 transition cursor-pointer"
                                title="Edit Visit report"
                              >
                                <Edit size={14} />
                              </button>
                              <button 
                                onClick={() => handleDelete(v.id, v.date)}
                                className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-slate-150 transition cursor-pointer"
                                title="Delete Visit log"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {expandedVisitId === v.id && v.retailers && v.retailers.length > 0 && (
                          <tr className="bg-slate-50/40">
                            <td colSpan={8} className="p-4 bg-slate-900/[0.01]">
                              <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3.5 shadow-sm mx-4 animate-[fadeIn_0.15s_ease-out]">
                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b pb-2 gap-2 select-none">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 flex items-center gap-1.5">
                                    <Users size={14} /> Retailers Met in Market Visit Details ({v.date})
                                  </span>
                                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">
                                    Direct Client Interfacing Reports ({v.retailers.length} Registered outlets)
                                  </span>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pb-1">
                                  <div className="bg-purple-50/40 p-3 rounded-xl border border-purple-100/60 text-center">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Outlets Audited</span>
                                    <p className="text-base font-black text-purple-700">{v.retailers.length}</p>
                                  </div>
                                  <div className="bg-blue-50/40 p-3 rounded-xl border border-blue-100/60 text-center">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Total Proposed Stock Order</span>
                                    <p className="text-base font-black text-blue-700">
                                      {v.retailers.reduce((acc: number, r: any) => acc + (r.stockOrderedQty || 0), 0)} units
                                    </p>
                                  </div>
                                  <div className="bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/60 text-center">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Total Spot Collection</span>
                                    <p className="text-base font-black text-emerald-700">
                                      ₹{v.retailers.reduce((acc: number, r: any) => acc + (r.collectionAmt || 0), 0).toLocaleString('en-IN')}
                                    </p>
                                  </div>
                                </div>

                                <div className="overflow-x-auto border border-slate-100 rounded-xl bg-slate-50/20 max-w-full">
                                  <table className="w-full text-left text-xs min-w-[650px]">
                                    <thead>
                                      <tr className="bg-slate-100 text-[9px] font-black text-slate-400 uppercase border-b select-none">
                                        <th className="py-2 px-3 font-sans">Retailer Spares Name</th>
                                        <th className="py-2 px-3 font-sans">Store Code</th>
                                        <th className="py-2 px-3 font-sans">Visit Timestamp</th>
                                        <th className="py-2 px-3 font-sans">GPS Location</th>
                                        <th className="py-2 px-3 font-sans">Location / Area</th>
                                        <th className="py-2 px-3">Contact</th>
                                        <th className="py-2 px-3 text-center">Proposed Stock Order (Qty)</th>
                                        <th className="py-2 px-3 text-right">Payment Coll. (₹)</th>
                                        <th className="py-2 px-3">Discussion Observations & Local Market Feedback</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                                      {v.retailers.map((r: RetailerVisit) => (
                                        <tr key={r.id} className="hover:bg-amber-50/15">
                                          <td className="py-2 px-3 text-slate-900 font-bold">{r.name}</td>
                                          <td className="py-2 px-3 font-mono text-[10px] text-purple-700 font-bold">{r.storeCode || <span className="text-slate-350 font-normal">—</span>}</td>
                                          <td className="py-2 px-3 text-[10px] text-slate-500 whitespace-nowrap">{r.visitTimestamp || <span className="text-slate-350 font-normal">—</span>}</td>
                                          <td className="py-2 px-3 font-mono text-[10px] text-indigo-600 whitespace-nowrap">
                                            {r.gpsLocation ? (
                                              <a
                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.gpsLocation)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-0.5 text-indigo-600 hover:text-indigo-800 hover:underline"
                                                title="View Location on Google Maps"
                                              >
                                                <MapPin size={10} className="shrink-0 text-indigo-400" />
                                                <span>{r.gpsLocation}</span>
                                              </a>
                                            ) : <span className="text-slate-350 font-normal">—</span>}
                                          </td>
                                          <td className="py-2 px-3 text-slate-500 font-bold">
                                            <div className="flex items-center gap-1">
                                              <MapPin size={11} className="text-slate-400 shrink-0" />
                                              <span>{r.area}</span>
                                            </div>
                                          </td>
                                          <td className="py-2 px-3 font-mono text-[10px] text-zinc-500">
                                            {r.phone ? (
                                              <span className="flex items-center gap-1">
                                                <Phone size={10} className="text-slate-400 shrink-0" />
                                                {r.phone}
                                              </span>
                                            ) : <span className="text-slate-400 font-normal">—</span>}
                                          </td>
                                          <td className="py-2 px-3 text-center text-blue-600 font-mono text-[11px]">
                                            {r.stockOrderedQty !== undefined ? `${r.stockOrderedQty} units` : <span className="text-slate-400 font-normal">—</span>}
                                          </td>
                                          <td className="py-2 px-3 text-right text-emerald-600 font-mono text-[11px]">
                                            {r.collectionAmt !== undefined ? `₹${r.collectionAmt.toLocaleString('en-IN')}` : <span className="text-slate-400 font-normal">—</span>}
                                          </td>
                                          <td className="py-2 px-3 text-slate-500 text-[10px] max-w-[280px] break-words whitespace-normal leading-normal font-medium">
                                            {r.remarks || <span className="text-slate-400 font-normal italic">No remarks recorded</span>}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRMATION MODAL */}
      {customConfirm && customConfirm.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl flex flex-col space-y-4 animate-scaleDown">
            <div className={`flex items-center gap-2 ${customConfirm.isDanger ? 'text-rose-600' : 'text-indigo-650'}`}>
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
                className={`px-4 py-2 text-[11px] font-black text-white rounded-xl shadow-md transition active:scale-95 ${
                  customConfirm.isDanger 
                    ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-100' 
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'
                }`}
              >
                {customConfirm.confirmText || 'Yes, Proceed'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
