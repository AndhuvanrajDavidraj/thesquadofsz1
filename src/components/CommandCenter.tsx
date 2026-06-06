/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Search, ShieldAlert, BookOpen, Settings, 
  MapPin, ShieldCheck, ChevronRight, ExternalLink, 
  Settings2, Activity, UserCheck, AlertTriangle, Mail,
  Calendar, Briefcase, Trash2, Edit, Download, ClipboardCheck, X,
  ChevronDown, ChevronUp, Users, Phone, Wifi, CheckCircle2, Building2,
  TrendingUp, Target, DollarSign, Award, Truck, Repeat
} from 'lucide-react';
import { Distributor, PortalConfig, InventoryItem, Employee } from '../types';
import { getManagerForArea, managersData, templateInventory } from '../data/masterData';

interface CommandCenterProps {
  onEnterTracker: (index: number) => void;
  onEnterNetworkSummary: () => void;
  distributors: Distributor[];
  portalConfig: PortalConfig;
  onUpdateConfig: (newConfig: PortalConfig) => void;
  onUpdateDistributors: (updatedDists: Distributor[], nextCfg?: PortalConfig) => void;
  onEnterAttendance?: () => void;
  onEnterFieldIncident?: () => void;
  loggedEmployee?: Employee | null;
  onSetLoggedEmployee?: (emp: Employee | null) => void;
}

const CATALOGUES = [
  { name: "Xtrac Helmets Catalogue", url: "https://heyzine.com/flip-book/992719a755.html", desc: "Premium Sports & Daily Helmets Series", tag: "Xtrac", color: "from-rose-500 to-red-600" },
  { name: "2W Accessories Catalogue", url: "https://heyzine.com/flip-book/5ffdb46caa.html", desc: "Genuine Two-Wheeler Custom Parts", tag: "2W Acc", color: "from-blue-600 to-indigo-700" },
  { name: "Everroll Tyres Catalogue", url: "https://heyzine.com/flip-book/130e666a39.html", desc: "High-Grip Durable Tyres & Tubes Series", tag: "Everroll", color: "from-amber-500 to-orange-600" },
  { name: "3W Auto Accessories Catalogue", url: "https://heyzine.com/flip-book/cab8dbec7b.html", desc: "Three-Wheeler Functional Upgrades", tag: "3W Auto", color: "from-zinc-700 to-zinc-900" },
  { name: "Merchandise Catalogue", url: "https://heyzine.com/flip-book/eea1772c45.html", desc: "TVS Racing Official Merchandise & Apparel", tag: "Racing", color: "from-purple-600 to-fuchsia-700" }
];

