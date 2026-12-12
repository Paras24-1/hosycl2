'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { COMPANY_INFO } from '@/data/company';
import { 
  Lock, 
  Unlock, 
  ShieldAlert, 
  ShieldCheck, 
  KeyRound, 
  Factory, 
  Truck, 
  Settings, 
  ArrowLeft, 
  LogOut, 
  UserCheck,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface ErpGateProps {
  children: React.ReactNode;
  requiredRole?: 'owner' | 'manager';
  pageTitle: string;
  pageSubtitle?: string;
}

export default function ErpGate({
  children,
  requiredRole = 'manager',
  pageTitle,
  pageSubtitle
}: ErpGateProps) {
  const { isAuthenticated, role, user, loginWithPin, logout } = useAuth();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [shake, setShake] = useState(false);

  const handleDigitClick = (digit: string) => {
    if (pin.length < 8) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setErrorMsg('');
      if (nextPin.length === 4) {
        attemptLogin(nextPin);
      }
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  const attemptLogin = async (pinToTest: string) => {
    const res = await loginWithPin(pinToTest);
    if (!res.success) {
      setErrorMsg(res.error || 'Invalid PIN code');
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setPin('');
    } else {
      setErrorMsg('');
    }
  };

  const handleQuickLogin = (quickPin: string) => {
    attemptLogin(quickPin);
  };

  // If not authenticated, render the secure ERP Access Gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-[85vh] bg-slate-900 text-white flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-slate-950/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative overflow-hidden">
          {/* Top Amber Accents */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600" />

          {/* Header */}
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-2">
              <Lock className="w-7 h-7" />
            </div>
            <div className="flex items-center justify-center space-x-2">
              <span className="text-xs font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                Staff & Owner Access Only
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              DS Bajaj ERP Suite
            </h1>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Confidential Factory Lot Registers, Labour Wages, Bag Challans &amp; Party Ledgers
            </p>
          </div>

          {/* Target Section Notice */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 mb-6 flex items-center space-x-3 text-xs text-slate-300">
            <Factory className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="font-bold text-white">Requested: {pageTitle}</p>
              <p className="text-[11px] text-slate-400">{pageSubtitle || 'Restricted internal module'}</p>
            </div>
          </div>

          {/* PIN Input Display */}
          <div className={`mb-6 ${shake ? 'animate-bounce' : ''}`}>
            <div className="flex justify-center space-x-3 mb-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-mono font-bold transition-all ${
                    pin.length > idx
                      ? 'border-amber-500 bg-amber-500/20 text-amber-400 scale-105'
                      : 'border-slate-800 bg-slate-900/60 text-slate-600'
                  }`}
                >
                  {pin.length > idx ? '●' : ''}
                </div>
              ))}
            </div>

            {errorMsg && (
              <p className="text-center text-xs text-rose-400 font-semibold mt-2 flex items-center justify-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto mb-6">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                onClick={() => handleDigitClick(digit)}
                className="h-12 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-800 text-lg font-bold text-slate-200 transition"
              >
                {digit}
              </button>
            ))}
            <button
              onClick={handleClear}
              className="h-12 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-400 transition"
            >
              CLEAR
            </button>
            <button
              onClick={() => handleDigitClick('0')}
              className="h-12 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-800 text-lg font-bold text-slate-200 transition"
            >
              0
            </button>
            <button
              onClick={handleBackspace}
              className="h-12 rounded-xl bg-slate-900/60 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-400 transition"
            >
              ⌫
            </button>
          </div>

          {/* Quick Unlock for Owners & Managers */}
          <div className="border-t border-slate-800/80 pt-5 space-y-2">
            <p className="text-[11px] font-bold text-slate-400 text-center uppercase tracking-wider">
              Authorized Quick Access
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickLogin('1984')}
                className="flex items-center justify-center space-x-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 py-2 px-3 rounded-xl text-xs font-bold transition"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Owner PIN (1984)</span>
              </button>
              <button
                onClick={() => handleQuickLogin('2004')}
                className="flex items-center justify-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-2 px-3 rounded-xl text-xs font-bold transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Manager PIN (2004)</span>
              </button>
            </div>
          </div>

          {/* Back to Public Showroom */}
          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center text-xs text-slate-500 hover:text-slate-300 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              <span>Return to Public Wholesale Showroom</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // If authenticated but role lacks required permission (e.g. manager visiting owner-only admin)
  if (requiredRole === 'owner' && role !== 'owner') {
    return (
      <div className="min-h-[70vh] bg-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">Owner Access Required</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            You are currently logged in as <strong>{user?.name}</strong> ({user?.title}).
            This section contains business settings and financial configurations reserved strictly for the Business Owner.
          </p>
          <div className="pt-4 flex flex-col space-y-2">
            <button
              onClick={() => {
                logout();
                handleQuickLogin('1984');
              }}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              Switch to Owner Login (PIN 1984)
            </button>
            <Link
              href="/production"
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-2.5 rounded-xl text-xs transition"
            >
              Back to Factory Production ERP
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // User is authenticated and authorized: render top ERP status bar + page contents
  return (
    <div>
      {/* Top ERP Operational Bar */}
      <aside aria-label="ERP Operational Status" className="bg-slate-950 text-white border-b border-slate-800 px-3 sm:px-4 py-1.5 sm:py-2 text-xs print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto whitespace-nowrap">
          {/* User & Role Badge */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${role === 'owner' ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
            <span className="font-extrabold text-slate-200 text-[11px] sm:text-xs">
              {role === 'owner' ? '👑 OWNER PORTAL' : '👔 FACTORY MANAGER'}
            </span>
            <span className="text-slate-500 hidden sm:inline">•</span>
            <span className="text-slate-400 hidden sm:inline">{user?.name}</span>
          </div>

          {/* Quick Internal Navigation */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
            <Link
              href="/production"
              className={`px-2 sm:px-2.5 py-1 rounded-md font-bold transition flex items-center space-x-1 ${
                pageTitle.includes('Production') || pageTitle.includes('Job-Work')
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Factory className="w-3.5 h-3.5" />
              <span>Factory Production</span>
            </Link>

            <Link
              href="/dispatch"
              className={`px-2 sm:px-2.5 py-1 rounded-md font-bold transition flex items-center space-x-1 ${
                pageTitle.includes('Dispatch') || pageTitle.includes('Accounts')
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Dispatch &amp; Accounts</span>
            </Link>

            {role === 'owner' && (
              <Link
                href="/admin"
                className={`px-2 sm:px-2.5 py-1 rounded-md font-bold transition flex items-center space-x-1 ${
                  pageTitle.includes('Admin')
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Owner Admin</span>
              </Link>
            )}
          </div>

          {/* Exit / Lock Button */}
          <div className="flex items-center space-x-2 flex-shrink-0">
            <Link
              href="/"
              className="text-slate-400 hover:text-white transition flex items-center space-x-1 px-2 py-1"
            >
              <ArrowLeft className="w-3 h-3" />
              <span className="hidden md:inline">Showroom</span>
            </Link>
            <button
              onClick={logout}
              className="flex items-center space-x-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 px-2 sm:px-2.5 py-1 rounded-md font-bold transition"
              title="Lock session and return to public mode"
            >
              <LogOut className="w-3 h-3" />
              <span>Lock ERP</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Page Content */}
      {children}
    </div>
  );
}
