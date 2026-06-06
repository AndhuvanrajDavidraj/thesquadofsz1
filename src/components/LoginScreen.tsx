/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, Lock, Key, User, ShieldCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Employee } from '../types';

interface LoginScreenProps {
  employees: Employee[];
  onLoginSuccess: (emp: Employee) => void;
}

export default function LoginScreen({ employees, onLoginSuccess }: LoginScreenProps) {
  const [selectedEmpCode, setSelectedEmpCode] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Auto-fill selected empCode on first load if none selected
  React.useEffect(() => {
    if (employees.length > 0 && !selectedEmpCode) {
      // Prefer Zonal Manager if present as default select
      const zonal = employees.find(e => e.role === 'Zonal Manager') || employees[0];
      setSelectedEmpCode(zonal.empCode);
    }
  }, [employees, selectedEmpCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    const foundEmp = employees.find(emp => emp.empCode === selectedEmpCode);
    if (!foundEmp) {
      setErrorMsg('Invalid employee selection.');
      setIsSubmitting(false);
      return;
    }

    // Password validation rule:
    // 1. MUST match exact empCode (case insensitive, e.g. CL-002259)
    // 2. OR match general operational master key "tvs123" (case insensitive)
    const normalizedPassword = password.trim().toLowerCase();
    const isCorrectPassword = 
      normalizedPassword === 'tvs123' || 
      normalizedPassword === foundEmp.empCode.toLowerCase();

    // Fake a small network latency for premium real enterprise feel
    setTimeout(() => {
      if (isCorrectPassword) {
        onLoginSuccess(foundEmp);
      } else {
        setErrorMsg('Invalid password keys. Please verify your passcode credentials.');
        setIsSubmitting(false);
      }
    }, 450);
  };

  const activeEmp = employees.find(emp => emp.empCode === selectedEmpCode);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans select-none">
      
      {/* Dynamic ambient backgrounds */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,rgba(225,29,72,0.12),transparent_50%)] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(ellipse_at_bottom,rgba(15,23,42,0.8),transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-8">
        
        {/* Brand visual header */}
        <div className="text-center space-y-4">
          <div className="inline-flex p-4 rounded-3xl bg-slate-900 border border-slate-800/80 shadow-2xl relative shadow-rose-600/5">
            <Building2 className="text-rose-500 animate-pulse" size={40} />
            <div className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
            </div>
          </div>
          
          <div className="space-y-1">
            <h1 className="text-2xl font-black tracking-tight text-white uppercase leading-none">
              TVS Motor Aftermarket
            </h1>
            <p className="text-[11px] text-slate-400 font-extrabold tracking-widest uppercase block">
              🔒 Regional Operations Gateway
            </p>
          </div>
        </div>

        {/* Secure Form Card */}
        <div className="bg-slate-900/90 border border-slate-800/80 backdrop-blur-md rounded-3xl p-8 shadow-2xl space-y-6 relative">
          
          <div className="space-y-1 text-center border-b border-slate-800 pb-5">
            <div className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center justify-center gap-1.5">
              <ShieldCheck size={14} className="text-rose-500" />
              Secured Session Unlock
            </div>
            <p className="text-[11px] text-slate-400 font-medium pt-1 leading-normal">
              Please choose your official profile & verify credentials to gain authorized access.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* User Dropdown Selection */}
            <div className="space-y-1.5">
              <label htmlFor="loginUserSelect" className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                Official Representative Profile:
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <User size={15} />
                </div>
                <select
                  id="loginUserSelect"
                  value={selectedEmpCode}
                  onChange={(e) => {
                    setSelectedEmpCode(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl text-xs font-bold text-white outline-none transition cursor-pointer appearance-none"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp.empCode} value={emp.empCode} className="text-slate-900 bg-white font-semibold">
                      {emp.name} ({emp.role === 'Zonal Manager' ? '👑 Zonal' : `📌 ${emp.areaName}`})
                    </option>
                  ))}
                </select>
                
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500 text-[10px]">
                  ▼
                </div>
              </div>
            </div>

            {/* Password input */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="loginPasswordInput" className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Security Passcode:
                </label>
                {activeEmp && (
                  <span className="text-[9px] font-mono text-slate-500 uppercase">
                    Code: {activeEmp.empCode}
                  </span>
                )}
              </div>
              
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Key size={15} />
                </div>
                
                <input
                  id="loginPasswordInput"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter employee code or passkey..."
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  className="w-full pl-10 pr-10 py-3 bg-slate-950 border border-slate-800 focus:border-rose-500 rounded-xl text-xs font-semibold text-white tracking-wide placeholder:text-slate-600 outline-none transition"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error notifications */}
            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-3.5 bg-red-950/50 border border-red-900 rounded-xl text-[11px] text-red-200 font-bold flex items-start gap-2 leading-relaxed"
                >
                  <AlertCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-rose-600/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Unlocking session...</span>
                </>
              ) : (
                <>
                  <Lock size={13} className="shrink-0" />
                  <span>Access Secure Portal</span>
                </>
              )}
            </button>

          </form>

          {/* Clean human visual details hints */}
          <div className="bg-slate-950 border border-slate-900 p-3.5 rounded-2xl space-y-1">
            <span className="block text-[9px] font-black text-rose-500 uppercase tracking-widest leading-none">
              💡 USER CREDENTIALS FOR TESTING
            </span>
            <p className="text-[10px] text-slate-400 font-semibold leading-normal">
              Enter the selected Employee Code <span className="font-mono text-slate-300">(e.g. {activeEmp?.empCode || 'CL-002259'})</span> OR enter master key <span className="text-emerald-450 font-bold underline">tvs123</span> to unlock instantly.
            </p>
          </div>

        </div>

        {/* Footer trademark license note */}
        <p className="text-center text-[9px] text-slate-600 font-extrabold uppercase tracking-wider">
          © 2026 TVS Aftermarket LLP • Secured Access Node
        </p>

      </div>
    </div>
  );
}