export default function CommandCenter({
  onEnterTracker,
  onEnterNetworkSummary,
  distributors,
  portalConfig,
  onUpdateConfig,
  onUpdateDistributors,
  onEnterAttendance,
  onEnterFieldIncident,
  loggedEmployee,
  onSetLoggedEmployee
}: CommandCenterProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [selectedArea, setSelectedArea] = useState('ALL');
  const [dealerCode, setDealerCode] = useState('');
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [activeDashboardTab, setActiveDashboardTab] = useState<'trackers' | 'operational' | 'catalogues' | 'masters'>('trackers');
  const [selectedCatalogIdx, setSelectedCatalogIdx] = useState<number>(0);

  // AI - Business Booster Companion states
  const [aiIdeas, setAiIdeas] = useState<Array<{ title: string; icon: string; execution: string; impact: string }> | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    setAiIdeas(null);
    setAiError(null);
  }, [selectedCatalogIdx]);

  const handleGenerateBusinessIdeas = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const activeCat = CATALOGUES[selectedCatalogIdx];
      const res = await fetch("/api/gemini/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: activeCat.tag,
          currentCatalog: activeCat.name,
          description: activeCat.desc
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.ideas) {
        setAiIdeas(data.ideas);
      } else {
        setAiError(data.error || "The AI operations agent was unable to synthesize business ideas right now. Please check configurations.");
      }
    } catch (err: any) {
      console.error(err);
      setAiError(err?.message || "Communication failure: regional system did not receive correct callbacks.");
    } finally {
      setAiLoading(false);
    }
  };

  const renderAiIcon = (iconStr: string) => {
    switch (iconStr) {
      case 'TRENDING_UP':
        return <TrendingUp className="text-emerald-500" size={20} />;
      case 'TARGET':
        return <Target className="text-amber-500" size={20} />;
      case 'SHIELD':
        return <ShieldCheck className="text-blue-500" size={20} />;
      case 'DOLLAR':
        return <DollarSign className="text-emerald-500" size={20} />;
      case 'AWARD':
        return <Award className="text-pink-500" size={20} />;
      case 'ACTIVITY':
        return <Activity className="text-indigo-500" size={20} />;
      case 'USERS':
        return <Users className="text-purple-500" size={20} />;
      case 'TRUCK':
        return <Truck className="text-teal-500" size={20} />;
      case 'REPEAT':
        return <Repeat className="text-amber-600" size={20} />;
      default:
        return <Briefcase className="text-slate-500" size={20} />;
    }
  };
  
  // Admin PIN management
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminTicker, setAdminTicker] = useState(portalConfig.newsTicker);
  const [adminWelcome, setAdminWelcome] = useState(portalConfig.welcomeNotification);
  const [adminError, setAdminError] = useState('');

  // Support Incidents / HO Deck states
  const [showSupportDeck, setShowSupportDeck] = useState(false);
  const [supportStatusFilter, setSupportStatusFilter] = useState<'ALL' | 'OPEN' | 'IN PROGRESS' | 'RESOLVED'>('ALL');
  const [supportPriorityFilter, setSupportPriorityFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('ALL');
  const [editingTicketStoreCode, setEditingTicketStoreCode] = useState<string | null>(null);
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [hoActionText, setHoActionText] = useState('');
  const [ticketResolutionStatus, setTicketResolutionStatus] = useState<'OPEN' | 'IN PROGRESS' | 'RESOLVED'>('OPEN');

  // Welcome Popup visibility
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  // Custom confirmation modal state
  const [customConfirm, setCustomConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    isDanger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  // Visit Portal Registry states
  const [showCreateDistModal, setShowCreateDistModal] = useState(false);
  const [newDistCode, setNewDistCode] = useState('');
  const [newDistName, setNewDistName] = useState('');
  const [newDistTown, setNewDistTown] = useState('');
  const [newDistArea, setNewDistArea] = useState('TN Coimbatore');
  const [newDistState, setNewDistState] = useState('TN');
  const [newDistError, setNewDistError] = useState('');

  const [showVisitPortal, setShowVisitPortal] = useState(false);
  const [visitPortalTab, setVisitPortalTab] = useState<'logs' | 'form'>('logs');
  const [vPortDistCode, setVPortDistCode] = useState('');
  const [vPortVisitorName, setVPortVisitorName] = useState(loggedEmployee ? loggedEmployee.name : '');
  const [vPortVisitDate, setVPortVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [vPortPurpose, setVPortPurpose] = useState('');
  const [vPortStatus, setVPortStatus] = useState<'COMPLETED' | 'PLANNED'>('COMPLETED');
  const [vPortStockVerified, setVPortStockVerified] = useState(true);
  const [vPortNotes, setVPortNotes] = useState('');
  const [vPortActionItems, setVPortActionItems] = useState('');
  const [vPortSearchQuery, setVPortSearchQuery] = useState('');
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [editingVisitStoreCode, setEditingVisitStoreCode] = useState<string | null>(null);

  // Global Visit Portal Retailers States
  const [vPortRetailers, setVPortRetailers] = useState<any[]>([]);

  // Edit / Modify Distributor States
  const [showEditDistModal, setShowEditDistModal] = useState(false);
  const [editDistributorOriginalCode, setEditDistributorOriginalCode] = useState('');
  const [editDistCode, setEditDistCode] = useState('');
  const [editDistName, setEditDistName] = useState('');
  const [editDistTown, setEditDistTown] = useState('');
  const [editDistArea, setEditDistArea] = useState('');
  const [editDistState, setEditDistState] = useState('');
  const [editDistError, setEditDistError] = useState('');

  // Master Tab States
  const [editingEmpCode, setEditingEmpCode] = useState<string | null>(null);
  const [empCodeReg, setEmpCodeReg] = useState('');
  const [empNameReg, setEmpNameReg] = useState('');
  const [empRoleReg, setEmpRoleReg] = useState('Area Manager');
  const [empAreaReg, setEmpAreaReg] = useState('');
  const [empToMailReg, setEmpToMailReg] = useState('');
  const [empToMail1Reg, setEmpToMail1Reg] = useState('');
  const [empCcMailReg, setEmpCcMailReg] = useState('');
  const [empRegError, setEmpRegError] = useState('');

  const [newAreaReg, setNewAreaReg] = useState('');
  const [newAreaError, setNewAreaError] = useState('');

  const [editingAreaName, setEditingAreaName] = useState<string | null>(null);
  const [editingAreaInput, setEditingAreaInput] = useState<string>('');
  const [editingAreaError, setEditingAreaError] = useState<string>('');

  const handleUpdateDivisionHead = (headName: string) => {
    onUpdateConfig({
      ...portalConfig,
      divisionHead: headName
    });
  };

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    setNewAreaError('');
    const input = newAreaReg.trim();
    if (!input) return;
    const currentAreas = portalConfig.areas || [
      "TN Salem",
      "Ker South",
      "TN Chennai 1",
      "TN Trichy",
      "TN Chennai 2",
      "TN Madurai",
      "Ker Central",
      "TN Coimbatore",
      "Ker North"
    ];
    if (currentAreas.some(a => a.toLowerCase() === input.toLowerCase())) {
      setNewAreaError('This area already exists in registry.');
      return;
    }
    const updatedAreas = [...currentAreas, input].sort();
    onUpdateConfig({
      ...portalConfig,
      areas: updatedAreas
    });
    setNewAreaReg('');
  };

  const handleDeleteArea = (areaToDelete: string) => {
    const currentAreas = portalConfig.areas || [
      "TN Salem",
      "Ker South",
      "TN Chennai 1",
      "TN Trichy",
      "TN Chennai 2",
      "TN Madurai",
      "Ker Central",
      "TN Coimbatore",
      "Ker North"
    ];
    const updatedAreas = currentAreas.filter(a => a !== areaToDelete);
    onUpdateConfig({
      ...portalConfig,
      areas: updatedAreas
    });
  };

  const handleRenameArea = (oldAreaName: string, newAreaName: string) => {
    const freshNewArea = newAreaName.trim();
    if (!freshNewArea) return;

    const currentAreas = portalConfig.areas || [
      "TN Salem",
      "Ker South",
      "TN Chennai 1",
      "TN Trichy",
      "TN Chennai 2",
      "TN Madurai",
      "Ker Central",
      "TN Coimbatore",
      "Ker North"
    ];

    if (freshNewArea.toLowerCase() === oldAreaName.toLowerCase()) {
      setEditingAreaName(null);
      return;
    }

    if (currentAreas.some(a => a.toLowerCase() === freshNewArea.toLowerCase() && a.toLowerCase() !== oldAreaName.toLowerCase())) {
      setEditingAreaError('Another area with this name already exists.');
      return;
    }

    const updatedAreas = currentAreas.map(a => a === oldAreaName ? freshNewArea : a).sort();

    // Cascading update to any employee mapped to this area
    const currentEmployees = portalConfig.employees || managersData.map(m => ({ ...m }));
    const updatedEmployees = currentEmployees.map(emp => {
      if ((emp.areaName || '').trim().toUpperCase() === oldAreaName.trim().toUpperCase()) {
        return { ...emp, areaName: freshNewArea };
      }
      return emp;
    });

    // Cascading update to all distributors in that territory area
    const updatedDists = distributors.map(dist => {
      if ((dist.area || '').trim().toUpperCase() === oldAreaName.trim().toUpperCase()) {
        return { ...dist, area: freshNewArea };
      }
      return dist;
    });

    const updatedConfig = {
      ...portalConfig,
      areas: updatedAreas,
      employees: updatedEmployees
    };

    onUpdateDistributors(updatedDists, updatedConfig);
    setEditingAreaName(null);
    setEditingAreaInput('');
    setEditingAreaError('');
  };

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    setEmpRegError('');

    const code = empCodeReg.trim().toUpperCase();
    const name = empNameReg.trim();
    const role = empRoleReg.trim();
    const area = empAreaReg.trim();
    const toMail = empToMailReg.trim();
    const toMail1_val = empToMail1Reg.trim();
    const ccMail = empCcMailReg.trim();

    if (!code || !name || !role || !area || !toMail) {
      setEmpRegError('Code, Name, Role, Area and Primary Email are required.');
      return;
    }

    const currentEmployees = portalConfig.employees || managersData.map(m => ({ ...m }));

    let updatedEmployees: any[] = [];
    if (editingEmpCode === 'ADD') {
      if (currentEmployees.some(emp => emp.empCode.toUpperCase() === code)) {
        setEmpRegError(`Employee with code "${code}" already exists.`);
        return;
      }
      const newEmp = { empCode: code, name, role, areaName: area, toMail, toMail1: toMail1_val, ccMail };
      updatedEmployees = [...currentEmployees, newEmp];
    } else {
      updatedEmployees = currentEmployees.map(emp => {
        if (emp.empCode === editingEmpCode) {
          return { empCode: emp.empCode, name, role, areaName: area, toMail, toMail1: toMail1_val, ccMail };
        }
        return emp;
      });
    }

    onUpdateConfig({
      ...portalConfig,
      employees: updatedEmployees
    });

    setEditingEmpCode(null);
    setEmpCodeReg('');
    setEmpNameReg('');
    setEmpRoleReg('Area Manager');
    setEmpAreaReg('');
    setEmpToMailReg('');
    setEmpToMail1Reg('');
    setEmpCcMailReg('');
    setEmpRegError('');
  };

  const handleDeleteEmployee = (codeToDelete: string) => {
    const currentEmployees = portalConfig.employees || managersData.map(m => ({ ...m }));
    const updatedEmployees = currentEmployees.filter(emp => emp.empCode !== codeToDelete);
    onUpdateConfig({
      ...portalConfig,
      employees: updatedEmployees
    });
  };
  const [showVPortAddRetailerForm, setShowVPortAddRetailerForm] = useState(false);
  const [vRetName, setVRetName] = useState('');
  const [vRetArea, setVRetArea] = useState('');
  const [vRetPhone, setVRetPhone] = useState('');
  const [vRetStock, setVRetStock] = useState<number | ''>('');
  const [vRetColl, setVRetColl] = useState<number | ''>('');
  const [vRetRemarks, setVRetRemarks] = useState('');
  const [globalExpandedVisitId, setGlobalExpandedVisitId] = useState<string | null>(null);

  const employeeDistributors = React.useMemo(() => {
    if (loggedEmployee && loggedEmployee.role !== 'Zonal Manager') {
      const area = (loggedEmployee.areaName || '').trim().toUpperCase();
      return distributors.filter(d => (d.area || '').trim().toUpperCase() === area);
    }
    return distributors;
  }, [distributors, loggedEmployee]);

  // Gather all visits across all distributors in the network
  const allVisits = React.useMemo(() => {
    const list: any[] = [];
    employeeDistributors.forEach(dist => {
      if (dist.visits && Array.isArray(dist.visits)) {
        dist.visits.forEach(v => {
          list.push({
            distributorName: dist.name,
            distributorCode: dist.code,
            distributorArea: dist.area,
            ...v
          });
        });
      }
    });
    return list.sort((a, b) => b.timestamp - a.timestamp);
  }, [employeeDistributors]);

  const computedStats = React.useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    let visitsToday = 0;
    let totalVisits = 0;
    let pendingIncidents = 0;
    let totalIncidents = 0;

    employeeDistributors.forEach(dist => {
      if (dist.visits && Array.isArray(dist.visits)) {
        dist.visits.forEach(v => {
          totalVisits++;
          if (v.date === todayStr) {
            visitsToday++;
          }
        });
      }
      if (dist.supportIssues && Array.isArray(dist.supportIssues)) {
        dist.supportIssues.forEach(ticket => {
          totalIncidents++;
          if (ticket.status === 'OPEN' || ticket.status === 'IN PROGRESS') {
            pendingIncidents++;
          }
        });
      }
    });

    const lastSyncedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return {
      visitsToday,
      totalVisits,
      pendingIncidents,
      totalIncidents,
      lastSyncedTime
    };
  }, [employeeDistributors]);

  const handleExportVPortVisits = () => {
    const headers = ['Dealer Code', 'Distributor Name', 'Area', 'Visit Date', 'Visitor Representative', 'Purpose Of Visit', 'Stock Verified?', 'Visit Status', 'Discussion Points / Remarks', 'Next Steps / Action Items'];
    const rows = allVisits.map(v => [
      v.distributorCode,
      `"${v.distributorName.replace(/"/g, '""')}"`,
      `"${v.distributorArea.replace(/"/g, '""')}"`,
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
    link.setAttribute("download", "Consolidated_Field_Force_Visits_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    // Show welcome popup with delay after loading
    const timer = setTimeout(() => {
      setShowWelcomePopup(true);
    }, 800);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isZonalLogin = !loggedEmployee || loggedEmployee.role === 'Zonal Manager';

  useEffect(() => {
    if (!isZonalLogin && activeDashboardTab === 'masters') {
      setActiveDashboardTab('trackers');
    }
  }, [isZonalLogin, activeDashboardTab]);

  const areas = useMemo(() => {
    return portalConfig.areas || Array.from(new Set(distributors.map(d => d.area).filter(Boolean))).sort();
  }, [portalConfig.areas, distributors]);

  const getDynamicManager = (areaName: string) => {
    const list = portalConfig.employees || [];
    const found = list.find(emp => emp.areaName.toUpperCase() === areaName.toUpperCase());
    if (found) return found;
    return getManagerForArea(areaName);
  };

  const filteredDistributors = React.useMemo(() => {
    return employeeDistributors.filter(dist => {
      const matchesSearch = 
        dist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dist.town.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dist.code.includes(searchQuery);
      
      const isAreaManager = loggedEmployee && loggedEmployee.role === 'Area Manager';
      const areaFilter = isAreaManager ? (loggedEmployee?.areaName || 'ALL') : selectedArea;
      const matchesArea = areaFilter === 'ALL' || dist.area === areaFilter;
      return matchesSearch && matchesArea;
    });
  }, [employeeDistributors, searchQuery, selectedArea, loggedEmployee]);

  const handleDealerLedgerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealerCode.trim()) return;
    window.open(
      `https://tvsmits.tvsmotor.co.in/sap/bc/webdynpro/sap/zwd_sd_dealer_ledger?sap-language=EN&P1=${dealerCode.trim()}&sap-personas-flavor=172874A097F11EDEB6BE25F4E31CC54B#`,
      "_blank"
    );
    setDealerCode('');
  };

  const handleCreateDistributorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNewDistError('');

    const code = newDistCode.trim().toUpperCase();
    const name = newDistName.trim();
    const town = newDistTown.trim();
    const area = newDistArea;
    const state = newDistState.toUpperCase();

    if (!code || !name || !town || !area || !state) {
      setNewDistError('All fields are required.');
      return;
    }

    const codeExists = distributors.some(d => d.code.toUpperCase() === code);
    if (codeExists) {
      setNewDistError(`Distributor with code "${code}" already exists.`);
      return;
    }

    const manager = getDynamicManager(area);

    const newDistributor: Distributor = {
      code,
      name,
      town,
      area,
      state,
      zone: 'SOUTH',
      resp: manager.name,
      head: portalConfig.divisionHead || 'R.M. Prasad',
      inventory: templateInventory.map(item => ({ ...item })),
      logs: [],
      visits: [],
      supportIssues: []
    };

    const updated = [newDistributor, ...distributors];
    onUpdateDistributors(updated);

    // Reset and close
    setNewDistCode('');
    setNewDistName('');
    setNewDistTown('');
    setShowCreateDistModal(false);
  };

  const handleEditDistributorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditDistError('');

    const origCode = editDistributorOriginalCode.trim().toUpperCase();
    const newCode = editDistCode.trim().toUpperCase();
    const newName = editDistName.trim();
    const newTown = editDistTown.trim();
    const newArea = editDistArea;
    const newState = editDistState.toUpperCase();

    if (!newCode || !newName || !newTown || !newArea || !newState) {
      setEditDistError('All fields are required.');
      return;
    }

    if (newCode !== origCode && distributors.some(d => d.code.toUpperCase() === newCode)) {
      setEditDistError(`Another distributor with code "${newCode}" already exists.`);
      return;
    }

    const manager = getDynamicManager(newArea);

    const updated = distributors.map(d => {
      if (d.code.toUpperCase() === origCode) {
        return {
          ...d,
          code: newCode,
          name: newName,
          town: newTown,
          area: newArea,
          state: newState,
          resp: manager.name,
          head: portalConfig.divisionHead || d.head || 'R.M. Prasad'
        };
      }
      return d;
    });

    onUpdateDistributors(updated);
    setShowEditDistModal(false);
  };

  const handleDeleteDistributor = (code: string) => {
    setCustomConfirm({
      isOpen: true,
      title: "Remove Distributor Profile",
      message: `Are you sure you want to permanently remove Distributor Store "${code}"? This will erase all local inventory records, visit logs, and support incidents associated with it.`,
      isDanger: true,
      confirmText: "Delete Profile",
      onConfirm: () => {
        const updated = distributors.filter(d => d.code.toUpperCase() !== code.toUpperCase());
        onUpdateDistributors(updated);
        setCustomConfirm(null);
      }
    });
  };

  const openInvoicePortal = () => {
    window.open(
      "https://tvsmits.tvsmotor.co.in/sap/bc/webdynpro/sap/zwd_sd_003_oil_inv_print?sap-language=EN#",
      "_blank"
    );
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPin === "1234") {
      setIsAdminLoggedIn(true);
      setAdminError('');
    } else {
      setAdminError('Incorrect Admin PIN. Please try again.');
    }
  };

  const handleSaveAdminConfig = () => {
    onUpdateConfig({
      newsTicker: adminTicker,
      welcomeNotification: adminWelcome
    });
    setShowAdminModal(false);
    setIsAdminLoggedIn(false);
    setAdminPin('');
  };

  const resetVPortForm = () => {
    setEditingVisitId(null);
    setEditingVisitStoreCode(null);
    setVPortDistCode('');
    setVPortVisitorName(loggedEmployee ? loggedEmployee.name : '');
    setVPortVisitDate(new Date().toISOString().split('T')[0]);
    setVPortPurpose('');
    setVPortStatus('COMPLETED');
    setVPortStockVerified(true);
    setVPortNotes('');
    setVPortActionItems('');
    setVPortRetailers([]);
    setShowVPortAddRetailerForm(false);
    setVRetName('');
    setVRetArea('');
    setVRetPhone('');
    setVRetStock('');
    setVRetColl('');
    setVRetRemarks('');
  };

  // Compile and draft automatic email report using mailto:
  const handleDraftEmail = (v: any) => {
    // Find distributor info
    const dist = distributors.find(d => d.code === v.distributorCode);
    const distArea = dist ? dist.area : 'South Zone';
    const distTown = dist ? dist.town : 'HQ';
    const distState = dist ? dist.state : 'SZ';
    const distZone = dist ? dist.zone : 'SZ1';

    let manager = (portalConfig.employees || managersData).find(m => m.name.toLowerCase() === v.visitorName.toLowerCase())
      || getDynamicManager(distArea);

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

    const ccEmails: string[] = [];
    if (manager.ccMail) ccEmails.push(manager.ccMail);

    const subject = `[Field Visit Report] - ${v.distributorName} (${v.distributorCode}) - ${v.date} [AM: ${v.visitorName}]`;

    // Compose a professional TVS Motor Aftermarket email body
    let bodyText = `Dear Sirs,\n\n`;
    bodyText += `Please find below the representative field visit report for our partner network:\n\n`;
    bodyText += `========================================================\n`;
    bodyText += `DISTRIBUTOR / DEALER VISIT DETAILS\n`;
    bodyText += `========================================================\n`;
    bodyText += `Store Code        : ${v.distributorCode}\n`;
    bodyText += `Distributor Name  : ${v.distributorName}\n`;
    bodyText += `Town / State      : ${distTown} / ${distState}\n`;
    bodyText += `Territory Area    : ${distArea}\n`;
    bodyText += `Zonal Region      : ${distZone}\n\n`;
    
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
      v.retailers.forEach((r: any, index: number) => {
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
    
    // Open system email client
    window.location.href = mailtoUrl;
  };

  const handleSaveVPortVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vPortDistCode) return;
    if (!vPortVisitorName.trim()) return;
    if (!vPortPurpose.trim()) return;

    const visitObj = {
      id: editingVisitId || 'v_' + Date.now(),
      timestamp: new Date(vPortVisitDate).getTime() || Date.now(),
      date: vPortVisitDate,
      visitorName: vPortVisitorName.trim(),
      purpose: vPortPurpose.trim(),
      notes: vPortNotes.trim(),
      actionItems: vPortActionItems.trim(),
      stockVerified: vPortStockVerified,
      status: vPortStatus,
      retailers: vPortRetailers
    };

    const nextDists = distributors.map(dist => {
      if (dist.code === vPortDistCode) {
        const existingVisits = dist.visits || [];
        let updatedVisits;
        if (editingVisitId) {
          updatedVisits = existingVisits.map(v => v.id === editingVisitId ? visitObj : v);
        } else {
          updatedVisits = [visitObj, ...existingVisits];
        }
        updatedVisits.sort((a, b) => b.timestamp - a.timestamp);
        return { ...dist, visits: updatedVisits };
      } else if (editingVisitStoreCode && dist.code === editingVisitStoreCode && editingVisitStoreCode !== vPortDistCode) {
        const filteredVisits = (dist.visits || []).filter(v => v.id !== editingVisitId);
        return { ...dist, visits: filteredVisits };
      }
      return dist;
    });

    onUpdateDistributors(nextDists);
    
    // Prompt to auto-draft email after save using custom modal
    const targetDist = distributors.find(d => d.code === vPortDistCode);
    if (targetDist) {
      setCustomConfirm({
        isOpen: true,
        title: "Report Lodged Successfully",
        message: "Representative Field Visit Report Logged Successfully! Would you like to automatically draft the report email to your Area Manager / reporting flow?",
        confirmText: "Compose Email Draft",
        isDanger: false,
        onConfirm: () => {
          const fullVisitObj = {
            ...visitObj,
            distributorCode: targetDist.code,
            distributorName: targetDist.name,
          };
          handleDraftEmail(fullVisitObj);
          setCustomConfirm(null);
        }
      });
    }

    resetVPortForm();
    setVisitPortalTab('logs');
  };

  const handleEditVPortVisit = (storeCode: string, visit: any) => {
    setVPortDistCode(storeCode);
    setEditingVisitStoreCode(storeCode);
    setEditingVisitId(visit.id);
    setVPortVisitorName(visit.visitorName);
    setVPortVisitDate(visit.date);
    setVPortPurpose(visit.purpose);
    setVPortStatus(visit.status);
    setVPortStockVerified(visit.stockVerified);
    setVPortNotes(visit.notes);
    setVPortActionItems(visit.actionItems || '');
    setVPortRetailers(visit.retailers || []);
    setShowVPortAddRetailerForm(false);
    setVRetName('');
    setVRetArea('');
    setVRetPhone('');
    setVRetStock('');
    setVRetColl('');
    setVRetRemarks('');
    setVisitPortalTab('form');
  };

  const handleDeleteVPortVisit = (storeCode: string, id: string) => {
    setCustomConfirm({
      isOpen: true,
      title: "Delete Field Visit Log",
      message: "Are you sure you want to delete this field visit log record?",
      confirmText: "Confirm Delete",
      isDanger: true,
      onConfirm: () => {
        const nextDists = distributors.map(dist => {
          if (dist.code === storeCode) {
            const filteredVisits = (dist.visits || []).filter(v => v.id !== id);
            return { ...dist, visits: filteredVisits };
          }
          return dist;
        });
        onUpdateDistributors(nextDists);
        setCustomConfirm(null);
      }
    });
  };

  return (
    <div className="space-y-8" id="commandCenter">
      
      {/* 1. SCROLLING TICKER */}
      <div className="relative overflow-hidden w-full bg-slate-900 border-y border-slate-800 text-white py-3 z-10 shadow-md">
        <div className="flex whitespace-nowrap justify-start items-center">
          <div className="px-4 bg-red-600 text-xs font-black uppercase tracking-widest py-1 select-none z-20 flex items-center gap-1.5 ml-4 rounded shadow-lg animate-pulse">
            <span className="h-2 w-2 rounded-full bg-white block animate-ping"></span>
            LATEST ANNOUNCEMENT
          </div>
          <div className="inline-block pl-6 font-medium text-sm text-slate-200 uppercase tracking-wide animate-[tickerScroll_35s_linear_infinite]">
            {portalConfig.newsTicker}
          </div>
        </div>
      </div>

      {/* METRIC OVERVIEW DECK */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto w-full px-4 sm:px-0">
        {/* CARD 1: ACTIVE VISITS TODAY */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex items-center gap-4 hover:shadow-md hover:-translate-y-0.5 transition duration-200 select-none">
          <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
            <UserCheck className="text-indigo-600" size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Active Visits Today</h4>
            <p className="text-xl font-black text-slate-900 mt-0.5">{computedStats.visitsToday} Field Visits</p>
            <p className="text-[10px] text-slate-500 font-semibold truncate mt-0.5">
              {computedStats.totalVisits} visits logged inside network
            </p>
          </div>
        </div>

        {/* CARD 2: PENDING INCIDENTS */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex items-center gap-4 hover:shadow-md hover:-translate-y-0.5 transition duration-200 select-none">
          <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border ${
            computedStats.pendingIncidents > 0 
              ? 'bg-rose-50 border-rose-100 animate-[pulse_2.5s_infinite]' 
              : 'bg-emerald-50 border-emerald-100'
          }`}>
            {computedStats.pendingIncidents > 0 ? (
              <AlertTriangle className="text-rose-600" size={22} />
            ) : (
              <CheckCircle2 className="text-emerald-600" size={22} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Pending Incidents</h4>
            <p className={`text-xl font-black mt-0.5 ${computedStats.pendingIncidents > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
              {computedStats.pendingIncidents} Escalations
            </p>
            <p className="text-[10px] text-slate-500 font-semibold truncate mt-0.5">
              {computedStats.totalIncidents - computedStats.pendingIncidents} resolved completely out of {computedStats.totalIncidents} cases
            </p>
          </div>
        </div>

        {/* CARD 3: NETWORK SYNC STATUS */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex items-center gap-4 hover:shadow-md hover:-translate-y-0.5 transition duration-200 select-none">
          <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 border ${
            isOnline 
              ? 'bg-teal-50 border-teal-100 text-teal-650' 
              : 'bg-amber-50 border-amber-100 text-amber-600'
          }`}>
            <Wifi className={`${isOnline ? 'animate-[pulse_1.5s_infinite]' : ''}`} size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Network Sync Status</h4>
            <p className="text-xl font-black text-slate-950 mt-0.5">
              {isOnline ? 'Cloud SQL Sync' : 'Offline Cache Mode'}
            </p>
            {isOnline ? (
              <p className="text-[10px] text-emerald-700 font-bold truncate mt-0.5 flex items-center gap-1 flex-wrap">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-ping"></span>
                Live Synced: verified at {computedStats.lastSyncedTime}
              </p>
            ) : (
              <p className="text-[10px] text-amber-700 font-bold truncate mt-0.5 flex items-center gap-1 flex-wrap">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 inline-block animate-ping"></span>
                Local Store Active (Offline)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. HERO HEADER AND LOGO BRANDING */}
      <div className="relative flex flex-col md:flex-row items-center gap-6 p-6 rounded-3xl bg-radial from-slate-100 to-slate-200 border border-white shadow-xl max-w-5xl mx-auto overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
          <Activity size={320} className="text-blue-900" />
        </div>

        {/* LOGO ART WORK PLACEHOLDER REPRESENTATION */}
        <div className="flex-shrink-0 h-32 w-32 md:h-40 md:w-40 rounded-2xl bg-gradient-to-tr from-slate-800 via-slate-900 to-slate-800 border-2 border-slate-100 flex flex-col justify-center items-center text-center shadow-md select-none p-3 animate-pulse">
          <div className="text-xl font-black text-red-500 tracking-tight leading-3 font-mono">TVS</div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-slate-100 mt-2">AFTERMARKET</div>
          <div className="h-0.5 w-12 bg-amber-500 my-1.5"></div>
          <div className="text-[9px] text-zinc-400 font-extrabold leading-3 uppercase">Squad of South Zone</div>
          <div className="text-[7px] text-zinc-500 mt-1 uppercase font-semibold">TVS Motor Co.</div>
        </div>

        <div className="text-center md:text-left space-y-2 z-10">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            AAS South Zone — <span className="text-blue-600">Command Center</span>
          </h1>
          <p className="text-slate-600 font-medium max-w-xl text-sm leading-relaxed">
            Welcome to the advanced, consolidated system of **Future Accessories LLP** in partnership with TVS Motor Company aftermarket sales division. Monitor field activities, track live distributor stocks, and sync operational databases in real time.
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full font-bold uppercase tracking-wider">
            <ShieldCheck size={14} /> State Authorized Portal
          </div>
        </div>
      </div>

      {/* 3. CORE COMMAND WORKSPACE TABS */}
      <div className="max-w-5xl mx-auto mt-2">
        <div className="bg-slate-100 hover:bg-slate-200/50 p-1.5 rounded-2xl flex flex-col sm:flex-row gap-2 border border-slate-200/60 shadow-sm transition duration-150 select-none">
          <button
            type="button"
            onClick={() => setActiveDashboardTab('trackers')}
            className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
              activeDashboardTab === 'trackers' 
                ? 'bg-slate-900 text-white shadow-lg border-b-2 border-red-500' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Activity size={15} className={activeDashboardTab === 'trackers' ? 'text-red-500 animate-pulse' : 'text-slate-500'} />
            <span>🌐 Stock Trackers ({distributors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDashboardTab('operational')}
            className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
              activeDashboardTab === 'operational' 
                ? 'bg-slate-900 text-white shadow-lg border-b-2 border-indigo-500' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Settings2 size={15} className={activeDashboardTab === 'operational' ? 'text-indigo-400 rotate-45' : 'text-slate-500'} />
            <span>⚙️ Operational Systems</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveDashboardTab('catalogues')}
            className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
              activeDashboardTab === 'catalogues' 
                ? 'bg-slate-900 text-white shadow-lg border-b-2 border-amber-500' 
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <BookOpen size={15} className={activeDashboardTab === 'catalogues' ? 'text-amber-400' : 'text-slate-500'} />
            <span>📖 Product Catalogues</span>
          </button>

          {isZonalLogin && (
            <button
              type="button"
              onClick={() => setActiveDashboardTab('masters')}
              className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                activeDashboardTab === 'masters' 
                  ? 'bg-slate-900 text-white shadow-lg border-b-2 border-emerald-500' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Users size={15} className={activeDashboardTab === 'masters' ? 'text-emerald-400 font-sans' : 'text-slate-500'} />
              <span>📁 Master Registry</span>
            </button>
          )}
        </div>
      </div>

      {/* 4. TABBED SECTIONS PANEL DISPLAY */}
      
      {/* 4.1 OPERATIONAL SYSTEMS TAB */}
      {activeDashboardTab === 'operational' && (
        <div className="space-y-6 max-w-5xl mx-auto mt-2 select-none animate-fadeIn">
          {/* EXECUTIVE OPERATIONS GRID */}
          <div className="rounded-3xl border border-slate-200 bg-white shadow-md p-6">
            <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wider mb-4 border-b pb-1 flex items-center gap-2">
              <Settings2 size={18} className="text-indigo-600" />
              Operational Direct Systems
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              
              <a h_id="target-a-1" href="https://script.google.com/macros/s/AKfycbwSk5bwOy3Mp_vUEN88hT7GFlH4LL674OYJFP9XW077r7YR3OurCoOp4O8aPrpxxeqW/exec" target="_blank" rel="noopener noreferrer" className="group rounded-2xl p-5 border border-red-100 bg-gradient-to-tr from-rose-50 to-white hover:border-red-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-red-100 text-red-600 font-bold mb-3 font-mono text-sm">JCN</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-red-600 transition-colors">JCN Plan Tracker</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Update JCN Plan vs Actuals, and execute Dealer plan updates directly.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 mt-4 group-hover:translate-x-1 duration-200">
                  Launch Portal <ChevronRight size={14} />
                </span>
              </a>

              <a h_id="target-a-2" href="https://script.google.com/macros/s/AKfycbx9urXq4At5mU7piBOXtbuwXcxBybTMxRIoljPklf_tIlX7jrXHJvYPHRB42_NeRvUm/exec" target="_blank" rel="noopener noreferrer" className="group rounded-2xl p-5 border border-amber-100 bg-gradient-to-tr from-amber-50 to-white hover:border-amber-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-amber-100 text-amber-600 font-bold mb-3 font-mono text-sm">CRM</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-amber-600 transition-colors font-sansHeading">Prospect Followup</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Log followups for new aftermarket dealer prospects and track statuses.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 mt-4 group-hover:translate-x-1 duration-200">
                  Launch CRM <ChevronRight size={14} />
                </span>
              </a>

              <a 
                href="https://script.google.com/macros/s/AKfycbyN7WJpBGH0hrRvFSEKzpi_uC0-sJAscn89Z3n63hQv8O1uH5Wfy87OxzeZ4DAcjHZysA/exec" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="group rounded-2xl p-5 border border-blue-100 bg-gradient-to-tr from-blue-50 to-white hover:border-blue-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-blue-100 text-blue-600 font-bold mb-3 font-mono text-sm">REQ</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors font-sansHeading font-semibold">Field Incident Monitor</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">View active Field Issues, resolve shortages, and coordinate support tickets in real time.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 mt-4 group-hover:translate-x-1 duration-200 font-sans">
                  Launch Portal <ChevronRight size={14} />
                </span>
              </a>

              <a h_id="target-a-4" href="https://script.google.com/macros/s/AKfycbyFgmWIA0a6swmbv12kp9TeSm30-arzO9TtWvMitLvyAaVPmnvCX6aEn-ufA4RzxJ9x/exec" target="_blank" rel="noopener noreferrer" className="group rounded-2xl p-5 border border-teal-100 bg-gradient-to-tr from-teal-50 to-white hover:border-teal-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-teal-100 text-teal-600 font-bold mb-3 font-mono text-sm">INV</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-teal-600 transition-colors font-sansHeading">Proforma Creation</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Generate instant proforma invoices for dealerships, standardizing quotes.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 mt-4 group-hover:translate-x-1 duration-200">
                  Create Invoice <ChevronRight size={14} />
                </span>
              </a>

              <button 
                type="button"
                onClick={() => {
                  setShowVisitPortal(true);
                  setVisitPortalTab('logs');
                }}
                className="text-left group rounded-2xl p-5 border border-purple-100 bg-gradient-to-tr from-purple-50 to-white hover:border-purple-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer w-full text-left font-sans"
              >
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-purple-100 text-purple-600 font-bold mb-3 font-mono text-sm">VST</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-purple-600 transition-colors font-sansHeading font-semibold">Field Visit Entry</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Register audit logs, record stock verification, and track action items across 41 stores.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 mt-4 group-hover:translate-x-1 duration-200 font-sans">
                  Manage Visit Logs <ChevronRight size={14} />
                </span>
              </button>

              <button 
                type="button"
                onClick={() => {
                  if (onEnterAttendance) onEnterAttendance();
                }}
                className="text-left group rounded-2xl p-5 border border-rose-100 bg-gradient-to-tr from-rose-50 to-white hover:border-rose-400 hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer w-full text-left font-sans"
              >
                <div>
                  <div className="inline-flex h-10 w-10 rounded-xl items-center justify-center bg-rose-100 text-rose-600 font-bold mb-3 font-mono text-sm">ATT</div>
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors font-sansHeading font-semibold">Daily Attendance</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Commit high-precision GPS coordinate verification stamps on EOD Login vs Logout.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 mt-4 group-hover:translate-x-1 duration-200 font-sans">
                  Record Attendance <ChevronRight size={14} />
                </span>
              </button>

            </div>
          </div>

          {/* SAP SYSTEM PANELS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* LEDGER CARD */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-md p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">SAP</div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">SAP Dealer Ledger Lookup</h3>
                  <p className="text-xs text-slate-500">Query ledgers straight from the TVS regional database</p>
                </div>
              </div>
              <form onSubmit={handleDealerLedgerSubmit} className="space-y-4">
                <div>
                  <label htmlFor="dealerCodeInput" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Enter SAP Dealer Code</label>
                  <div className="flex gap-2">
                    <input 
                      id="dealerCodeInput"
                      type="text"
                      placeholder="e.g., 30295"
                      value={dealerCode}
                      onChange={(e) => setDealerCode(e.target.value)}
                      className="flex-1 px-4 py-2 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                    />
                    <button type="submit" className="px-5 py-2 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 hover:shadow transition">
                      Open Ledger
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* INVOICE REPRINT CARD */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-md p-6 flex flex-col justify-between">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 font-bold">SAP</div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">SAP Invoice Reprint Portal</h3>
                  <p className="text-xs text-slate-500">Instantly print or fetch original TVS Oil & Parts Invoices</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Link directly to the official WebDynpro portal of TVS Motor Company. Access your invoice logs and download official C-forms.
              </p>
              <button type="button" onClick={openInvoicePortal} className="w-full flex items-center justify-center gap-2 hover:scale-[1.01] duration-150 py-2.5 rounded-xl text-sm font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 active:scale-95 shadow-sm">
                Launch TVS Invoice Reprint Portal <ExternalLink size={14} />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 4.2 LIVE STOCK TRACKERS TAB */}
      {activeDashboardTab === 'trackers' && (
        <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden mt-2 animate-fadeIn">
          
          {/* TABS HEADER FOR TRACKERS AND PORTAL UTILITIES */}
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Live TBH Network Stock Trackers</h2>
                <p className="text-xs text-slate-500">Select any distributor from the 41 South Zone network stores to view or track logs</p>
              </div>
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => {
                    setNewDistCode('');
                    setNewDistName('');
                    setNewDistTown('');
                    setNewDistArea(areas[0] || 'TN Coimbatore');
                    setNewDistState('TN');
                    setNewDistError('');
                    setShowCreateDistModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 hover:shadow transition cursor-pointer"
                >
                  <Plus size={14} /> Create New Distributor
                </button>
                {isZonalLogin && (
                  <button 
                    type="button"
                    onClick={onEnterNetworkSummary}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-blue-600 hover:bg-blue-700 hover:shadow transition"
                  >
                    <Activity size={14} /> global Consolidated matrix
                  </button>
                )}
                <button 
                  type="button"
                  onClick={() => setActiveDashboardTab('catalogues')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:shadow-sm transition"
                >
                  <BookOpen size={14} /> Browse Catalogues
                </button>
              </div>
            </div>

            {/* FILTER CRITERIA BAR */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input 
                  type="text"
                  placeholder="Search by store name, town, or SAP code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="w-full sm:w-48">
                <select 
                  value={loggedEmployee && loggedEmployee.role === 'Area Manager' ? loggedEmployee.areaName : selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  disabled={loggedEmployee && loggedEmployee.role === 'Area Manager'}
                  className={`w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-semibold bg-white outline-none focus:border-blue-500 ${
                    loggedEmployee && loggedEmployee.role === 'Area Manager' 
                      ? 'bg-slate-100 text-slate-500 cursor-not-allowed border-slate-200' 
                      : ''
                  }`}
                >
                  {loggedEmployee && loggedEmployee.role === 'Area Manager' ? (
                    <option value={loggedEmployee.areaName}>📌 {loggedEmployee.areaName}</option>
                  ) : (
                    <>
                      <option value="ALL">🌍 All Areas</option>
                      {areas.map(area => (
                        <option key={area} value={area}>{area}</option>
                      ))}
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* STORES MATRIX GRID */}
          <div className="p-6">
            {filteredDistributors.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <AlertTriangle className="mx-auto text-amber-500 mb-2" size={32} />
                <p className="font-bold">No distributors found matching query.</p>
                <p className="text-xs">Try searching another SAP code or clear filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {filteredDistributors.map((dist) => {
                    const stateIndex = distributors.findIndex(d => d.code === dist.code);
                    return (
                      <motion.div
                        key={dist.code}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        whileHover={{ y: -3, transition: { duration: 0.2 } }}
                        onClick={() => onEnterTracker(stateIndex)}
                        className="p-5 rounded-2xl border border-slate-100 hover:border-blue-200 bg-white hover:bg-slate-50/40 shadow-sm hover:shadow duration-200 cursor-pointer flex flex-col justify-between group"
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-mono tracking-wider font-extrabold text-slate-400 bg-slate-100 border px-2 py-0.5 rounded-md uppercase">
                              CODE: {dist.code}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                title="Edit Store"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditDistributorOriginalCode(dist.code);
                                  setEditDistCode(dist.code);
                                  setEditDistName(dist.name);
                                  setEditDistTown(dist.town);
                                  setEditDistState(dist.state);
                                  setEditDistArea(dist.area);
                                  setEditDistError('');
                                  setShowEditDistModal(true);
                                }}
                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-150 rounded-md transition-all cursor-pointer"
                              >
                                <Edit size={12} className="shrink-0" />
                              </button>
                              <button
                                type="button"
                                title="Delete Store"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteDistributor(dist.code);
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-150 rounded-md transition-all cursor-pointer"
                              >
                                <Trash2 size={12} className="shrink-0" />
                              </button>
                              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full uppercase ml-1">
                                {dist.state}
                              </span>
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                              {dist.name}
                            </h4>
                            <h5 className="text-[13px] font-medium text-slate-500 flex items-center mt-1 gap-1">
                              <MapPin size={12} className="text-slate-400" /> {dist.town}, {dist.area}
                            </h5>
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-3 mt-4 flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-medium">Head: <span className="font-bold text-slate-700">{dist.head || 'N/A'}</span></span>
                          <span className="text-blue-600 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            Live Store <ChevronRight size={12} />
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4.3 PRODUCT CATALOGUES TAB */}
      {activeDashboardTab === 'catalogues' && (
        <div className="max-w-5xl mx-auto space-y-6 mt-2 animate-fadeIn">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl relative overflow-hidden transition-all duration-300 hover:shadow-2xl hover:border-amber-100">
            <div className="border-b border-slate-100 pb-4 mb-6">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen size={22} className="text-amber-500" />
                Official Product Catalogues & Accessories Guides
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Browse official flipping books for TVS brand high-grip tyres, Xtrac safety helmets, dynamic two-wheeler/three-wheeler custom parts, and official merchandise.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: List of Flipbooks */}
              <div className="lg:col-span-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1 mb-2">Available Spares Books</h3>
                
                {CATALOGUES.map((cat, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedCatalogIdx(idx)}
                    className={`w-full text-left p-4 rounded-2xl border transition duration-150 relative overflow-hidden flex flex-col justify-between group cursor-pointer ${
                      selectedCatalogIdx === idx
                        ? 'border-amber-500 bg-amber-50/30'
                        : 'border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    {selectedCatalogIdx === idx && (
                      <div className="absolute right-0 top-0 h-full w-1 bg-amber-500"></div>
                    )}
                    
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[9px] font-black tracking-wider text-white bg-gradient-to-br ${cat.color} uppercase shadow-xs`}>
                          {cat.tag}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold group-hover:text-slate-600 font-mono">
                          BOOK {idx + 1}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900 mt-1.5 leading-tight group-hover:text-amber-600 transition-colors">
                        {cat.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 font-medium">
                        {cat.desc}
                      </p>
                    </div>

                    <div className="mt-4 pt-2 border-t border-slate-200/50 flex items-center justify-between text-[11px] font-bold">
                      <span className={`${selectedCatalogIdx === idx ? 'text-amber-600 font-extrabold' : 'text-slate-500'}`}>
                        {selectedCatalogIdx === idx ? '● Currently Active' : 'Select to read'}
                      </span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(cat.url, '_blank', 'referrer');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg shadow-sm"
                      >
                        Launch
                        <ExternalLink size={10} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Right Column: Immersive FlipBook Viewer Frame */}
              <div className="lg:col-span-8 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full bg-gradient-to-br ${CATALOGUES[selectedCatalogIdx].color}`}></span>
                    <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                      {CATALOGUES[selectedCatalogIdx].name} — FlipBook Screen
                    </span>
                  </div>
                  <span
                    onClick={() => window.open(CATALOGUES[selectedCatalogIdx].url, '_blank', 'referrer')}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-extrabold cursor-pointer"
                  >
                    Open in separate tab <ExternalLink size={13} />
                  </span>
                </div>

                <div className="relative rounded-2xl border border-slate-200 bg-slate-950 overflow-hidden shadow-inner flex flex-col justify-between">
                  {/* Embedded Flipbook iframe */}
                  <iframe
                    src={CATALOGUES[selectedCatalogIdx].url}
                    className="w-full h-[320px] md:h-[520px] rounded-2xl bg-white border-0 z-10"
                    title={CATALOGUES[selectedCatalogIdx].name}
                    allowFullScreen
                  />
                </div>

                <p className="text-[11px] font-semibold text-slate-500 text-center leading-normal">
                  📖 Use your mouse pointer or touch sweeps to flip book leaves. Double-tap to zoom on specific spares schematics.
                </p>
              </div>
            </div>

            {/* Elegant Gradient Divider & AI Business Booster Section */}
            <div className="border-t border-dashed border-slate-200 mt-8 pt-8">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-radial from-amber-50/40 to-orange-50/20 p-6 rounded-3xl border border-amber-100/60 shadow-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" />
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                      💡 TVS South Zone AI Business Expansion Booster
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 font-medium pb-2 border-none">
                    Consult Gemini AI to synthesize bespoke local sales growth ideas, stock buffering strategies, and dealer engagement workflows based on the active <strong>{CATALOGUES[selectedCatalogIdx].name}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateBusinessIdeas}
                  disabled={aiLoading}
                  className={`relative overflow-hidden cursor-pointer select-none transition-all duration-300 font-bold text-xs uppercase tracking-wider px-6 py-3 rounded-2xl flex items-center gap-2 text-white bg-slate-900 hover:bg-slate-800 border-none shadow-md ${aiLoading ? 'opacity-70 cursor-not-allowed' : 'active:scale-95'}`}
                >
                  {aiLoading ? (
                    <>
                      <span className="animate-spin mr-1">⌛</span> Synthesizing Plan...
                    </>
                  ) : (
                    <>
                      ✨ Consult Gemini AI
                    </>
                  )}
                </button>
              </div>

              {/* AI Ideas Render Section */}
              {aiLoading && (
                <div className="mt-6 flex flex-col items-center justify-center py-12 px-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4 animate-pulse">
                  <div className="relative flex items-center justify-center border-none">
                    <Activity className="text-amber-500 animate-bounce bg-transparent" size={24} />
                    <span className="absolute flex h-12 w-12 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-black uppercase tracking-wider text-slate-700">Analyzing Regional Market Dynamics...</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-1">Cross-referencing {CATALOGUES[selectedCatalogIdx].name} against South Zone distributor inventories</p>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="mt-6 p-4 rounded-2xl bg-red-50 border border-red-150 text-red-700 flex items-start gap-3">
                  <ShieldAlert className="text-red-500 shrink-0 mt-0.5" size={16} />
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider">AI Operations Advisory Action Failed</h4>
                    <p className="text-xs mt-1 font-medium leading-relaxed">{aiError}</p>
                  </div>
                </div>
              )}

              {aiIdeas && !aiLoading && (
                <div className="mt-8 space-y-4 animate-scaleDown">
                  <div className="flex items-center justify-between border-b pb-2 select-none border-slate-100">
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                      Bespoke AI Optimization Proposals Key-Indicators
                    </span>
                    <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-widest font-mono">
                      RECOMMENDATIONS ACTIVE ({CATALOGUES[selectedCatalogIdx].tag})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiIdeas.map((idea, index) => (
                      <div key={index} className="bg-slate-50/55 hover:bg-white p-5 rounded-2xl border border-slate-200/60 hover:border-slate-300 hover:shadow-xs transition duration-150 flex flex-col justify-between gap-3 font-sans">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2.5">
                            <span className="p-2 bg-white rounded-xl border border-slate-200/80 shadow-xs">
                              {renderAiIcon(idea.icon)}
                            </span>
                            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider leading-snug">
                              {idea.title}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-600 font-medium leading-relaxed select-text">
                            {idea.execution}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Projected Advantage</span>
                          <span className="text-[10px] font-extrabold text-emerald-600 font-mono tracking-wide bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                            {idea.impact}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* 4.4 DYNAMIC MASTER DATA REGISTRY TAB */}
      {activeDashboardTab === 'masters' && (
        <div className="max-w-5xl mx-auto space-y-6 mt-2 animate-fadeIn font-sans pb-10">
          {/* Main Title / Banner */}
          <div className="bg-gradient-to-r from-emerald-650 to-teal-750 text-white rounded-3xl p-6 shadow-md border border-emerald-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Users size={22} className="text-emerald-300" />
                <h2 className="text-xl font-extrabold uppercase tracking-wider">Dynamic Master Data Registry</h2>
              </div>
              <p className="text-xs text-emerald-100 mt-1 max-w-2xl font-medium leading-relaxed">
                Empower your South Zone portal with user-maintained properties. Dynamically manage territory areas, authorized employees / role hierarchies, division head contacts, and custom escalation lists.
              </p>
            </div>
            <div className="px-4 py-2 bg-white/10 rounded-2xl border border-white/20 select-none text-[10px] font-black tracking-widest uppercase text-emerald-50">
              ⚡ LIVE DYNAMIC CONFIG
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* COLUMN 1: Division Head & Territory Areas */}
            <div className="md:col-span-1 space-y-6">
              
              {/* CARD 1: Division Head Configuration */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-2 border-b pb-3 border-slate-100">
                  <UserCheck className="text-emerald-600" size={18} />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Assign Division Head</h3>
                </div>
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 font-medium leading-normal">
                    This designated head serves as approval authority, listed automatically on new distributor creations and operational dashboards.
                  </p>
                  <div className="space-y-1">
                    <label htmlFor="divHeadInputReg" className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      Division Head Name *
                    </label>
                    <input
                      id="divHeadInputReg"
                      type="text"
                      className="w-full px-4 py-2.5 text-xs font-bold border border-slate-300 rounded-xl focus:border-emerald-650 focus:ring-1 focus:ring-emerald-600 outline-none bg-slate-50/50 focus:bg-white animate-none"
                      placeholder="e.g. R.M. Prasad"
                      value={portalConfig.divisionHead || 'R.M. Prasad'}
                      onChange={(e) => handleUpdateDivisionHead(e.target.value)}
                    />
                  </div>
                  <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100/60 flex items-start gap-2">
                    <ShieldCheck size={14} className="text-emerald-650 shrink-0 mt-0.5" />
                    <span className="text-[10px] text-emerald-800 leading-normal font-semibold text-left">
                      Changes propagate immediately across live forms and template records.
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD 2: Territory Areas Registry */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="text-emerald-600" size={18} />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Territory Areas ({areas.length})</h3>
                  </div>
                </div>

                {/* List of current Areas */}
                <div className="max-h-56 overflow-y-auto divide-y border border-slate-150 rounded-xl select-none font-sans">
                  {areas.map((area, idx) => {
                    const isEditing = editingAreaName === area;
                    return (
                      <div key={idx} className="p-2.5 px-3 hover:bg-slate-50 text-xs font-bold text-slate-700 min-h-[40px] flex items-center">
                        {isEditing ? (
                          <div className="space-y-1 w-full text-left">
                            <div className="flex items-center gap-1.5 w-full">
                              <input
                                type="text"
                                className="flex-1 px-2 py-1 text-xs border rounded-lg focus:border-emerald-650 outline-none font-bold bg-white"
                                value={editingAreaInput}
                                onChange={(e) => {
                                  setEditingAreaInput(e.target.value);
                                  setEditingAreaError('');
                                }}
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleRenameArea(area, editingAreaInput)}
                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[9px] uppercase tracking-wide cursor-pointer font-black transition"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAreaName(null);
                                  setEditingAreaInput('');
                                  setEditingAreaError('');
                                }}
                                className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-750 rounded-lg text-[9px] uppercase tracking-wide cursor-pointer font-black transition"
                              >
                                Cancel
                              </button>
                            </div>
                            {editingAreaError && (
                              <p className="text-[9px] text-red-500 font-extrabold flex items-center gap-1">⚠️ {editingAreaError}</p>
                            )}
                          </div>
                        ) : (
                          <div className="flex justify-between items-center w-full">
                            <span>📍 {area}</span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAreaName(area);
                                  setEditingAreaInput(area);
                                  setEditingAreaError('');
                                }}
                                className="text-blue-600 hover:text-blue-800 p-1 font-bold hover:bg-blue-50 rounded text-[10px] uppercase transition cursor-pointer"
                                title="Edit Area Name"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete Territory Area "${area}"?\nMapped stores and managers will lose their region reference.`)) {
                                    handleDeleteArea(area);
                                  }
                                }}
                                className="text-red-550 hover:text-red-750 p-1 font-bold hover:bg-red-550/10 rounded text-[10px] uppercase transition cursor-pointer"
                                title="Delete Area"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {areas.length === 0 && (
                    <p className="p-4 text-center text-xs text-slate-400 font-semibold">No areas found. Add below.</p>
                  )}
                </div>

                {/* Add new Area Form */}
                <form onSubmit={handleAddArea} className="space-y-2 pt-2 border-t border-slate-100">
                  <label htmlFor="newAreaRegInput" className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                    Add New Territory Area
                  </label>
                  {newAreaError && (
                    <p className="text-[10px] text-red-500 font-bold flex items-center gap-1"><AlertTriangle size={10} /> {newAreaError}</p>
                  )}
                  <div className="flex gap-2">
                    <input
                      id="newAreaRegInput"
                      type="text"
                      className="flex-1 px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-xl focus:border-emerald-650 focus:ring-1 focus:ring-emerald-600 outline-none"
                      placeholder="e.g. TN Coimbatore 2"
                      value={newAreaReg}
                      onChange={(e) => setNewAreaReg(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-xl shadow cursor-pointer transition active:scale-95"
                    >
                      Add
                    </button>
                  </div>
                </form>
              </div>

              {/* CARD 3: Employee Access & Role Portal */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-2 border-b pb-3 border-slate-100">
                  <UserCheck className="text-emerald-600" size={18} />
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Employee Login Session</h3>
                </div>
                
                {loggedEmployee ? (
                  <div className="space-y-4">
                    <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-2 text-left">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">🟢 Session Active</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold">
                          {loggedEmployee.role}
                        </span>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 leading-tight">
                        {loggedEmployee.name}
                      </p>
                      <div className="text-[10px] font-bold text-slate-600 space-y-1">
                        <div>📍 <span className="uppercase text-[9px] text-slate-400 font-extrabold">Territory:</span> {loggedEmployee.areaName}</div>
                        <div>🔢 <span className="uppercase text-[9px] text-slate-400 font-extrabold">Code:</span> <span className="font-mono">{loggedEmployee.empCode}</span></div>
                        <div className="truncate">📧 <span className="uppercase text-[9px] text-slate-400 font-extrabold">Mail:</span> <span className="font-mono text-slate-500">{loggedEmployee.toMail}</span></div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-100 flex items-start gap-2">
                      <ShieldAlert size={14} className="text-emerald-650 shrink-0 mt-0.5" />
                      <span className="text-[10px] text-slate-600 leading-normal font-medium text-left">
                        <strong>Scope Restriction Inforced:</strong> You are currently viewing the South Zone command portal mapped specifically to <strong>{loggedEmployee.areaName}</strong>. Global dashboard aggregations and store access are restricted.
                      </span>
                    </div>

                    <button 
                      type="button"
                      onClick={() => onSetLoggedEmployee && onSetLoggedEmployee(null)}
                      className="w-full py-2.5 bg-red-50 hover:bg-red-500 hover:text-white border border-red-250 hover:border-red-500 text-red-650 text-xs font-bold rounded-xl transition-all cursor-pointer text-center"
                    >
                      Clear Session (All-Access)
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-amber-50/70 border border-amber-150/80 rounded-2xl space-y-1 text-left select-none">
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-800">👑</span>
                        <span className="text-[10px] font-black uppercase text-amber-900 tracking-wider">Super Zonal Access</span>
                      </div>
                      <p className="text-[11px] text-amber-850 font-bold leading-normal">
                        You have unfiltered South Zone oversight. Track active partners and configure master variables across all regions.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="portalEmpLoginSel" className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                        Select Employee Login
                      </label>
                      <select 
                        id="portalEmpLoginSel"
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
                        defaultValue=""
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            const empList = portalConfig.employees || managersData;
                            const found = empList.find(emp => emp.empCode === val);
                            if (found && onSetLoggedEmployee) {
                              onSetLoggedEmployee(found);
                            }
                          }
                        }}
                      >
                        <option value="">-- Choose Profile to Log In --</option>
                        {(portalConfig.employees || managersData).map(emp => (
                          <option key={emp.empCode} value={emp.empCode}>
                            {emp.name} ({emp.role === 'Zonal Manager' ? 'Zonal Manager' : emp.areaName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="text-[10px] font-semibold text-slate-400 leading-normal">
                      💡 Select any representative from the drop-down (or click "Log In" in the registry list) to filter the operational dashboards on their mapped territory.
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* COLUMN 2 & 3: Employees/Managers Registry */}
            <div className="md:col-span-2 space-y-6">
              <div className={`bg-white rounded-3xl border p-6 space-y-4 transition-all duration-300 ${
                editingEmpCode && editingEmpCode !== 'ADD' 
                  ? 'border-blue-400 ring-4 ring-blue-50 shadow-lg scale-[1.002]' 
                  : 'border-slate-200 shadow-sm'
              }`}>
                <div className="flex items-center justify-between border-b pb-3 border-slate-100">
                  <div className="flex items-center gap-2">
                    <Users className={`${editingEmpCode && editingEmpCode !== 'ADD' ? 'text-blue-600 animate-pulse' : 'text-emerald-600'}`} size={18} />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                      {editingEmpCode && editingEmpCode !== 'ADD' ? (
                        <span>✏️ Editing Operator Profile ({editingEmpCode})</span>
                      ) : (
                        <span>Employees / Area Managers Registry ({(portalConfig.employees || managersData).length})</span>
                      )}
                    </h3>
                  </div>
                  {!editingEmpCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEmpCode('ADD');
                        setEmpCodeReg('');
                        setEmpNameReg('');
                        setEmpRoleReg('Area Manager');
                        setEmpAreaReg(areas[0] || 'South Zone');
                        setEmpToMailReg('');
                        setEmpToMail1Reg('');
                        setEmpCcMailReg('');
                        setEmpRegError('');
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold text-white rounded-xl shadow cursor-pointer flex items-center gap-1 transition active:scale-95 animate-none"
                    >
                      <Plus size={13} /> Add Employee
                    </button>
                  )}
                </div>

                {/* Inline Editing/Adding Form */}
                {editingEmpCode && (
                  <form onSubmit={handleSaveEmployee} className={`p-5 rounded-2xl border transition duration-200 space-y-4 ${
                    editingEmpCode === 'ADD' 
                      ? 'bg-emerald-50/20 border-emerald-100/60' 
                      : 'bg-blue-50/20 border-blue-150/60'
                  }`}>
                    <div className="flex justify-between items-center border-b pb-2 border-slate-100">
                      <h4 className={`text-xs font-black uppercase tracking-widest ${
                        editingEmpCode === 'ADD' ? 'text-emerald-800' : 'text-blue-800'
                      }`}>
                        {editingEmpCode === 'ADD' ? '➕ Register New Employee Profile' : `✏️ Edit Profile: ${editingEmpCode}`}
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmpCode(null);
                          setEmpCodeReg('');
                          setEmpNameReg('');
                          setEmpRoleReg('Area Manager');
                          setEmpAreaReg('');
                          setEmpToMailReg('');
                          setEmpToMail1Reg('');
                          setEmpCcMailReg('');
                          setEmpRegError('');
                        }}
                        className="text-[10px] font-black text-slate-500 hover:text-slate-800 uppercase cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    {empRegError && (
                      <p className="text-[11px] text-red-500 font-bold flex items-center gap-1.5 bg-white border border-red-150 p-2 rounded-xl text-left">
                        <AlertTriangle size={12} className="text-red-550" /> {empRegError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-500 tracking-wider mb-1 font-sans text-left">Employee ID Code *</label>
                        <input
                          type="text"
                          required
                          disabled={editingEmpCode !== 'ADD'}
                          placeholder="e.g. CL-009988"
                          className="w-full px-3 py-2 text-xs font-bold uppercase border border-slate-300 bg-white disabled:bg-slate-100 rounded-xl outline-none"
                          value={empCodeReg}
                          onChange={(e) => setEmpCodeReg(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans text-left">Employee Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empNameReg}
                          onChange={(e) => setEmpNameReg(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans text-left">Portal System Role *</label>
                        <select
                          className="w-full px-3 py-2 text-xs font-bold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empRoleReg}
                          onChange={(e) => setEmpRoleReg(e.target.value)}
                        >
                          <option value="Area Manager">Area Manager (AM)</option>
                          <option value="Zonal Manager">Zonal Manager (ZM)</option>
                          <option value="Division Head">Division Head (DH)</option>
                          <option value="Representative">Representative</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans">Responsible Territory Area *</label>
                        <select
                          className="w-full px-3 py-2 text-xs font-bold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empAreaReg}
                          onChange={(e) => setEmpAreaReg(e.target.value)}
                        >
                          <option value="">-- Assign Territory Area --</option>
                          {areas.map(area => (
                            <option key={area} value={area}>{area}</option>
                          ))}
                          <option value="South Zone">South Zone (Global)</option>
                          <option value="Other">Other / Custom</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans">Primary Routing Email *</label>
                        <input
                          type="email"
                          required
                          placeholder="e.g. manager@tvsmotor.com"
                          className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empToMailReg}
                          onChange={(e) => setEmpToMailReg(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans">Secondary Routing Emails (comma-separated)</label>
                        <input
                          type="text"
                          placeholder="e.g. backup@tvsmotor.com, sales@tvsmotor.com"
                          className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empToMail1Reg}
                          onChange={(e) => setEmpToMail1Reg(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-555 tracking-wider mb-1 font-sans">Carbon Copy (CC) Email Route</label>
                        <input
                          type="text"
                          placeholder="e.g. zonalhead@tvsmotor.com"
                          className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-xl outline-none"
                          value={empCcMailReg}
                          onChange={(e) => setEmpCcMailReg(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmpCode(null);
                          setEmpCodeReg('');
                          setEmpNameReg('');
                          setEmpRoleReg('Area Manager');
                          setEmpAreaReg('');
                          setEmpToMailReg('');
                          setEmpToMail1Reg('');
                          setEmpCcMailReg('');
                          setEmpRegError('');
                        }}
                        className="px-4 py-2 border text-xs font-black text-slate-700 bg-white hover:bg-slate-50 border-slate-200 rounded-xl transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className={`px-5 py-2 text-xs font-black text-white rounded-xl shadow cursor-pointer transition active:scale-[0.98] ${
                          editingEmpCode === 'ADD' 
                            ? 'bg-emerald-600 hover:bg-emerald-700' 
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        {editingEmpCode === 'ADD' ? 'Register Employee' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Employee List Table */}
                <div className="overflow-x-auto border rounded-2xl select-none">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <th className="py-2.5 px-3">EMP Code</th>
                        <th className="py-2.5 px-3">Full Name</th>
                        <th className="py-2.5 px-3">Role</th>
                        <th className="py-2.5 px-3">Assigned Area</th>
                        <th className="py-2.5 px-3">Routing Route Configuration</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y font-medium text-slate-600">
                      {(portalConfig.employees || managersData).map((emp, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition duration-150">
                          <td className="py-2.5 px-3 font-mono text-[10px] font-bold text-slate-800">{emp.empCode}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{emp.name}</td>
                          <td className="py-2.5 px-3">
                            <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200/50 text-[10px] font-bold text-slate-705 uppercase">
                              {emp.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-700">📌 {emp.areaName}</td>
                          <td className="py-2.5 px-3 text-[10px] leading-tight space-y-0.5">
                            <div><strong className="text-slate-400 font-bold uppercase text-[8px]">TO:</strong> <span className="font-mono text-slate-600">{emp.toMail}</span></div>
                            {emp.toMail1 && <div><strong className="text-slate-400 font-bold uppercase text-[8px]">ALT:</strong> <span className="font-mono text-slate-500">{emp.toMail1}</span></div>}
                            {emp.ccMail && <div><strong className="text-slate-400 font-bold uppercase text-[8px]">CC:</strong> <span className="font-mono text-slate-500">{emp.ccMail}</span></div>}
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                            {loggedEmployee?.empCode === emp.empCode ? (
                              <span className="inline-block px-2.5 py-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg select-none mr-1">
                                🟢 Logged In
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onSetLoggedEmployee) {
                                    onSetLoggedEmployee(emp);
                                  }
                                }}
                                className="px-2.5 py-1 text-[10px] font-bold text-emerald-600 hover:text-white bg-emerald-50 hover:bg-emerald-600 border border-emerald-100 rounded-lg transition mr-1"
                                title={`Authenticate as ${emp.name}`}
                              >
                                Log In
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmpCode(emp.empCode);
                                setEmpCodeReg(emp.empCode);
                                setEmpNameReg(emp.name);
                                setEmpRoleReg(emp.role);
                                setEmpAreaReg(emp.areaName);
                                setEmpToMailReg(emp.toMail);
                                setEmpToMail1Reg(emp.toMail1 || '');
                                setEmpCcMailReg(emp.ccMail || '');
                                setEmpRegError('');
                              }}
                              className="px-2.5 py-1 text-[10px] font-bold text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 rounded-lg transition"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Are you sure you want to remove ${emp.name} from the Employee Registry?`)) {
                                  handleDeleteEmployee(emp.empCode);
                                }
                              }}
                              className="px-2.5 py-1 text-[10px] font-bold text-red-650 hover:text-white bg-red-50 hover:bg-red-600 border border-red-100 rounded-lg transition"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

      {/* FOOTER CONTROLS AND ADMIN ENTRY */}
      <div className="flex flex-col items-center justify-center p-6 gap-3 select-none text-center">
        <h3 className="text-slate-400 font-semibold tracking-widest text-xs uppercase">
          Future Accessories LLP | South Zone Partner
        </h3>
        <button 
          onClick={() => setShowAdminModal(true)}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition-colors bg-white hover:bg-slate-50 border rounded-full px-4 py-1.5 shadow-sm"
        >
          <Settings2 size={13} /> Manage News & Broadcast Info
        </button>
      </div>

      {/* --- POPUPS & MODALS --- */}

      {/* 1. ADMIN CONFIG POPUP */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-filter backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 shadow-2xl border max-w-md w-full relative"
          >
            <div className="flex items-center gap-3 border-b pb-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
                <Settings size={20} />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-tight">Admin System Updates</h3>
                <p className="text-xs text-slate-500">Configure global broadcasts & announcements</p>
              </div>
            </div>

            {!isAdminLoggedIn ? (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label htmlFor="adminPinInput" className="block text-xs font-bold text-slate-700 uppercase mb-1">Enter Admin Access PIN (Default: 1234)</label>
                  <input 
                    id="adminPinInput"
                    type="password"
                    placeholder="Enter PIN..."
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    className="w-full px-4 py-2 border rounded-xl bg-slate-50 focus:border-indigo-500 focus:bg-white outline-none"
                    autoFocus
                  />
                  {adminError && <p className="text-xs text-red-500 font-bold mt-1.5 flex items-center gap-1"><AlertTriangle size={12} /> {adminError}</p>}
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button type="button" onClick={() => setShowAdminModal(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-50 border hover:bg-slate-100 rounded-xl transition">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow transition">
                    Authenticate
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div>
                  <label htmlFor="newsTickerInput" className="block text-xs font-bold text-slate-700 uppercase mb-1">Scrolling News Announcement</label>
                  <input 
                    id="newsTickerInput"
                    type="text"
                    value={adminTicker}
                    onChange={(e) => setAdminTicker(e.target.value)}
                    className="w-full px-4 py-2 text-sm border rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="modalAnnouncementInput" className="block text-xs font-bold text-slate-700 uppercase mb-1">Welcome Popup Warning Description</label>
                  <textarea 
                    id="modalAnnouncementInput"
                    rows={4}
                    value={adminWelcome}
                    onChange={(e) => setAdminWelcome(e.target.value)}
                    className="w-full px-4 py-2 text-sm border rounded-xl resize-none"
                  />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button type="button" onClick={() => { setIsAdminLoggedIn(false); setAdminPin(''); }} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-xl border">
                    Back
                  </button>
                  <button type="button" onClick={handleSaveAdminConfig} className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow shadow-blue-200">
                    Publish updates
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* 2. SPECIFIC WELCOME POPUP MODAL */}
      {showWelcomePopup && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-filter backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 shadow-2xl border max-w-md w-full text-center relative"
          >
            <div className="text-3xl mb-2">📢</div>
            <h3 className="text-xl font-black text-blue-600">Regional Announcement</h3>
            <div className="h-0.5 w-16 bg-blue-600 mx-auto my-3"></div>
            <p className="text-sm text-slate-600 leading-relaxed font-semibold mb-6">
              {portalConfig.welcomeNotification}
            </p>
            <button 
              onClick={() => setShowWelcomePopup(false)}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-700 hover:scale-[1.01] active:scale-[0.98] transition font-bold text-white rounded-2xl text-sm shadow-md shadow-blue-100"
            >
              Acknowledge & Access Command Center
            </button>
          </motion.div>
        </div>
      )}

      {/* 3. FLIPBOOKS CATALOGUE OVERLAY */}
      {showCatalogModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-filter backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 shadow-2xl border max-w-xl w-full relative"
          >
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <div className="flex items-center gap-3">
                <BookOpen className="text-blue-600" size={20} />
                <h3 className="text-lg font-extrabold text-slate-900">Official Product Catalogues</h3>
              </div>
              <button 
                onClick={() => setShowCatalogModal(false)}
                className="text-slate-400 hover:text-slate-700 transition"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
              {CATALOGUES.map((cat, i) => (
                <a 
                  key={i}
                  href={cat.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:border-slate-300 bg-slate-50 hover:bg-white transition shadow-sm group"
                >
                  <div className="flex items-center gap-4">
                    <span className={`inline-flex px-2 py-1 rounded-lg text-[10px] font-extrabold text-white bg-gradient-to-br ${cat.color} uppercase shadow-sm`}>
                      {cat.tag}
                    </span>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">{cat.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{cat.desc}</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all duration-150" />
                </a>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* 4. HEADQUARTERS SUPPORT INCIDENT REAL-TIME MONITOR */}
      {showSupportDeck && (() => {
        const allSupportTickets: any[] = [];
        distributors.forEach(dist => {
          if (dist.supportIssues && dist.supportIssues.length > 0) {
            dist.supportIssues.forEach(t => {
              allSupportTickets.push({
                ...t,
                distributorCode: dist.code,
                distributorName: dist.name,
                distributorArea: dist.area
              });
            });
          }
        });

        const handleDeleteIncident = (storeCode: string, id: string) => {
          setCustomConfirm({
            isOpen: true,
            title: "Delete Incident Escalation",
            message: "Are you sure you want to delete this incident escalation?",
            confirmText: "Confirm Delete",
            isDanger: true,
            onConfirm: () => {
              const nextDists = distributors.map(dist => {
                if (dist.code === storeCode) {
                  const nextIssues = (dist.supportIssues || []).filter(item => item.id !== id);
                  return {
                    ...dist,
                    supportIssues: nextIssues
                  };
                }
                return dist;
              });
              onUpdateDistributors(nextDists);
              setCustomConfirm(null);
            }
          });
        };

        return (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-filter backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl shadow-2xl border border-slate-200 text-slate-800 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-[fadeIn_0.25s_ease-out]"
            >
              {/* Header */}
              <div className="p-6 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="text-amber-500 animate-pulse" size={24} />
                  <div>
                    <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                      AAS South Zone Support Desk <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded font-bold uppercase tracking-wider animate-bounce">HQ Operations</span>
                    </h3>
                    <p className="text-xs text-slate-300 font-medium">Headquarters escalation, incident monitoring, and material shortage triage panel</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowSupportDeck(false);
                    setEditingTicketId(null);
                    setEditingTicketStoreCode(null);
                    setHoActionText('');
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-150 shadow"
                >
                  Close Deck
                </button>
              </div>

              {/* Filter and stats segment */}
              <div className="p-5 border-b bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans shrink-0">
                <div className="flex gap-2 flex-wrap text-center md:text-left">
                  <div className="bg-white border rounded-xl px-4 py-2 shadow-xs text-xs font-bold leading-tight text-slate-500">
                    Total Active Incidents: <span className="text-slate-900 font-black">{allSupportTickets.length}</span>
                  </div>
                  <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-2 shadow-xs text-xs font-bold leading-tight text-red-650">
                    Open Tickets: <span className="text-red-700 font-black">{allSupportTickets.filter(t => t.status === 'OPEN').length}</span>
                  </div>
                  <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-2 shadow-xs text-xs font-bold leading-tight text-amber-655">
                    In Progress: <span className="text-amber-700 font-black">{allSupportTickets.filter(t => t.status === 'IN PROGRESS').length}</span>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 shadow-xs text-xs font-bold leading-tight text-emerald-655">
                    Resolved: <span className="text-emerald-700 font-black">{allSupportTickets.filter(t => t.status === 'RESOLVED').length}</span>
                  </div>
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                  <select 
                    value={supportStatusFilter} 
                    onChange={(e: any) => setSupportStatusFilter(e.target.value)}
                    className="flex-1 md:w-36 px-3 py-1.5 border rounded-xl text-xs font-bold bg-white"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="OPEN">Open Incidents</option>
                    <option value="IN PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>

                  <select 
                    value={supportPriorityFilter} 
                    onChange={(e: any) => setSupportPriorityFilter(e.target.value)}
                    className="flex-1 md:w-40 px-3 py-1.5 border rounded-xl text-xs font-bold bg-white"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="LOW">🔵 Low</option>
                    <option value="MEDIUM">🟢 Medium</option>
                    <option value="HIGH">🟡 High</option>
                    <option value="CRITICAL">🔴 Critical</option>
                  </select>
                </div>
              </div>

              {/* List and detail segment */}
              <div className="flex-grow overflow-y-auto p-6 space-y-4">
                {allSupportTickets.length === 0 ? (
                  <div className="p-16 text-center text-slate-400">
                    <AlertTriangle className="mx-auto text-slate-300 opacity-30 mb-3" size={48} />
                    <p className="font-bold text-sm">Pristine Incident Records</p>
                    <p className="text-xs mt-1">There are no support queries or material shortages registered across the entire dealer network!</p>
                  </div>
                ) : (
                  allSupportTickets
                    .filter(t => supportStatusFilter === 'ALL' || t.status === supportStatusFilter)
                    .filter(t => supportPriorityFilter === 'ALL' || t.priority === supportPriorityFilter)
                    .map((t) => {
                      const isEditing = editingTicketId === t.id;
                      return (
                        <div key={t.id} className="p-5 border rounded-2xl bg-slate-50/50 hover:bg-white transition duration-150 space-y-3 font-sans shadow-sm">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b pb-2">
                            <div>
                              <div className="text-xs font-bold text-blue-600 flex items-center gap-1">
                                <span>Dealer {t.distributorCode}</span> • <span>{t.distributorName}</span> • <span className="font-semibold text-slate-400">{t.distributorArea}</span>
                              </div>
                              <h4 className="text-sm font-black text-slate-900 mt-0.5">{t.title}</h4>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                t.priority === 'CRITICAL' ? 'bg-red-50 text-red-700 border border-red-100' :
                                t.priority === 'HIGH' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                t.priority === 'MEDIUM' ? 'bg-green-50 text-green-700 border border-green-100' :
                                'bg-blue-50 text-blue-700 border border-blue-100'
                              }`}>
                                {t.priority}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                {t.category}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                t.status === 'OPEN' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 animate-pulse' :
                                t.status === 'IN PROGRESS' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              }`}>
                                ● {t.status}
                              </span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 font-semibold leading-relaxed">
                            {t.description}
                          </p>

                          {/* Existing Action Taken */}
                          {t.actionTaken && !isEditing && (
                            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 font-semibold">
                              <span className="font-black text-emerald-950">✓ HO RESOLUTION ACTION NOTES ({t.lastUpdated}): </span>
                              {t.actionTaken}
                            </div>
                          )}

                          {/* Edit block */}
                          {isEditing ? (
                            <div className="p-4 bg-slate-100 border rounded-xl space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-[10px] font-black uppercase text-slate-600 tracking-wider">✍️ Write HO Official Action & Resolution Note</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold">Update Status:</span>
                                  <select 
                                    value={ticketResolutionStatus} 
                                    onChange={(e: any) => setTicketResolutionStatus(e.target.value)}
                                    className="px-2 py-0.5 border rounded bg-white text-xs font-bold shadow-sm"
                                  >
                                    <option value="OPEN">🔵 OPEN</option>
                                    <option value="IN PROGRESS">🟡 IN PROGRESS</option>
                                    <option value="RESOLVED">🟢 RESOLVED</option>
                                  </select>
                                </div>
                              </div>
                              <textarea 
                                rows={2}
                                value={hoActionText}
                                onChange={(e) => setHoActionText(e.target.value)}
                                placeholder="Describe the action taken (e.g., parts dispatched, ledger adjustments finalized)..."
                                className="w-full px-3 py-1.5 border rounded-lg text-xs bg-white resize-none outline-none focus:border-slate-400"
                              />
                              <div className="flex justify-end gap-1.5">
                                <button 
                                  onClick={() => setEditingTicketId(null)}
                                  className="px-3 py-1 text-[10px] font-bold bg-white text-slate-600 border rounded"
                                >
                                  Cancel
                                </button>
                                <button 
                                  onClick={() => {
                                    if (!hoActionText.trim()) {
                                      alert("Please describe the action taken first!");
                                      return;
                                    }
                                    const nextDists = distributors.map(dist => {
                                      if (dist.code === t.distributorCode) {
                                        const nextIssues = (dist.supportIssues || []).map(issue => {
                                          if (issue.id === t.id) {
                                            return {
                                              ...issue,
                                              status: ticketResolutionStatus,
                                              actionTaken: hoActionText.trim(),
                                              lastUpdated: new Date().toLocaleDateString()
                                            };
                                          }
                                          return issue;
                                        });
                                        return {
                                          ...dist,
                                          supportIssues: nextIssues
                                        };
                                      }
                                      return dist;
                                    });
                                    onUpdateDistributors(nextDists);
                                    setEditingTicketId(null);
                                    setEditingTicketStoreCode(null);
                                    setHoActionText('');
                                  }}
                                  className="px-3 py-1 text-[10px] font-bold bg-slate-900 text-white rounded"
                                >
                                  Submit Official Action
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase mt-1 border-t pt-2 max-w-full">
                              <span>Incident recorded: {t.dateReported}</span>
                              <div className="flex items-center gap-3">
                                <button 
                                  onClick={() => {
                                    setEditingTicketId(t.id);
                                    setEditingTicketStoreCode(t.distributorCode);
                                    setHoActionText(t.actionTaken || '');
                                    setTicketResolutionStatus(t.status);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 transition cursor-pointer"
                                >
                                  {t.actionTaken ? '✏️ Edit Dispatch Action' : '💬 Take Action / Dispatch'}
                                </button>
                                <button 
                                  onClick={() => handleDeleteIncident(t.distributorCode, t.id)}
                                  className="text-red-500 hover:text-red-700 transition cursor-pointer"
                                >
                                  ✕ Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                )}
              </div>

              {/* Footer informational */}
              <div className="p-4 border-t bg-slate-50 shrink-0 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none select-none">
                ⚠️ CONFIDENTIAL INTERNAL NETWORK OPERATION • RE-SYNCING CHANGES INSTANTLY TO GOOGLE CLOUD VIA CLOUD_URL DIRECTIVE
              </div>
            </motion.div>
          </div>
        );
      })()}

      {/* 5. FIELD VISIT ENTRY PORTAL MODAL */}
      {showVisitPortal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-filter backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-8">
          <motion.div 
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl shadow-2xl border border-slate-200 text-slate-800 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-[fadeIn_0.25s_ease-out]"
          >
            {/* Header */}
            <div className="p-6 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-3">
                <Calendar className="text-purple-400" size={24} />
                <div>
                  <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                    AAS South Zone Representative Visit Entry Registry
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">Record inspector field observations, log dealer stock checks, and manage actions across the 41-store network</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowVisitPortal(false);
                  resetVPortForm();
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-black uppercase tracking-wider transition shadow cursor-pointer text-xs font-semibold"
              >
                Close Portal
              </button>
            </div>

            {/* Sub-tabs banner */}
            <div className="p-4 border-b bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0 font-sans select-none">
              <div className="flex border bg-slate-200/60 p-1 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setVisitPortalTab('logs')}
                  className={`flex items-center gap-1.5 px-4.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition cursor-pointer ${visitPortalTab === 'logs' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <ClipboardCheck size={13} className="text-purple-500" /> 📋 Consolidated Logs ({allVisits.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVisitPortalTab('form');
                    if (!editingVisitId) resetVPortForm();
                  }}
                  className={`flex items-center gap-1.5 px-4.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition cursor-pointer ${visitPortalTab === 'form' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <Plus size={13} className="text-emerald-500" /> {editingVisitId ? '✏️ Edit Visit Log' : '✍️ Log New Field Visit'}
                </button>
              </div>

              {visitPortalTab === 'logs' && (
                <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
                  <div className="relative flex-1 sm:w-60">
                    <Search className="absolute left-3 top-2 text-slate-400" size={15} />
                    <input 
                      type="text"
                      placeholder="Search log records..."
                      value={vPortSearchQuery}
                      onChange={(e) => setVPortSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-1.5 text-xs border rounded-xl bg-white outline-none focus:border-slate-400"
                    />
                  </div>
                  {allVisits.length > 0 && (
                    <button 
                      onClick={handleExportVPortVisits}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-black uppercase tracking-widest cursor-pointer text-slate-700"
                      title="Download full CSV report of visits"
                    >
                      <Download size={12} /> Export CSV
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Core Body Section */}
            <div className="flex-grow overflow-y-auto p-6">
              {visitPortalTab === 'form' ? (
                <form onSubmit={handleSaveVPortVisit} className="bg-slate-50 border p-6 rounded-3xl space-y-4 max-w-4xl mx-auto shadow-sm">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5 border-b pb-3 mb-2 font-sans">
                    <ClipboardCheck size={16} className="text-purple-600" />
                    {editingVisitId ? '✏️ Edit Visitor Report Log' : '✍️ Record Representative Field Visit Report'}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans">
                    <div>
                      <label htmlFor="vPortDistSelector" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Target Distributor / Store</label>
                      <select 
                        id="vPortDistSelector"
                        value={vPortDistCode}
                        onChange={(e) => {
                          const code = e.target.value;
                          setVPortDistCode(code);
                          const targetDist = distributors.find(d => d.code === code);
                          if (targetDist) {
                            const mgr = getDynamicManager(targetDist.area);
                            setVPortVisitorName(mgr.name);
                          } else {
                            setVPortVisitorName('');
                          }
                        }}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
                        required
                        disabled={!!editingVisitId}
                      >
                        <option value="">-- Select Store Code --</option>
                        {employeeDistributors.map(d => (
                          <option key={d.code} value={d.code}>
                            {d.code} - {d.name} ({d.town})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="vPortVisitorNameInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Representative Name</label>
                      <input 
                        id="vPortVisitorNameInput"
                        type="text"
                        placeholder="e.g., Suresh Kumar / ASM"
                        value={vPortVisitorName}
                        onChange={(e) => setVPortVisitorName(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
                        required
                      />
                      {loggedEmployee && (
                        <p className="text-[9px] text-emerald-650 font-bold mt-1">
                          👤 Prefilled from active session ({loggedEmployee.name})
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
                    <div>
                      <label htmlFor="vPortVisitDateInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Date of Visit</label>
                      <input 
                        id="vPortVisitDateInput"
                        type="date"
                        value={vPortVisitDate}
                        onChange={(e) => setVPortVisitDate(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="vPortPurposeInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Purpose of Visit</label>
                      <select 
                        id="vPortPurposeInput"
                        value={vPortPurpose}
                        onChange={(e) => setVPortPurpose(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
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

                    <div className="flex items-center pt-5 pl-1">
                      <label htmlFor="vPortStockVerifiedCheckbox" className="inline-flex items-center gap-2 cursor-pointer font-bold text-xs uppercase text-slate-700 select-none">
                        <input 
                          id="vPortStockVerifiedCheckbox"
                          type="checkbox"
                          checked={vPortStockVerified}
                          onChange={(e) => setVPortStockVerified(e.target.checked)}
                          className="h-4 w-4 text-blue-600 rounded border-slate-300 accent-blue-600 cursor-pointer"
                        />
                        <span>Physical Stock Verified?</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans">
                    <div>
                      <label htmlFor="vPortStatusSelector" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Visit Status</label>
                      <select 
                        id="vPortStatusSelector"
                        value={vPortStatus}
                        onChange={(e: any) => setVPortStatus(e.target.value)}
                        className="w-full px-3 py-2 border rounded-xl text-xs font-semibold bg-white outline-none focus:border-slate-400"
                      >
                        <option value="COMPLETED">✅ COMPLETED / AUDITED</option>
                        <option value="PLANNED">📅 PLANNED / SCHEDULED</option>
                      </select>
                    </div>
                  </div>

                  <div className="font-sans">
                    <label htmlFor="vPortNotesInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Key Observation Notes & Remarks</label>
                    <textarea 
                      id="vPortNotesInput"
                      rows={3}
                      placeholder="Record detailed stocks, parts, or general order discussions..."
                      value={vPortNotes}
                      onChange={(e) => setVPortNotes(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white resize-none outline-none focus:border-slate-400"
                      required
                    />
                  </div>

                  <div className="font-sans">
                    <label htmlFor="vPortActionItemsInput" className="block text-[11px] font-black text-slate-600 uppercase tracking-wide mb-1">Action Items / Next Steps (Optional)</label>
                    <input 
                      id="vPortActionItemsInput"
                      type="text"
                      placeholder="e.g., Dispatch 20 units JCN stock, update credit log"
                      value={vPortActionItems}
                      onChange={(e) => setVPortActionItems(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-xs bg-white outline-none focus:border-slate-400"
                    />
                  </div>

                  {/* GLOBAL RETAILERS MET SECTION */}
                  <div className="border border-slate-200 bg-slate-50 p-4 rounded-3xl space-y-3 font-sans">
                    <div className="flex items-center justify-between border-b pb-2 select-none">
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-purple-600 shrink-0" />
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                            Retailers Met / Market Visits ({vPortRetailers.length})
                          </h4>
                          <p className="text-[10px] text-slate-500 font-semibold leading-none mt-1">Record spot retailer stock orders and cash collections during distributor market visits</p>
                        </div>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => setShowVPortAddRetailerForm(!showVPortAddRetailerForm)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-black uppercase tracking-wider rounded-xl transition border border-purple-100 cursor-pointer select-none"
                      >
                        {showVPortAddRetailerForm ? <X size={11} /> : <Plus size={11} />}
                        {showVPortAddRetailerForm ? "Close Input" : "Add Retailer Log"}
                      </button>
                    </div>

                    {/* Form to add a new retailer inside global modal */}
                    {showVPortAddRetailerForm && (
                      <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-2.5 shadow-xs animate-[fadeIn_0.15s_ease-out]">
                        <h5 className="text-[10px] font-black uppercase tracking-widest text-purple-600">Enter Visited Outlet Details</h5>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Retailer Name *</label>
                            <input
                              type="text"
                              placeholder="e.g. Sona Motors"
                              value={vRetName}
                              onChange={(e) => setVRetName(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Area / Local Town</label>
                            <input
                              type="text"
                              placeholder="e.g. Gandhinagar"
                              value={vRetArea}
                              onChange={(e) => setVRetArea(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Contact Call (Optional)</label>
                            <input
                              type="text"
                              placeholder="e.g. +91 94432 XXXXX"
                              value={vRetPhone}
                              onChange={(e) => setVRetPhone(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Proposed Stock Order (Qty units)</label>
                            <input
                              type="number"
                              placeholder="e.g. 20"
                              value={vRetStock}
                              onChange={(e) => setVRetStock(e.target.value === '' ? '' : Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Cash / Outstanding Collection Received (₹)</label>
                            <input
                              type="number"
                              placeholder="e.g. 3500"
                              value={vRetColl}
                              onChange={(e) => setVRetColl(e.target.value === '' ? '' : Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[9px] font-black text-slate-500 uppercase mb-0.5">Direct Market Observations & Feedback</label>
                          <input
                            type="text"
                            placeholder="e.g. Wants faster replacement of tyre stock"
                            value={vRetRemarks}
                            onChange={(e) => setVRetRemarks(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50 outline-none focus:bg-white font-medium"
                          />
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (!vRetName.trim()) {
                                alert("Retailer Spares Outlet name is required");
                                return;
                              }
                              const item: any = {
                                id: 'ret_' + Date.now(),
                                name: vRetName.trim(),
                                area: vRetArea.trim() || 'Local Area',
                                phone: vRetPhone.trim() || undefined,
                                stockOrderedQty: vRetStock !== '' ? Number(vRetStock) : undefined,
                                collectionAmt: vRetColl !== '' ? Number(vRetColl) : undefined,
                                remarks: vRetRemarks.trim() || undefined
                              };
                              setVPortRetailers(prev => [...prev, item]);
                              // clear states
                              setVRetName('');
                              setVRetArea('');
                              setVRetPhone('');
                              setVRetStock('');
                              setVRetColl('');
                              setVRetRemarks('');
                              setShowVPortAddRetailerForm(false);
                            }}
                            className="px-4 py-1.5 bg-purple-750 hover:bg-purple-855 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition cursor-pointer"
                          >
                            Add Visited Outlet
                          </button>
                        </div>
                      </div>
                    )}

                    {/* List of currently added retailers inside global form */}
                    {vPortRetailers.length === 0 ? (
                      <p className="text-[10px] text-slate-400 italic text-center py-3 bg-white border border-dashed rounded-2xl select-none">
                        No retailers registered for this market visit report yet. Click 'Add Retailer Log' to document client outlets met.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border rounded-xl bg-white max-w-full">
                        <table className="w-full text-left text-xs min-w-[550px]">
                          <thead>
                            <tr className="bg-slate-50 text-[9px] font-black text-slate-500 uppercase border-b select-none">
                              <th className="py-2 px-3">Retailer Spares Outlet Name</th>
                              <th className="py-2 px-3">Location Area</th>
                              <th className="py-2 px-3 text-center">Ordered Stock</th>
                              <th className="py-2 px-3 text-right">Payment Spot</th>
                              <th className="py-2 px-3">Remarks & Feedback</th>
                              <th className="py-2 px-3 text-right w-10">Remove</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                            {vPortRetailers.map((r) => (
                              <tr key={r.id} className="hover:bg-slate-50/50">
                                <td className="py-2 px-3 text-slate-900 font-bold">{r.name}</td>
                                <td className="py-2 px-3 text-slate-500 text-[10px]">{r.area}</td>
                                <td className="py-2 px-3 text-center text-blue-600 font-mono text-[10px]">{r.stockOrderedQty !== undefined ? `${r.stockOrderedQty} units` : '—'}</td>
                                <td className="py-2 px-3 text-right text-emerald-600 font-mono text-[10px]">{r.collectionAmt !== undefined ? `₹${r.collectionAmt.toLocaleString('en-IN')}` : '—'}</td>
                                <td className="py-2 px-3 max-w-[180px] truncate text-[10px] text-slate-450 font-medium" title={r.remarks}>{r.remarks || '—'}</td>
                                <td className="py-2 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setVPortRetailers(prev => prev.filter(item => item.id !== r.id))}
                                    className="p-1 text-slate-400 hover:text-red-650 transition cursor-pointer shadow-none"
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
                      onClick={resetVPortForm}
                      className="px-4 py-2 font-black uppercase text-xs text-slate-600 hover:bg-slate-100 border rounded-xl transition cursor-pointer"
                    >
                      Clear / Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-5 py-2 font-black uppercase text-xs text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition shadow cursor-pointer"
                    >
                      {editingVisitId ? 'Save Visitor Update' : 'Log Field Visit Report'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 font-sans">
                  {(() => {
                    const query = vPortSearchQuery.trim().toLowerCase();
                    const filtered = allVisits.filter(v => {
                      if (!query) return true;
                      return (
                        v.distributorName.toLowerCase().includes(query) ||
                        v.distributorCode.includes(query) ||
                        v.visitorName.toLowerCase().includes(query) ||
                        v.purpose.toLowerCase().includes(query) ||
                        v.notes.toLowerCase().includes(query) ||
                        (v.actionItems && v.actionItems.toLowerCase().includes(query))
                      );
                    });

                    if (filtered.length === 0) {
                      return (
                        <div className="p-16 text-center text-slate-400 border border-dashed rounded-3xl bg-slate-50">
                          <Calendar className="mx-auto text-slate-300 mb-2" size={32} />
                          <p className="font-bold text-sm">No matched visit records found</p>
                          <p className="text-xs">Adjust your search keyword or log the first visit in the next tab.</p>
                        </div>
                      );
                    }

                    return (
                      <div className="bg-white border rounded-3xl overflow-hidden shadow-xs">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs min-w-[900px]">
                            <thead>
                              <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-wider border-b select-none">
                                <th className="py-3 px-5">Date</th>
                                <th className="py-3 px-5">Store / Dealer</th>
                                <th className="py-3 px-5">Representative</th>
                                <th className="py-3 px-5">Purpose</th>
                                <th className="py-3 px-5">Stock Checked?</th>
                                <th className="py-3 px-5">Status</th>
                                <th className="py-3 px-5">Key Observations</th>
                                <th className="py-3 px-5">Action Items</th>
                                <th className="py-3 px-5 text-right w-24">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium text-slate-705">
                              {filtered.map((v) => (
                                <React.Fragment key={v.id}>
                                  <tr className="hover:bg-slate-50/50">
                                    <td className="py-3 px-5 font-bold text-slate-900 whitespace-nowrap">
                                      <div className="flex items-center gap-1.5 font-sans">
                                        {v.retailers && v.retailers.length > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => setGlobalExpandedVisitId(globalExpandedVisitId === v.id ? null : v.id)}
                                            className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer transition flex items-center justify-center shrink-0"
                                            title="Toggle Visited Retailers List"
                                          >
                                            {globalExpandedVisitId === v.id ? <ChevronUp size={14} className="text-purple-600" /> : <ChevronDown size={14} />}
                                          </button>
                                        )}
                                        <span>{v.date}</span>
                                      </div>
                                    </td>
                                    <td className="py-3 px-5 leading-tight">
                                      <span className="text-slate-400 font-mono text-[9px] block">CODE: {v.distributorCode}</span>
                                      <span className="text-xs font-black text-slate-800">{v.distributorName}</span>
                                      {v.retailers && v.retailers.length > 0 && (
                                        <button
                                          type="button"
                                          onClick={() => setGlobalExpandedVisitId(globalExpandedVisitId === v.id ? null : v.id)}
                                          className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 text-[9px] font-black uppercase tracking-wider transition border border-purple-100 cursor-pointer"
                                        >
                                          <Users size={10} /> {v.retailers.length} Retailers Met
                                        </button>
                                      )}
                                    </td>
                                    <td className="py-3 px-5 font-black text-slate-800">{v.visitorName}</td>
                                    <td className="py-3 px-5 text-xs text-zinc-600">
                                      <div className="flex items-center gap-1 mt-3 whitespace-nowrap">
                                        <Briefcase size={12} className="text-slate-400 shrink-0" />
                                        <span>{v.purpose}</span>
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
                                        <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-blue-700 bg-blue-50 border border-blue-100 font-sans">
                                          COMPLETED
                                        </span>
                                      ) : (
                                        <span className="inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-100 animate-pulse font-sans">
                                          PLANNED
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-5 text-slate-500 max-w-[200px] truncate" title={v.notes}>
                                      {v.notes}
                                    </td>
                                    <td className="py-3 px-5 text-slate-600 text-[11px] italic max-w-[150px] truncate" title={v.actionItems || "—"}>
                                      {v.actionItems || <span className="text-slate-400 font-normal">—</span>}
                                    </td>
                                    <td className="py-3 px-5 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center gap-1.5 justify-end">
                                        <button 
                                          onClick={() => handleDraftEmail(v)}
                                          className="p-1 text-slate-400 hover:text-purple-600 rounded hover:bg-slate-100 transition cursor-pointer"
                                          title="Draft Report Email to Manager Flow"
                                        >
                                          <Mail size={13} />
                                        </button>
                                        <button 
                                          onClick={() => handleEditVPortVisit(v.distributorCode, v)}
                                          className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-slate-100 transition cursor-pointer"
                                          title="Edit Visit log"
                                        >
                                          <Edit size={13} />
                                        </button>
                                        <button 
                                          onClick={() => handleDeleteVPortVisit(v.distributorCode, v.id)}
                                          className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-slate-100 transition cursor-pointer"
                                          title="Delete Visit record"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>

                                  {globalExpandedVisitId === v.id && v.retailers && v.retailers.length > 0 && (
                                    <tr className="bg-slate-50/45">
                                      <td colSpan={9} className="p-4 bg-slate-900/[0.01]">
                                        <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-3.5 shadow-sm mx-4 animate-[fadeIn_0.15s_ease-out]">
                                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b pb-2 gap-2 select-none">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-purple-600 flex items-center gap-1.5 font-sans">
                                              <Users size={14} /> Retailers Met / Visited Outlet Details ({v.date})
                                            </span>
                                            <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">
                                              DEALER: {v.distributorCode} | {v.distributorName}
                                            </span>
                                          </div>
                                          
                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pb-1 font-sans">
                                            <div className="bg-purple-50/40 p-3 rounded-xl border border-purple-100/65 text-center">
                                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Outlets Audited</span>
                                              <p className="text-base font-black text-purple-700">{v.retailers.length}</p>
                                            </div>
                                            <div className="bg-blue-50/40 p-3 rounded-xl border border-blue-100/65 text-center">
                                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Total Proposed Stock Order</span>
                                              <p className="text-base font-black text-blue-700">
                                                {v.retailers.reduce((acc: number, r: any) => acc + (r.stockOrderedQty || 0), 0)} units
                                              </p>
                                            </div>
                                            <div className="bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/65 text-center">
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
                                                  <th className="py-2 px-3">Retailer Spares Name</th>
                                                  <th className="py-2 px-3">Location / Area</th>
                                                  <th className="py-2 px-3">Contact</th>
                                                  <th className="py-2 px-3 text-center">Proposed Stock Order (Qty)</th>
                                                  <th className="py-2 px-3 text-right">Payment Coll. (₹)</th>
                                                  <th className="py-2 px-3">Discussion Observations & Local Market Feedback</th>
                                                </tr>
                                              </thead>
                                              <tbody className="divide-y divide-slate-100 font-semibold text-slate-650">
                                                {v.retailers.map((r: any) => (
                                                  <tr key={r.id} className="hover:bg-amber-50/15 font-sans">
                                                    <td className="py-2 px-3 text-slate-900 font-bold">{r.name}</td>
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
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t bg-slate-50 shrink-0 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none select-none">
              ⚠️ REGIONAL COMMAND SYSTEM • ALL RE-SAVED LOGS ESCALATED IMMEDIATELY TO ACTIVE OFFLINE STATE AND CLOUD SYNCS
            </div>
          </motion.div>
        </div>
      )}

      {showCreateDistModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-100 shadow-2xl flex flex-col space-y-4 animate-scaleDown">
            <div className="flex justify-between items-center border-b pb-3 border-slate-150">
              <div className="flex items-center gap-2 text-indigo-600">
                <Building2 size={20} className="shrink-0 text-indigo-650" />
                <h3 className="text-xs font-black uppercase tracking-widest">Create New Partner Store</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowCreateDistModal(false)}
                className="p-1 px-2 text-slate-400 hover:text-slate-600 font-extrabold text-[10px] uppercase"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleCreateDistributorSubmit} className="space-y-4">
              {newDistError && (
                <div className="p-3 bg-red-50 border border-red-150 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0 text-red-500" />
                  <span>{newDistError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  SAP Distributor / Store Code *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. D99035"
                  value={newDistCode}
                  onChange={(e) => setNewDistCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none font-bold uppercase"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  Distributor Name *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Sree Durga Spares & Co"
                  value={newDistName}
                  onChange={(e) => setNewDistName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                    Town / City *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Madurai"
                    value={newDistTown}
                    onChange={(e) => setNewDistTown(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                    State *
                  </label>
                  <select 
                    value={newDistState}
                    onChange={(e) => setNewDistState(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 bg-white rounded-xl focus:border-indigo-500 outline-none font-bold"
                  >
                    <option value="TN">Tamil Nadu (TN)</option>
                    <option value="KL">Kerala (KL)</option>
                    <option value="KA">Karnataka (KA)</option>
                    <option value="AP">Andhra Pradesh (AP)</option>
                    <option value="TS">Telangana (TS)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  Territory Area *
                </label>
                <select 
                  value={newDistArea}
                  onChange={(e) => setNewDistArea(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 bg-white rounded-xl focus:border-indigo-500 outline-none font-semibold"
                >
                  {areas.map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                  <option value="Custom">Custom Area Manager Area</option>
                </select>
              </div>

              <div className="p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100/60 space-y-1 mt-2 font-sans">
                <span className="block text-[9px] font-black uppercase text-indigo-700 tracking-wider select-none">
                  Operational Parameters (Auto-Calculated)
                </span>
                <div className="text-[10px] font-semibold text-slate-600 flex justify-between">
                  <span>Area Manager:</span>
                  <span className="font-extrabold text-slate-800">
                    {getDynamicManager(newDistArea).name}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-slate-600 flex justify-between">
                  <span>Division Head:</span>
                  <span className="font-extrabold text-slate-800 font-mono">
                    {portalConfig.divisionHead || 'R.M. Prasad'}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-slate-600 flex justify-between">
                  <span>Part Records:</span>
                  <span className="font-extrabold text-slate-800">{templateInventory.length} SKUs auto-loaded</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowCreateDistModal(false)}
                  className="px-4 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 text-[11px] font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-100 transition active:scale-95 cursor-pointer"
                >
                  Create Partner Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditDistModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-100 shadow-2xl flex flex-col space-y-4 animate-scaleDown">
            <div className="flex justify-between items-center border-b pb-3 border-slate-150">
              <div className="flex items-center gap-2 text-blue-600">
                <Building2 size={20} className="shrink-0 text-blue-650" />
                <h3 className="text-xs font-black uppercase tracking-widest">Modify Partner Store Details</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowEditDistModal(false)}
                className="p-1 px-2 text-slate-400 hover:text-slate-600 font-extrabold text-[10px] uppercase"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleEditDistributorSubmit} className="space-y-4">
              {editDistError && (
                <div className="p-3 bg-red-50 border border-red-150 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0 text-red-500" />
                  <span>{editDistError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  SAP Distributor / Store Code *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. D99035"
                  value={editDistCode}
                  onChange={(e) => setEditDistCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-bold uppercase"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  Distributor Name *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Sree Durga Spares & Co"
                  value={editDistName}
                  onChange={(e) => setEditDistName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                    Town / City *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Madurai"
                    value={editDistTown}
                    onChange={(e) => setEditDistTown(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                    State *
                  </label>
                  <select 
                    value={editDistState}
                    onChange={(e) => setEditDistState(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 bg-white rounded-xl focus:border-blue-500 outline-none font-bold"
                  >
                    <option value="TN">Tamil Nadu (TN)</option>
                    <option value="KL">Kerala (KL)</option>
                    <option value="KA">Karnataka (KA)</option>
                    <option value="AP">Andhra Pradesh (AP)</option>
                    <option value="TS">Telangana (TS)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-550 tracking-wider mb-1">
                  Territory Area *
                </label>
                <select 
                  value={editDistArea}
                  onChange={(e) => setEditDistArea(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 bg-white rounded-xl focus:border-blue-500 outline-none font-semibold"
                >
                  {areas.map(area => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                  <option value="Custom">Custom Area Manager Area</option>
                </select>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-2xl border border-blue-100/60 space-y-1 mt-2 font-sans">
                <span className="block text-[9px] font-black uppercase text-blue-700 tracking-wider select-none">
                  Updated Parameters (Auto-Assigned)
                </span>
                <div className="text-[10px] font-semibold text-slate-600 flex justify-between">
                  <span>Area Manager:</span>
                  <span className="font-extrabold text-slate-800">
                    {getDynamicManager(editDistArea).name}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-slate-600 flex justify-between">
                  <span>Division Head:</span>
                  <span className="font-extrabold text-slate-800 font-mono">
                    {portalConfig.divisionHead || 'R.M. Prasad'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowEditDistModal(false)}
                  className="px-4 py-2 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 text-[11px] font-black text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-100 transition active:scale-95 cursor-pointer"
                >
                  Save Store Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRMATION MODAL */}
      {customConfirm && customConfirm.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-100 shadow-2xl flex flex-col space-y-4 animate-scaleDown">
            <div className={`flex items-center gap-2 ${customConfirm.isDanger ? 'text-rose-650' : 'text-indigo-650'}`}>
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
