/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface InventoryItem {
  category: string;
  partNo: string;
  desc: string;
  min: number;
  opening: number;
  purchase: number;
  sales: number;
}

export interface TransactionLog {
  timestamp: number;
  date: string;
  type: 'SALE' | 'PURCHASE';
  part: string;
  desc: string;
  qty: number;
}

export interface RetailerVisit {
  id: string;
  name: string;
  area: string;
  phone?: string;
  stockOrderedQty?: number;
  collectionAmt?: number;
  remarks?: string;
  storeCode?: string;
  visitTimestamp?: string;
  gpsLocation?: string;
}

export interface PartnerVisit {
  id: string;
  timestamp: number;
  date: string;
  visitorName: string;
  purpose: string;
  notes: string;
  actionItems: string;
  stockVerified: boolean;
  status: 'PLANNED' | 'COMPLETED';
  retailers?: RetailerVisit[];
}

export interface Distributor {
  code: string;
  name: string;
  town: string;
  area: string;
  state: string;
  zone: string;
  resp: string;
  head: string;
  inventory: InventoryItem[];
  logs: TransactionLog[];
  visits?: PartnerVisit[];
  supportIssues?: SupportIssue[];
}

export interface SupportIssue {
  id: string;
  category: 'Billing & Ledger' | 'Logistics Delay' | 'Shortage of Parts' | 'Transit Damage' | 'Technical / SAP Portal' | 'Other';
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN PROGRESS' | 'RESOLVED';
  dateReported: string;
  lastUpdated: string;
  actionTaken?: string;
}

export interface Employee {
  empCode: string;
  name: string;
  areaName: string;
  role: string;
  toMail: string;
  toMail1: string;
  ccMail: string;
}

export interface PortalConfig {
  newsTicker: string;
  welcomeNotification: string;
  divisionHead?: string;
  employees?: Employee[];
  areas?: string[];
}
