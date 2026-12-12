'use client';

import React, { useState } from 'react';
import { COMPANY_INFO } from '@/data/company';
import { 
  Package, 
  Sparkles, 
  MessageSquare, 
  Calculator, 
  Check, 
  Truck, 
  ShieldCheck,
  TrendingDown
} from 'lucide-react';

export default function ParcelCalculator() {
  const [selectedTier, setSelectedTier] = useState<'sample' | 'small' | 'regular'>('small');

  const tiers = {
    sample: {
      name: 'Sample Parcel',
      badge: 'Try Us First',
      totalPieces: 240,
      breakdown: [
        { size: '22', rate: 60, pcs: 80 },
        { size: '26', rate: 80, pcs: 80 },
        { size: '32', rate: 100, pcs: 80 },
      ],
    },
    small: {
      name: 'Small Parcel',
      badge: 'Most Popular',
      totalPieces: 420,
      breakdown: [
        { size: '22', rate: 58, pcs: 140 },
        { size: '26', rate: 78, pcs: 140 },
        { size: '32', rate: 98, pcs: 140 },
      ],
    },
    regular: {
      name: 'Regular Parcel',
      badge: 'Best Rate Guaranteed',
      totalPieces: 576,
      breakdown: [
        { size: '22', rate: 56, pcs: 192 },
        { size: '26', rate: 76, pcs: 192 },
        { size: '32', rate: 96, pcs: 192 },
      ],
    },
  };

  const current = tiers[selectedTier];
  const totalAmount = current.breakdown.reduce(
    (acc, item) => acc + item.rate * item.pcs,
    0
  );
  const avgRate = Math.round(totalAmount / current.totalPieces);

  const whatsappMessage = `Hello LineStitch Factory! I want to book the Baby Bhalu Suit ${current.name} (${current.totalPieces} pieces).
• Estimated Total: ₹${totalAmount.toLocaleString('en-IN')} (Avg: ₹${avgRate}/pc)
• Sizes: 22, 26, 32 (Assorted Designs & Colours)
• Free Wholesale Packing included.
Please confirm parcel dispatch via transport to my city.`;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-900 text-white p-6 sm:p-8">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <span className="bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full">
              Wholesale Bundle Parcels
            </span>
            <h3 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
              Baby Bhalu Suit Parcel Rate List
            </h3>
            <p className="text-red-200 text-xs sm:text-sm mt-1 max-w-xl">
              Kids Fleece Wear, Baby Rompers & 2-Piece Sets in Assorted Colours & Animal Prints. Bigger the parcel, better the piece rate!
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl text-center">
            <span className="text-[11px] uppercase font-bold text-amber-300">Sizes in Every Parcel</span>
            <p className="text-2xl font-black text-white mt-0.5">22 • 26 • 32</p>
          </div>
        </div>

        {/* Tier Selector Buttons */}
        <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4">
          {(['sample', 'small', 'regular'] as const).map((tierKey) => {
            const tier = tiers[tierKey];
            const isSelected = selectedTier === tierKey;
            return (
              <button
                key={tierKey}
                onClick={() => setSelectedTier(tierKey)}
                className={`py-3 px-2 sm:px-4 rounded-xl text-center transition border ${
                  isSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg font-black'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/20 font-bold'
                }`}
              >
                <div className="text-[10px] sm:text-xs uppercase tracking-wider opacity-90">
                  {tier.badge}
                </div>
                <div className="text-sm sm:text-base">{tier.name}</div>
                <div className="text-xs sm:text-sm opacity-80">{tier.totalPieces} Pcs</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Breakdown Details */}
      <div className="p-6 sm:p-8 bg-slate-50">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {current.breakdown.map((row) => (
            <div
              key={row.size}
              className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex justify-between items-center"
            >
              <div>
                <span className="text-xs font-bold text-slate-400">Size</span>
                <p className="text-2xl font-black text-slate-900">{row.size}</p>
                <span className="text-xs text-slate-500 font-medium">{row.pcs} Pieces</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-emerald-600">Wholesale Rate</span>
                <p className="text-2xl font-black text-slate-900">₹{row.rate}</p>
                <span className="text-[11px] text-slate-400">per piece</span>
              </div>
            </div>
          ))}
        </div>

        {/* Parcel Total Box */}
        <div className="bg-white p-6 rounded-2xl border border-amber-200 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                {current.name} Total Summary
              </span>
              <span className="text-xs text-slate-500">• {current.totalPieces} Assorted Pieces</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-black text-slate-900">
                ₹{totalAmount.toLocaleString('en-IN')}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                (Avg. ₹{avgRate} / piece)
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Includes 100% Free Wholesale Parcel Packaging & Ludhiana Transport Delivery</span>
            </p>
          </div>

          {/* Book Parcel WhatsApp Button */}
          <a
            href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm px-6 py-4 rounded-xl shadow-lg transition"
          >
            <MessageSquare className="w-5 h-5" />
            <span>Book This Parcel on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
