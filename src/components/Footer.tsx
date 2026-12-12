import React from 'react';
import Link from 'next/link';
import { COMPANY_INFO } from '@/data/company';
import { 
  Phone, 
  MapPin, 
  Clock, 
  ShieldCheck, 
  Truck, 
  Package, 
  CheckCircle2, 
  ArrowRight,
  MessageSquare
} from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      {/* Trust & Dispatch Assurance Banner */}
      <div className="border-b border-slate-800/80 bg-slate-900/60 py-8 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6 text-sm">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center flex-shrink-0 text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white">Direct Manufacturer</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Established 2004 in Ludhiana. 100% In-house knitting & garment manufacturing.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 text-emerald-400">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white">Free Wholesale Packing</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Strong protective parcel packaging provided completely free of charge.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center flex-shrink-0 text-blue-400">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white">Transport Across India</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Free delivery up to Ludhiana transport booking office for nationwide dispatch.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center flex-shrink-0 text-purple-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-white">₹30,000 Minimum Order</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Transparent wholesale pricing designed exclusively for shopkeepers & distributors.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand Column */}
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-amber-400/70 bg-slate-900 text-amber-300 font-black text-[9px] flex items-center justify-center text-center leading-tight px-1">
              YOUR LOGO
            </div>
            <div>
              <h3 className="text-lg font-black text-white tracking-tight">{COMPANY_INFO.name.toUpperCase()}</h3>
              <p className="text-xs text-amber-400 font-semibold">{COMPANY_INFO.tagline}</p>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your custom manufacturing &amp; digital wholesale showroom platform. Replace this text and logo with your business details.
          </p>
          <div className="pt-2 flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-300">Brand Tag:</span>
            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs px-2 py-0.5 rounded font-mono">
              YOUR LOGO
            </span>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-2.5">
            Product Catalog
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/catalog" className="hover:text-amber-400 transition flex items-center">
                <ArrowRight className="w-3 h-3 mr-1 text-slate-500" />
                All Products
              </Link>
            </li>
            <li>
              <Link href="/catalog?cat=gents" className="hover:text-amber-400 transition flex items-center">
                <ArrowRight className="w-3 h-3 mr-1 text-slate-500" />
                Category 1
              </Link>
            </li>
            <li>
              <Link href="/catalog?cat=ladies" className="hover:text-amber-400 transition flex items-center">
                <ArrowRight className="w-3 h-3 mr-1 text-slate-500" />
                Category 2
              </Link>
            </li>
            <li>
              <Link href="/catalog?cat=kids" className="hover:text-amber-400 transition flex items-center">
                <ArrowRight className="w-3 h-3 mr-1 text-slate-500" />
                Category 3
              </Link>
            </li>
          </ul>
        </div>

        {/* Commercial Policies */}
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-2.5">
            Commercial Terms
          </h4>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-start">
              <span className="text-amber-400 font-bold mr-1.5">•</span>
              <span><strong>Orders:</strong> Direct factory &amp; wholesale booking.</span>
            </li>
            <li className="flex items-start">
              <span className="text-amber-400 font-bold mr-1.5">•</span>
              <span><strong>Packing:</strong> Standard wholesale bundle packaging.</span>
            </li>
            <li className="flex items-start">
              <span className="text-amber-400 font-bold mr-1.5">•</span>
              <span><strong>Dispatch:</strong> Transport &amp; courier dispatch tracking.</span>
            </li>
            <li className="pt-2">
              <Link
                href="/admin"
                className="inline-block text-[11px] text-slate-500 hover:text-slate-300 underline"
              >
                Owner Administration Dashboard →
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact & Location */}
        <div>
          <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-2.5">
            Showroom &amp; Factory
          </h4>
          <div className="space-y-3 text-xs">
            <div className="flex items-start space-x-2.5">
              <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <span>{COMPANY_INFO.address}</span>
            </div>
            <div className="flex items-center space-x-2.5">
              <Phone className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <div className="flex flex-col">
                <span className="font-semibold">
                  {COMPANY_INFO.primaryPhone ? `+91 ${COMPANY_INFO.primaryPhone}` : '+91 XXXXX-XXXXX'}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2.5">
              <Clock className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <span>{COMPANY_INFO.businessHours}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="border-t border-slate-900 py-4 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© {new Date().getFullYear()} {COMPANY_INFO.name}. All Rights Reserved.</p>
          <p className="text-[11px] text-slate-600">
            Digital Showroom &amp; Factory ERP Platform
          </p>
        </div>
      </div>
    </footer>
  );
}
