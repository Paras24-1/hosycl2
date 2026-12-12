'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Lock, X, KeyRound, UserCheck, AlertTriangle } from 'lucide-react';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, loginWithPin } = useAuth();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  if (!isAuthModalOpen) return null;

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
      setPin('');
    } else {
      setErrorMsg('');
      closeAuthModal();
      router.push('/production');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-2xl relative">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1.5 mb-5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 mb-1">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black">Staff & Owner ERP Login</h2>
          <p className="text-xs text-slate-400">
            Enter your 4-digit PIN code to unlock the factory ERP
          </p>
        </div>

        {/* PIN Dots */}
        <div className="flex justify-center space-x-3 mb-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-10 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-mono font-bold transition-all ${
                pin.length > idx
                  ? 'border-amber-500 bg-amber-500/20 text-amber-400 scale-105'
                  : 'border-slate-800 bg-slate-950 text-slate-600'
              }`}
            >
              {pin.length > idx ? '●' : ''}
            </div>
          ))}
        </div>

        {errorMsg && (
          <p className="text-center text-xs text-rose-400 font-semibold mb-3 flex items-center justify-center space-x-1">
            <AlertTriangle className="w-3.5 h-3.5 mr-1" />
            <span>{errorMsg}</span>
          </p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2 max-w-[240px] mx-auto mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleDigitClick(digit)}
              className="h-10 rounded-xl bg-slate-950 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-800 text-base font-bold text-slate-200 transition"
            >
              {digit}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-10 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-400 transition"
          >
            CLR
          </button>
          <button
            onClick={() => handleDigitClick('0')}
            className="h-10 rounded-xl bg-slate-950 hover:bg-slate-800 active:bg-amber-500 active:text-slate-950 border border-slate-800 text-base font-bold text-slate-200 transition"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            className="h-10 rounded-xl bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-400 transition"
          >
            ⌫
          </button>
        </div>

        {/* Quick Unlock */}
        <div className="border-t border-slate-800 pt-3 space-y-1.5">
          <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-wider">
            Quick Authorized Login
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => attemptLogin('1984')}
              className="flex items-center justify-center space-x-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 py-1.5 px-2 rounded-xl text-xs font-bold transition"
            >
              <KeyRound className="w-3 h-3" />
              <span>Owner (1984)</span>
            </button>
            <button
              onClick={() => attemptLogin('2004')}
              className="flex items-center justify-center space-x-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 py-1.5 px-2 rounded-xl text-xs font-bold transition"
            >
              <UserCheck className="w-3 h-3" />
              <span>Manager (2004)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
