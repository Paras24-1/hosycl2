'use client';

import React, { useState } from 'react';
import { COMPANY_INFO } from '@/data/company';
import { 
  MapPin, 
  Phone, 
  MessageSquare, 
  Clock, 
  Truck, 
  Package, 
  ShieldCheck, 
  CheckCircle2, 
  Send
} from 'lucide-react';

export default function ContactPage() {
  const [sampleName, setSampleName] = useState('');
  const [sampleShop, setSampleShop] = useState('');
  const [samplePhone, setSamplePhone] = useState('');
  const [sampleCity, setSampleCity] = useState('');
  const [sampleItems, setSampleItems] = useState('');
  const [sampleSubmitted, setSampleSubmitted] = useState(false);

  const handleSampleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!samplePhone.trim()) {
      alert('Please enter your mobile phone number.');
      return;
    }

    const message = `*WHOLESALE SAMPLE / CATALOG ENQUIRY*
*LineStitch Factory — Ludhiana*

*Buyer Info:*
• Name: ${sampleName || 'Direct Retailer'}
• Firm: ${sampleShop || 'Retail Store'}
• Mobile: ${samplePhone}
• City: ${sampleCity || 'Not specified'}

*Items of Interest:*
${sampleItems || 'Complete 2026/27 Catalog & Samples'}

Please share your sample terms, parcel policies, and dispatch details.`;

    const url = `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    setSampleSubmitted(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black uppercase tracking-wider px-3.5 py-1 rounded-full">
          Direct Mill Contact
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
          Factory & Sales Showroom
        </h1>
        <p className="text-xs sm:text-base text-slate-600">
          Located in the heart of Ludhiana's textile hub. Connect directly with our manufacturing desk for orders, samples, or to visit our showroom.
        </p>
      </div>

      {/* Main Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <MapPin className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">Showroom & Mill Address</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {COMPANY_INFO.address}
          </p>
          <a
            href={COMPANY_INFO.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-bold text-amber-600 hover:text-amber-700 underline pt-1"
          >
            Open in Google Maps →
          </a>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Phone className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">Phone & WhatsApp</h3>
          <div className="space-y-1 text-xs">
            <p>
              <span className="text-slate-400">Primary (Calls & WA): </span>
              <a href={`tel:+91${COMPANY_INFO.primaryPhone}`} className="font-bold text-emerald-700 hover:underline">
                +91 {COMPANY_INFO.primaryPhone}
              </a>
            </p>
            <p>
              <span className="text-slate-400">Secondary (Sales Desk): </span>
              <a href={`tel:+91${COMPANY_INFO.secondaryPhone}`} className="font-bold text-slate-700 hover:underline">
                +91 {COMPANY_INFO.secondaryPhone}
              </a>
            </p>
          </div>
          <a
            href={`https://wa.me/${COMPANY_INFO.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-bold text-emerald-600 hover:text-emerald-700 underline pt-1"
          >
            Start WhatsApp Chat →
          </a>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">Working Hours</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {COMPANY_INFO.businessHours}
          </p>
          <p className="text-[11px] text-slate-400">
            WhatsApp messages are monitored 24/7 for prompt order processing.
          </p>
        </div>
      </div>

      {/* Visiting Card & Sample Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Visiting Card Showcase */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <span className="text-xs font-black uppercase tracking-wider text-slate-400">
            Business Credentials
          </span>
          <h3 className="text-xl font-black text-slate-900">
            Verified Physical Presence
          </h3>
          <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-sm bg-slate-50">
            <img
              src={COMPANY_INFO.visitingCard}
              alt="LineStitch Factory Visiting Card"
              className="w-full h-auto object-contain"
            />
          </div>
          <div className="bg-slate-50 p-4 rounded-xl text-xs text-slate-600 space-y-1.5">
            <p className="font-bold text-slate-900">Visiting Ludhiana?</p>
            <p>
              Main Industrial Area is situated next to Main Unit in the central hosiery market of Ludhiana. Feel free to call us for directions before arriving.
            </p>
          </div>
        </div>

        {/* Right: Sample & Catalog Request Form */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-md space-y-6">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
              Wholesale Sample Policy
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
              Request Samples or Custom Catalog
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Test our fabric hand-feel, stitching strength, and GSM before placing volume wholesale orders.
            </p>
          </div>

          {sampleSubmitted ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <h4 className="font-bold text-emerald-950 text-base">Sample Request Sent!</h4>
              <p className="text-xs text-emerald-800">
                Your request has been forwarded to our WhatsApp sales line. We will contact you with sample policies and dispatch details.
              </p>
              <button
                onClick={() => setSampleSubmitted(false)}
                className="mt-2 text-xs font-bold text-emerald-900 underline"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSampleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    placeholder="Full name"
                    value={sampleName}
                    onChange={(e) => setSampleName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Firm / Shop Name
                  </label>
                  <input
                    type="text"
                    placeholder="Shop name"
                    value={sampleShop}
                    onChange={(e) => setSampleShop(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile"
                    value={samplePhone}
                    onChange={(e) => setSamplePhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    City / State
                  </label>
                  <input
                    type="text"
                    placeholder="Destination city"
                    value={sampleCity}
                    onChange={(e) => setSampleCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Products or Samples Needed
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Foma Heavy 270 GSM samples, Full Hair Cardigan samples, or Baby Bhalu Suit sample parcel..."
                  value={sampleItems}
                  onChange={(e) => setSampleItems(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm py-3.5 rounded-xl shadow-md transition"
              >
                <Send className="w-4 h-4 text-amber-400" />
                <span>Send Sample Request via WhatsApp</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
