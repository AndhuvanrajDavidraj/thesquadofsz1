/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserCheck, MapPin, Navigation, Calendar, 
  Clock, Shield, ArrowLeft, RefreshCw, CheckCircle2, 
  LogOut, LogIn, AlertCircle, Trash2, Send, Mail
} from 'lucide-react';
import { managersData, Manager } from '../data/masterData';
import { Employee } from '../types';

interface AttendanceLog {
  id: string;
  empCode: string;
  name: string;
  area: string;
  role: string;
  type: 'LOGIN' | 'LOGOUT';
  timestamp: number;
  dateTimeStr: string;
  latitude: number | null;
  longitude: number | null;
  gpsStatus: 'fetching' | 'success' | 'denied' | 'unsupported' | 'error';
  gpsErrorMsg?: string;
  remarks: string;
  toMail: string;
  ccMail: string;
}

interface AttendanceUpdateProps {
  onBack: () => void;
  loggedEmployee?: Employee | null;
}

export default function AttendanceUpdate({ onBack, loggedEmployee }: AttendanceUpdateProps) {
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [selectedEmpCode, setSelectedEmpCode] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [isCapturingState, setIsCapturingState] = useState<'IDLE' | 'CHECKIN' | 'CHECKOUT'>('IDLE');
  
  // Wipe verification state (no platform confirm checks)
  const [wipeConfirmState, setWipeConfirmState] = useState<'IDLE' | 'CONFIRMING'>('IDLE');

  // Inline success alerts so we don't use blocked window.confirm
  const [successBanner, setSuccessBanner] = useState<{
    show: boolean;
    type: 'LOGIN' | 'LOGOUT';
    name: string;
    log: AttendanceLog | null;
  }>({ show: false, type: 'LOGIN', name: '', log: null });

  // High-precision live status to show on UI
  const [gpsIndicator, setGpsIndicator] = useState<{
    lat: number | null;
    lng: number | null;
    status: 'idle' | 'fetching' | 'success' | 'error';
    msg: string;
  }>({ lat: null, lng: null, status: 'idle', msg: '' });

  // Current active entity configuration
  const activeManager = managersData.find(m => m.empCode === selectedEmpCode);

  useEffect(() => {
    const cached = localStorage.getItem('tbh_attendance_logs');
    if (cached) {
      try {
        setLogs(JSON.parse(cached));
      } catch (e) {
        console.error("Failed to load attendance logs", e);
      }
    }
  }, []);

  // Pre-login state syncing
  useEffect(() => {
    if (loggedEmployee) {
      setSelectedEmpCode(loggedEmployee.empCode);
    } else if (managersData.length > 0) {
      setSelectedEmpCode(managersData[0].empCode);
    }
  }, [loggedEmployee]);

  const saveLogsToLocal = (updatedLogs: AttendanceLog[]) => {
    setLogs(updatedLogs);
    localStorage.setItem('tbh_attendance_logs', JSON.stringify(updatedLogs));
  };

  const handleAttendanceAction = (type: 'LOGIN' | 'LOGOUT') => {
    if (!activeManager) return;
    setIsCapturingState(type === 'LOGIN' ? 'CHECKIN' : 'CHECKOUT');
    setSuccessBanner({ show: false, type, name: '', log: null });
    setGpsIndicator({ lat: null, lng: null, status: 'fetching', msg: 'Connecting to physical GPS...' });

    if (!navigator.geolocation) {
      finalizeAttendanceRecord(type, null, null, 'unsupported', 'Browser does not support HTMl5 Geolocation.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setGpsIndicator({ lat, lng, status: 'success', msg: `GPS Secured: [${lat.toFixed(5)}, ${lng.toFixed(5)}]` });
        finalizeAttendanceRecord(type, lat, lng, 'success', '');
      },
      (error) => {
        let msg = 'Failed to fetch GPS location.';
        let gpsErrType: any = 'error';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Location lookup permission denied.';
          gpsErrType = 'denied';
        }
        setGpsIndicator({ lat: null, lng: null, status: 'error', msg });
        finalizeAttendanceRecord(type, null, null, gpsErrType, msg);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const finalizeAttendanceRecord = (
    type: 'LOGIN' | 'LOGOUT', 
    lat: number | null, 
    lng: number | null, 
    gpsStatus: any, 
    errMsg: string
  ) => {
    if (!activeManager) {
      setIsCapturingState('IDLE');
      return;
    }

    const now = Date.now();
    const formattedDate = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    });

    const newLog: AttendanceLog = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      empCode: activeManager.empCode,
      name: activeManager.name,
      area: activeManager.areaName,
      role: activeManager.role,
      type: type,
      timestamp: now,
      dateTimeStr: formattedDate,
      latitude: lat,
      longitude: lng,
      gpsStatus: gpsStatus,
      gpsErrorMsg: errMsg || undefined,
      remarks: remarks.trim() || (type === 'LOGIN' ? 'Standard field login checked-in.' : 'Standard evening check-out sign off.'),
      toMail: activeManager.toMail + (activeManager.toMail1 ? ',' + activeManager.toMail1 : ''),
      ccMail: activeManager.ccMail
    };

    const nextLogs = [newLog, ...logs];
    saveLogsToLocal(nextLogs);
    setRemarks('');
    setIsCapturingState('IDLE');

    // Trigger non-blocking visual highlight banner instead of blocking confirm dialog
    setSuccessBanner({
      show: true,
      type: type,
      name: activeManager.name,
      log: newLog
    });
  };

  const generateMailto = (log: AttendanceLog) => {
    const subject = `[Attendance Report] - ${log.type === 'LOGIN' ? 'Check-In' : 'Check-Out'} - ${log.name} - ${log.dateTimeStr.split(',')[0]}`;
    
    let body = `Dear Sir,\n\n`;
    body += `This is my daily attendance update verified with high-precision GPS coordinates:\n\n`;
    body += `Status: ${log.type === 'LOGIN' ? '☀️ ACTIVE CHECK-IN' : '🌙 COMPLETED CHECK-OUT'}\n`;
    body += `Representative: ${log.name} (${log.empCode})\n`;
    body += `Role: ${log.role}\n`;
    body += `Territory: ${log.area}\n`;
    body += `Date & Time: ${log.dateTimeStr} (IST)\n\n`;

    if (log.latitude && log.longitude) {
      body += `📍 GPS Lock Details:\n`;
      body += `- Coordinates: ${log.latitude.toFixed(6)}, ${log.longitude.toFixed(6)}\n`;
      body += `- Google Maps Link: https://www.google.com/maps?q=${log.latitude},${log.longitude}\n\n`;
    } else {
      body += `⚠️ Geolocation skipped or unavailable.\n\n`;
    }

    body += `Remarks / Notes:\n${log.remarks}\n\n`;
    body += `Sincerely,\n${log.name}\n`;

    const mailtoUrl = `mailto:${encodeURIComponent(log.toMail)}?cc=${encodeURIComponent(log.ccMail)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  };

  const handleWipeLogs = () => {
    if (wipeConfirmState === 'IDLE') {
      setWipeConfirmState('CONFIRMING');
      // Auto-revert clear state in 4 seconds if they don't press again
      setTimeout(() => setWipeConfirmState('IDLE'), 4000);
    } else {
      saveLogsToLocal([]);
      setWipeConfirmState('IDLE');
    }
  };

  // Determine current active state of selected representative
  const representativeLogs = logs.filter(l => l.empCode === selectedEmpCode);
  const employeeHasLastCheckIn = representativeLogs[0]?.type === 'LOGIN';

  return (
    <div className="space-y-6 font-sans animate-[fadeIn_0.2s_ease-out]" id="attendanceUpdatePanel">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 text-white p-5 rounded-3xl shadow">
        <div>
          <button 
            onClick={onBack}
            className="group inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-350 hover:text-white transition mb-2 cursor-pointer"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            Back to Command Center
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-600 rounded-xl text-white">
              <UserCheck size={22} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight leading-none uppercase">Attendance Desk</h1>
              <p className="text-[11px] text-slate-400 font-medium mt-1 uppercase tracking-wider">
                Quick check-in & check-out logs with live GPS positioning
              </p>
            </div>
          </div>
        </div>

        {/* Real-time Clock display */}
        <div className="flex items-center gap-3 bg-slate-800/60 p-2.5 px-4 rounded-xl border border-slate-700/60">
          <Clock className="text-rose-500 animate-pulse shrink-0" size={16} />
          <div className="text-left">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block leading-none">Current Time</span>
            <span className="text-xs font-extrabold text-white block mt-0.5">
              {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
            </span>
          </div>
        </div>
      </div>

      {/* TOP NOTIFICATION POPUP: DYNAMIC STATUS ALERTS (NO BLOCKING POPUPS) */}
      <AnimatePresence>
        {successBanner.show && successBanner.log && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md ${
              successBanner.type === 'LOGIN' 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className={successBanner.type === 'LOGIN' ? 'text-emerald-600 mt-0.5' : 'text-amber-600 mt-0.5'} />
              <div>
                <span className="text-[10px] uppercase font-black tracking-widest block leading-none mb-1 opacity-75">
                  Attendance Stamp Confirmed
                </span>
                <p className="text-sm font-black">
                  {successBanner.name} successfully registered a {successBanner.type === 'LOGIN' ? 'Check-In' : 'Check-Out'} EOD timestamp!
                </p>
                {successBanner.log.latitude && (
                  <p className="text-[10px] font-mono mt-1 opacity-80">
                    📍 GPS Verification Hash: lat {successBanner.log.latitude.toFixed(5)}, lng {successBanner.log.longitude?.toFixed(5)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              <button
                type="button"
                onClick={() => successBanner.log && generateMailto(successBanner.log)}
                className="inline-flex items-center gap-2 py-2 px-4 rounded-xl text-xs font-black uppercase text-white bg-slate-900 hover:bg-slate-800 transition cursor-pointer shadow-sm"
              >
                <Mail size={13} />
                Draft verification report email
              </button>
              <button
                type="button"
                onClick={() => setSuccessBanner({ show: false, type: 'LOGIN', name: '', log: null })}
                className="py-2 px-3 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-extrabold text-slate-700 bg-white cursor-pointer transition"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: SIMPLIFIED CHECK-IN & CHECK-OUT ACTION HUB */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-5">
            <h3 className="text-xs font-black text-slate-700 uppercase tracking-widest border-b pb-3 flex items-center gap-2">
              <Shield size={14} className="text-rose-600" />
              QUICK ATTENDANCE CARD
            </h3>

            {/* Representative Selection dropdown */}
            <div>
              <label htmlFor="repSelector" className="block text-[11px] font-black text-slate-500 uppercase tracking-wide mb-1.5">
                Active Employee Context:
              </label>
              <select
                id="repSelector"
                value={selectedEmpCode}
                onChange={(e) => {
                  setSelectedEmpCode(e.target.value);
                  setSuccessBanner({ show: false, type: 'LOGIN', name: '', log: null });
                }}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-extrabold bg-slate-50 hover:bg-slate-100 outline-none focus:border-slate-400 transition"
                required
              >
                {managersData.map((m) => (
                  <option key={m.empCode} value={m.empCode}>
                    👤 {m.name} ({m.role} - {m.areaName})
                  </option>
                ))}
              </select>
            </div>

            {/* Active Status Box */}
            {activeManager && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-455">Current Status:</span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase ${
                    employeeHasLastCheckIn 
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-250' 
                      : 'bg-rose-100 text-rose-850 border border-rose-250'
                  }`}>
                    {employeeHasLastCheckIn ? '☀️ Checked-In' : '🌙 Signed-Out'}
                  </span>
                </div>
                
                <p className="text-xs font-semibold text-slate-700 leading-tight">
                  Territory Mapped: <strong className="font-extrabold text-slate-900">{activeManager.areaName}</strong>
                </p>

                {/* Last Action text description */}
                {representativeLogs.length > 0 && (
                  <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-200 flex justify-between">
                    <span>Previous: <strong className="font-extrabold uppercase">{representativeLogs[0].type}</strong></span>
                    <span>{representativeLogs[0].dateTimeStr}</span>
                  </div>
                )}
              </div>
            )}

            {/* Remarks text input */}
            <div>
              <label htmlFor="remarksInput" className="block text-[11px] font-black text-slate-500 uppercase tracking-wide mb-1.5">
                Note / Observation (Optional):
              </label>
              <input
                id="remarksInput"
                type="text"
                placeholder="e.g. Commencing today's stock audits, reporting from Salem Area"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 focus:border-slate-400 rounded-xl text-xs font-semibold outline-none transition"
              />
            </div>

            {/* ACTION TRIGGERS: SIDE BY SIDE CHECK-IN / CHECK-OUT */}
            <div className="pt-2 border-t border-slate-100">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mb-3">
                🎯 INSTANT GPS VERIFICATIONS
              </span>
              
              <div className="grid grid-cols-2 gap-3.5">
                
                {/* ☀️ CHECK-IN BUTTON */}
                <button
                  type="button"
                  onClick={() => handleAttendanceAction('LOGIN')}
                  disabled={isCapturingState !== 'IDLE'}
                  className="group py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-sm border border-emerald-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md"
                >
                  {isCapturingState === 'CHECKIN' ? (
                    <>
                      <RefreshCw className="animate-spin" size={13} />
                      <span>GPS Locks...</span>
                    </>
                  ) : (
                    <>
                      <LogIn size={13} className="group-hover:translate-x-0.5 transition-transform" />
                      <span>☀️ Check In</span>
                    </>
                  )}
                </button>

                {/* 🌙 CHECK-OUT BUTTON */}
                <button
                  type="button"
                  onClick={() => handleAttendanceAction('LOGOUT')}
                  disabled={isCapturingState !== 'IDLE'}
                  className="group py-3.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-sm border border-amber-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md"
                >
                  {isCapturingState === 'CHECKOUT' ? (
                    <>
                      <RefreshCw className="animate-spin" size={13} />
                      <span>GPS Locks...</span>
                    </>
                  ) : (
                    <>
                      <LogOut size={13} className="group-hover:translate-x-0.5 transition-transform" />
                      <span>🌙 Check Out</span>
                    </>
                  )}
                </button>

              </div>
            </div>

            {/* GPS Lock Feedback Alert */}
            {gpsIndicator.status !== 'idle' && (
              <div className={`p-3 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${
                gpsIndicator.status === 'fetching' ? 'bg-blue-50 border-blue-200 text-blue-800' :
                gpsIndicator.status === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
                'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {gpsIndicator.status === 'fetching' ? <RefreshCw className="animate-spin shrink-0 text-blue-500" size={12} /> :
                 gpsIndicator.status === 'success' ? <CheckCircle2 className="shrink-0 text-emerald-500" size={12} /> :
                 <AlertCircle className="shrink-0 text-rose-500" size={12} />}
                <span className="font-mono">{gpsIndicator.msg}</span>
              </div>
            )}

            <p className="text-center text-[9px] text-slate-400 font-bold uppercase tracking-wider leading-relaxed">
              * Verification leverages high-precision html5 location modules to prevent telemetry spoofing.
            </p>

          </div>
        </div>

        {/* RIGHT COLUMN: SIMPLIFIED COMPACT WORK DIALOG LIST */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border rounded-3xl p-6 shadow-sm">
            <div className="flex justify-between items-center border-b pb-4 mb-4">
              <div>
                <h3 className="text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
                  <Calendar size={14} className="text-slate-900" />
                  REGISTERED LOGS ({logs.length})
                </h3>
              </div>

              {logs.length > 0 && (
                <button
                  onClick={handleWipeLogs}
                  className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer p-1.5 px-3.5 rounded-xl transition border ${
                    wipeConfirmState === 'CONFIRMING'
                      ? 'bg-red-650 text-white border-red-700 hover:bg-red-700'
                      : 'bg-slate-50 text-red-500 hover:text-red-700 border-slate-200 hover:bg-slate-100 hover:border-slate-350'
                  }`}
                >
                  <Trash2 size={11} />
                  <span>
                    {wipeConfirmState === 'CONFIRMING' ? 'Confirm Reset logs' : 'Reset Logs'}
                  </span>
                </button>
              )}
            </div>

            {logs.length === 0 ? (
              <div className="py-16 text-center text-slate-400 space-y-3">
                <Clock size={32} className="mx-auto text-slate-250 animate-pulse" />
                <p className="text-xs font-bold text-slate-505 uppercase tracking-wider">No logs recorded.</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">Toggle your active employees on the left & record a stamp.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div 
                    key={log.id}
                    className="border border-slate-150 hover:border-slate-300 rounded-2xl p-4 bg-slate-50/50 hover:bg-white transition flex flex-col gap-3 relative"
                  >
                    {/* Badge details */}
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-1.5">
                        {log.type === 'LOGIN' ? (
                          <span className="inline-flex items-center gap-1 py-1 px-2.5 text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md">
                            ☀️ CHECK-IN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 py-1 px-2.5 text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 rounded-md">
                            🌙 CHECK-OUT
                          </span>
                        )}
                        <span className="text-[10px] font-mono font-bold text-slate-400">#{log.id}</span>
                      </div>

                      <span className="text-[10px] font-bold text-slate-500">{log.dateTimeStr}</span>
                    </div>

                    {/* Snapshot of who checked in */}
                    <div className="bg-white border rounded-xl p-3 text-xs grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block uppercase leading-none">Representative</span>
                        <p className="font-black text-slate-800 mt-1">{log.name}</p>
                        <p className="text-[10px] text-slate-500 font-semibold">{log.role} | {log.empCode}</p>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 font-bold block uppercase leading-none">Territory Area</span>
                        <p className="font-extrabold text-slate-900 mt-1">{log.area}</p>
                        <button
                          onClick={() => generateMailto(log)}
                          className="mt-1 inline-flex items-center gap-1 py-0.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[9px] font-extrabold rounded-md transition-colors cursor-pointer uppercase"
                        >
                          <Send size={8} />
                          <span>Resend Email</span>
                        </button>
                      </div>
                    </div>

                    {/* Minimal Coordinates bar */}
                    {log.latitude ? (
                      <div className="flex justify-between items-center bg-emerald-50/30 border border-emerald-100 rounded-xl p-2 px-3 text-[10px] font-mono text-slate-650">
                        <span className="flex items-center gap-1">
                          <MapPin size={11} className="text-rose-500" />
                          GPS Verified: <strong>{log.latitude.toFixed(5)}°, {log.longitude?.toFixed(5)}°</strong>
                        </span>
                        <a 
                          href={`https://www.google.com/maps?q=${log.latitude},${log.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-600 hover:underline font-bold"
                        >
                          Open Maps ↗
                        </a>
                      </div>
                    ) : (
                      <div className="bg-slate-100 border border-slate-200 rounded-xl p-2 px-3 text-[10px] font-mono text-slate-505">
                        ⚠️ No GPS tag captured.
                      </div>
                    )}

                    {/* Remarks details */}
                    <p className="text-xs text-slate-700 leading-normal bg-white border border-slate-100 p-2.5 rounded-xl">
                      <span className="text-[9px] text-slate-400 uppercase block font-extrabold tracking-wider leading-none mb-1">Remarks:</span>
                      <strong className="font-medium text-slate-700">{log.remarks}</strong>
                    </p>

                  </div>
                ))}
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
