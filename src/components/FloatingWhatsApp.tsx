'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { COMPANY_INFO } from '@/data/company';
import { 
  MessageSquare, 
  Phone, 
  X, 
  Send, 
  Package, 
  Sparkles, 
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';

export default function FloatingWhatsApp() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  if (
    pathname?.startsWith('/production') ||
    pathname?.startsWith('/dispatch') ||
    pathname?.startsWith('/line-production')
  ) {
    return null;
  }

  const quickOptions = [
    {
      label: 'Request Complete 2026/27 Price List',
      icon: FileSpreadsheet,
      text: 'Hello LineStitch Factory! I am a garment retailer/wholesaler. Please share your complete 2026/27 wholesale catalog and price list.'
    },
    {
      label: 'Wholesale Booking & Dispatch Terms',
      icon: Package,
      text: 'Hello LineStitch Factory! I would like to place a wholesale order. Please guide me through your booking process and transport dispatch.'
    },
    {
      label: 'Inquire About Baby Bhalu Suit Parcels',
      icon: Sparkles,
      text: 'Hello LineStitch Factory! I want details and rates for the Baby Bhalu Suit bundle parcels (Sample/Small/Regular Parcel).'
    },
    {
      label: 'Speak to Owner / Sales Team',
      icon: Phone,
      text: 'Hello LineStitch Factory! I want to speak with your wholesale manager regarding an upcoming bulk purchase.'
    }
  ];

  const handleOpenWhatsApp = (customText: string) => {
    const url = `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(customText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Expanded Quick Action Card */}
      {isOpen && (
        <div className="mb-3 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="bg-emerald-600 p-4 text-white flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-white/20 border border-dashed border-white/60 flex items-center justify-center text-[8px] font-black text-center leading-tight px-1">
                YOUR LOGO
              </div>
              <div>
                <h4 className="font-extrabold text-sm leading-tight">{COMPANY_INFO.name}</h4>
                <p className="text-[11px] text-emerald-100 flex items-center gap-1 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
                  Direct Sales Support
                </p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white p-1 rounded-full hover:bg-emerald-700/50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Body */}
          <div className="p-4 bg-slate-50 space-y-2">
            <p className="text-xs text-slate-600 font-medium mb-1">
              Select an option to connect instantly on WhatsApp:
            </p>

            {quickOptions.map((opt, idx) => {
              const Icon = opt.icon;
              return (
                <button
                  key={idx}
                  onClick={() => handleOpenWhatsApp(opt.text)}
                  className="w-full text-left bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl p-3 flex items-center space-x-3 transition group text-xs text-slate-700 font-semibold shadow-xs"
                >
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 group-hover:bg-emerald-200 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="flex-1 group-hover:text-emerald-800 transition">
                    {opt.label}
                  </span>
                  <Send className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition" />
                </button>
              );
            })}
          </div>

          {/* Direct Calling & Timing Footer */}
          <div className="p-3 bg-white border-t border-slate-100 flex justify-between items-center text-xs">
            <a 
              href={`tel:+91${COMPANY_INFO.primaryPhone}`}
              className="text-slate-700 hover:text-slate-900 font-bold flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>Call: +91 {COMPANY_INFO.primaryPhone}</span>
            </a>
            <span className="text-[10px] text-slate-400">Manufacturing Unit</span>
          </div>
        </div>
      )}

      {/* Main Persistent Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-3 rounded-full shadow-xl hover:shadow-2xl transition transform hover:scale-105 active:scale-95 group focus:outline-none"
        aria-label="Contact on WhatsApp"
      >
        <div className="relative">
          <MessageSquare className="w-6 h-6 fill-current text-white" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 border-2 border-emerald-600 rounded-full"></span>
        </div>
        <span className="text-sm tracking-wide hidden sm:inline">
          {isOpen ? 'Close WhatsApp' : 'WhatsApp Wholesale'}
        </span>
      </button>
    </div>
  );
}
