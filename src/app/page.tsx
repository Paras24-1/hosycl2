'use client';

import React from 'react';
import Link from 'next/link';
import {
  Factory, Layers, Package, BookOpen, Shirt, Truck, ArrowRight, Sparkles, Store
} from 'lucide-react';
import { COMPANY_INFO } from '@/data/company';
import { ALL_PRODUCTS } from '@/data/products';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white py-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-10">
          <div className="space-y-5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Digital Showroom &amp; Manufacturing ERP</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-amber-400/70 bg-white/10 flex items-center justify-center text-[11px] font-black text-amber-300 text-center leading-tight px-2 flex-shrink-0">
                YOUR LOGO
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                  {COMPANY_INFO.name}
                </h1>
                <p className="text-sm text-slate-300 mt-1">{COMPANY_INFO.tagline}</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Manage your factory cutting lots, fabric stock, warehouse inventory, product master, day book &amp; parchi, piece-rate line production, and wholesale dispatch from one unified platform.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/production"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition shadow-lg"
              >
                <Factory className="w-4 h-4" />
                Open Factory ERP
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/line-production"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition"
              >
                <Layers className="w-4 h-4" />
                LineStitch Piece-Rate ERP
              </Link>
              <Link
                href="/dispatch"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 transition"
              >
                <Truck className="w-4 h-4" />
                Dispatch &amp; Accounts
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full max-w-md">
            {[
              { href: '/production', title: 'Production & Wages', desc: 'Lots, AI Scanner & Passbooks', icon: Factory, color: 'text-amber-300' },
              { href: '/production', title: 'Fabric & Warehouse', desc: 'Stock, GR & In-Transit', icon: Package, color: 'text-emerald-300' },
              { href: '/production', title: 'Day Book & Parchi', desc: 'Cash flow & payment slips', icon: BookOpen, color: 'text-sky-300' },
              { href: '/catalog', title: 'Product Catalog', desc: 'Digital showroom & quotes', icon: Store, color: 'text-indigo-300' },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <Link
                  key={i}
                  href={card.href}
                  className="rounded-2xl p-4 bg-white/5 border border-white/10 hover:bg-white/10 transition space-y-2"
                >
                  <Icon className={`w-6 h-6 ${card.color}`} />
                  <div className="text-sm font-bold text-white">{card.title}</div>
                  <div className="text-xs text-slate-400">{card.desc}</div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Showroom Catalog Placeholder */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Showroom Catalog</h2>
            <p className="text-sm text-slate-500">Your business products will appear here once added</p>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200"
          >
            View Full Catalog <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {ALL_PRODUCTS.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
            <Shirt className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-base font-bold text-slate-800">No Showroom Products Added Yet</div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              This is a clean workspace for your business. Add your own styles in <strong>Product Master</strong> inside the Factory ERP.
            </p>
            <div className="pt-2">
              <Link
                href="/production"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Open Factory ERP → Product Master
              </Link>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
