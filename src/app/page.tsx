import React from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS, CATEGORIES } from '@/data/products';
import { COMPANY_INFO } from '@/data/company';
import ProductCard from '@/components/ProductCard';
import {
  ShieldCheck, Sparkles, MessageSquare, Phone, ArrowRight,
  Package, Truck, Layers, Factory, CheckCircle2, MapPin,
  ChevronRight, TrendingUp, Clock, HelpCircle, ShoppingBag,
  Zap, Star, Award, Users, Box, ArrowUpRight
} from 'lucide-react';

export default function HomePage() {
  const featuredProducts = ALL_PRODUCTS.slice(0, 8);

  return (
    <div className="bg-white" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>

      {/* ═══════════════════════════════════════════════════════════════
          1. HERO — Split layout: text left, visual right
      ═══════════════════════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#0a0e1a 0%,#0f172a 50%,#1e1b4b 100%)' }}
      >
        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Purple glow */}
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle,#6366f1,transparent)' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left: Text */}
          <div className="space-y-7">
            {/* Badge */}
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border"
              style={{ background: 'rgba(99,102,241,0.12)', borderColor: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}
            >
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
              Direct Ludhiana Manufacturer · Est. 2004
            </div>

            {/* Headline */}
            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-white">
                India's Premium
                <br />
                <span
                  className="font-black"
                  style={{ background: 'linear-gradient(90deg,#f59e0b,#fbbf24,#f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                >
                  Winterwear
                </span>
                <br />
                Manufacturer
              </h1>
              <p className="mt-4 text-slate-400 text-base sm:text-lg leading-relaxed max-w-lg">
                LineStitch Factory — <strong className="text-white">Gents, Ladies & Kids</strong> winterwear with complete backward integration. In-house fabric knitting & stitching, direct from our factory in Ludhiana.
              </p>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap gap-2.5">
              {[
                { icon: CheckCircle2, text: 'Heavy 270 GSM & Halka 230 GSM', color: '#10b981' },
                { icon: Package, text: 'MOQ ₹30,000', color: '#f59e0b' },
                { icon: Truck, text: '100% Free Packing', color: '#6366f1' },
              ].map((b, i) => {
                const Icon = b.icon;
                return (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1' }}
                  >
                    <Icon className="w-3.5 h-3.5 flex-shrink-0" style={{ color: b.color }} />
                    {b.text}
                  </div>
                );
              })}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/catalog"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-black text-sm transition shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg,#f59e0b,#f97316)', color: '#1c1917' }}
              >
                <Layers className="w-4 h-4" />
                Explore 2026/27 Catalog
              </Link>
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(
                  'Hello LineStitch Factory! I opened your digital showroom and would like your 2026/27 wholesale prices.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm text-white transition border"
                style={{ background: 'rgba(22,163,74,0.15)', borderColor: 'rgba(22,163,74,0.4)' }}
              >
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                Inquire on WhatsApp
              </a>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-4 pt-2">
              {[
                { value: '20+', label: 'Years Manufacturing' },
                { value: '14+', label: 'Product Lines' },
                { value: '₹30k', label: 'Min Wholesale Order' },
              ].map((s, i) => (
                <div key={i} className="text-center border-r last:border-r-0" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                  <div className="text-2xl font-black" style={{ color: '#f59e0b' }}>{s.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Visual card */}
          <div className="relative">
            <div
              className="relative rounded-3xl overflow-hidden border shadow-2xl"
              style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)' }}
            >
              {/* Logo showcase */}
              <div
                className="aspect-[4/3] flex items-center justify-center p-10 relative"
                style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.05))' }}
              >
                <img
                  src={COMPANY_INFO.logoEmblem}
                  alt="LineStitch Factory"
                  className="w-3/4 h-3/4 object-contain drop-shadow-2xl"
                />
                {/* Floating badges */}
                <div
                  className="absolute top-5 right-5 px-3 py-1.5 rounded-xl text-xs font-black"
                  style={{ background: 'linear-gradient(135deg,#f59e0b,#f97316)', color: '#1c1917' }}
                >
                  SINCE 2004
                </div>
                <div
                  className="absolute bottom-5 left-5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white border"
                  style={{ background: 'rgba(0,0,0,0.5)', borderColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)' }}
                >
                  🏭 Manufacturing Unit
                </div>
              </div>

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-px" style={{ background: 'rgba(255,255,255,0.08)' }}>
                {[
                  { label: 'Backward Integration', value: 'In-House Knitting & Stitching', icon: Factory, color: '#6366f1' },
                  { label: 'Quality Assurance', value: '270 GSM Heavy · 230 GSM Halka', icon: Award, color: '#f59e0b' },
                  { label: 'Wholesale MOQ', value: '₹30,000 — Mix & Match OK', icon: Package, color: '#10b981' },
                  { label: 'Dispatch', value: 'Free Packing · All India', icon: Truck, color: '#8b5cf6' },
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={i}
                      className="p-4"
                      style={{ background: 'rgba(10,14,26,0.6)' }}
                    >
                      <Icon className="w-4 h-4 mb-2" style={{ color: item.color }} />
                      <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#6b7280' }}>{item.label}</div>
                      <div className="text-xs font-bold text-white mt-0.5 leading-snug">{item.value}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Floating WhatsApp ping */}
            <div
              className="absolute -bottom-4 -right-4 flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-xl border text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)', borderColor: 'rgba(255,255,255,0.1)' }}
            >
              <MessageSquare className="w-4 h-4" />
              Available on WhatsApp
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          2. TRUST BAR
      ═══════════════════════════════════════════════════════════════ */}
      <div className="border-y" style={{ borderColor: '#e5e7eb', background: '#f9fafb' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          {[
            { icon: ShieldCheck, text: 'Factory Direct — No Middlemen', color: '#6366f1' },
            { icon: Zap, text: 'AI-Powered ERP + Dispatch System', color: '#8b5cf6' },
            { icon: Award, text: '20+ Years Manufacturing Excellence', color: '#f59e0b' },
            { icon: Users, text: 'Trusted by 500+ Wholesale Retailers', color: '#10b981' },
          ].map((t, i) => {
            const Icon = t.icon;
            return (
              <div key={i} className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: t.color }} />
                {t.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          3. CATEGORY CARDS
      ═══════════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
          <div>
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
              style={{ background: '#eef2ff', color: '#4f46e5', border: '1px solid #c7d2fe' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              2026/27 Winter Collection
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-slate-500 mt-1 max-w-lg">
              From 270 GSM Foma to plush cardigans — find the right winterwear for your market.
            </p>
          </div>
          <Link
            href="/catalog"
            className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-xl border transition hover:bg-slate-50"
            style={{ borderColor: '#e5e7eb', color: '#374151' }}
          >
            View All 14+ Lines <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              href: '/catalog?cat=gents',
              img: '/products/gents_foma_heavy/page_2_main.jpeg',
              label: 'Gents Winterwear',
              title: 'Foma Heavy & Halka, Fleece, TPU Jackets',
              desc: '270 GSM Heavy, 230 GSM Halka, Air Jordan Pullovers, TPU Windcheaters',
              accentColor: '#6366f1',
              accentBg: 'rgba(99,102,241,0.9)',
            },
            {
              href: '/catalog?cat=ladies',
              img: '/products/full_hair_ladies_cardigan/page_2_img_1.jpeg',
              label: 'Ladies Winterwear',
              title: 'Full Hair Cardigans, Coty, SAP Fleece',
              desc: 'Hair Touch Ban Coty, Pearl Moti Cardigans, Velvet & SAP Russian Fleece',
              accentColor: '#ec4899',
              accentBg: 'rgba(236,72,153,0.9)',
            },
            {
              href: '/catalog?cat=kids',
              img: '/products/boys_foma_heavy/page_2_main.jpeg',
              label: 'Kids & Boys Wear',
              title: 'Boys Foma, Baby Bhalu Suits & TPU',
              desc: '270 GSM Boys Hoodies, Reversible TPU Windcheaters, Bhalu Romper Bundles',
              accentColor: '#f59e0b',
              accentBg: 'rgba(245,158,11,0.9)',
            },
          ].map((cat, i) => (
            <Link
              key={i}
              href={cat.href}
              className="group relative rounded-3xl overflow-hidden aspect-[4/3] shadow-md hover:shadow-2xl transition duration-300"
            >
              <img
                src={cat.img}
                alt={cat.label}
                className="absolute inset-0 w-full h-full object-cover object-top transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />
              <div className="absolute inset-0 p-6 flex flex-col justify-end">
                <span
                  className="inline-block self-start text-[10px] font-black px-2.5 py-1 rounded-lg mb-2 text-white"
                  style={{ background: cat.accentColor }}
                >
                  {cat.label}
                </span>
                <h3 className="text-xl font-black text-white leading-tight group-hover:text-amber-300 transition">
                  {cat.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1">{cat.desc}</p>
                <div className="mt-3 flex items-center gap-1 text-xs font-bold" style={{ color: cat.accentColor }}>
                  Browse Catalog <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          4. FEATURED PRODUCTS
      ═══════════════════════════════════════════════════════════════ */}
      <section className="py-16 sm:py-20" style={{ background: '#f8fafc' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
                style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Authentic Factory Catalog & Prices
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Featured 2026/27 Wholesale Lines
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Confirmed pricing, verified GSM, real catalogue photographs.
              </p>
            </div>
            <Link
              href="/catalog"
              className="mt-4 md:mt-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition shadow-sm"
              style={{ background: 'linear-gradient(135deg,#1e293b,#334155)' }}
            >
              View All Products <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          5. BACKWARD INTEGRATION
      ═══════════════════════════════════════════════════════════════ */}
      <section
        className="py-16 sm:py-24 px-4 sm:px-6"
        style={{ background: 'linear-gradient(135deg,#0a0e1a,#0f172a,#1e1b4b)' }}
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border mb-4"
              style={{ background: 'rgba(99,102,241,0.12)', borderColor: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}
            >
              <Factory className="w-3.5 h-3.5" />
              Why Wholesale Buyers Prefer Us
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Complete Backward Integration
            </h2>
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              Unlike traders & middlemen, <strong className="text-white">LineStitch Factory</strong> controls every step — from raw yarn knitting to the finished, packed garment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                icon: Factory,
                title: 'In-House Fabric Knitting',
                desc: 'We knit Heavy Foma (270 GSM), Halka Foma (230 GSM), Fleece & specialty winter fabrics — guaranteeing consistent yarn weight and hand-feel.',
                color: '#6366f1',
                bg: 'rgba(99,102,241,0.08)',
                border: 'rgba(99,102,241,0.2)',
              },
              {
                step: '02',
                icon: Sparkles,
                title: 'In-House Garment Production',
                desc: 'Modern stitching, computerized embroidery, screen printing & zipper insertion. Direct production eliminates middlemen — giving you true factory wholesale rates.',
                color: '#10b981',
                bg: 'rgba(16,185,129,0.08)',
                border: 'rgba(16,185,129,0.2)',
              },
              {
                step: '03',
                icon: Truck,
                title: 'Fast Dispatch & Free Packing',
                desc: '100% free wholesale parcel packing. Orders go directly to the Ludhiana transport booking office for prompt all-India transit.',
                color: '#f59e0b',
                bg: 'rgba(245,158,11,0.08)',
                border: 'rgba(245,158,11,0.2)',
              },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <div
                  key={i}
                  className="rounded-2xl p-6 border"
                  style={{ background: card.bg, borderColor: card.border }}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ background: `${card.color}20` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: card.color }} />
                    </div>
                    <span className="text-4xl font-black opacity-20 text-white font-mono">{card.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{card.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          6. HOW IT WORKS
      ═══════════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="text-center max-w-xl mx-auto mb-12">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
            style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a' }}
          >
            <Zap className="w-3.5 h-3.5" />
            Transparent Process
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            How Wholesale Ordering Works
          </h2>
          <p className="text-sm text-slate-500 mt-2">Simple, transparent, and direct for retailers and distributors.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { num: '01', title: 'Explore Showroom', desc: 'Browse confirmed 2026/27 catalogs, actual photographs, GSM specs, and wholesale piece rates.', color: '#6366f1' },
            { num: '02', title: 'Select or Quote', desc: 'Add required styles to the quotation basket or tap "Order on WhatsApp" for instant booking.', color: '#8b5cf6' },
            { num: '03', title: 'Invoice Confirmation', desc: 'Our team shares proforma invoice, confirmed color sets, and dispatch schedule via WhatsApp.', color: '#10b981' },
            { num: '04', title: 'Free Packing & Dispatch', desc: 'Parcels are securely packed with free wholesale packing and handed to your preferred transport.', color: '#f59e0b' },
          ].map((step, i) => (
            <div
              key={i}
              className="relative rounded-2xl p-6 border hover:shadow-lg transition group"
              style={{ background: '#fff', borderColor: '#e5e7eb' }}
            >
              <div
                className="absolute top-0 left-0 w-1 h-full rounded-l-2xl transition group-hover:h-full"
                style={{ background: step.color }}
              />
              <span className="text-4xl font-black font-mono" style={{ color: step.color, opacity: 0.2 }}>{step.num}</span>
              <h4 className="font-bold text-slate-900 text-base mt-2">{step.title}</h4>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          7. LOCATION CARD
      ═══════════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div
          className="rounded-3xl border overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-2"
          style={{ borderColor: '#e5e7eb' }}
        >
          {/* Text side */}
          <div className="p-8 sm:p-12 space-y-6" style={{ background: '#fff' }}>
            <div>
              <span
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
                style={{ background: '#fef3c7', color: '#d97706', border: '1px solid #fde68a' }}
              >
                <MapPin className="w-3.5 h-3.5" />
                Verified Physical Location
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Visit Our Showroom in Ludhiana
              </h3>
              <p className="text-sm text-slate-500 mt-2">
                Wholesale buyers are always welcome to inspect ready stock and sample collections in person.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { icon: MapPin, label: 'Showroom & Mill Address', value: COMPANY_INFO.address, color: '#f59e0b' },
                { icon: Phone, label: 'Direct Contact', value: `+91 ${COMPANY_INFO.primaryPhone} · +91 ${COMPANY_INFO.secondaryPhone}`, color: '#10b981' },
                { icon: Clock, label: 'Business Hours', value: COMPANY_INFO.businessHours, color: '#6366f1' },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${item.color}15` }}>
                      <Icon className="w-4 h-4" style={{ color: item.color }} />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{item.label}</div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">{item.value}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={COMPANY_INFO.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition"
                style={{ background: 'linear-gradient(135deg,#1e293b,#334155)' }}
              >
                <MapPin className="w-4 h-4 text-amber-400" />
                Open on Google Maps
              </a>
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent('Hello LineStitch Factory! I am planning to visit your Ludhiana showroom. Please share your location.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition"
                style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}
              >
                <MessageSquare className="w-4 h-4" />
                Send Location on WhatsApp
              </a>
            </div>
          </div>

          {/* Image side */}
          <div
            className="flex items-center justify-center p-8 border-t lg:border-t-0 lg:border-l"
            style={{ background: '#f8fafc', borderColor: '#e5e7eb' }}
          >
            <div className="max-w-sm w-full rounded-2xl overflow-hidden shadow-md border" style={{ borderColor: '#e5e7eb' }}>
              <img src={COMPANY_INFO.visitingCard} alt="LineStitch Factory Visiting Card" className="w-full h-auto object-contain" />
              <div className="p-3 text-center border-t" style={{ borderColor: '#e5e7eb', background: '#fff' }}>
                <p className="text-[11px] text-slate-500 font-semibold">Official Visiting Card · Main Unit, Ludhiana</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          8. FAQ
      ═══════════════════════════════════════════════════════════════ */}
      <section className="py-16" style={{ background: '#f8fafc' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3"
              style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a' }}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Wholesale FAQ
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Frequently Asked by Retailers
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                q: 'What is the Minimum Order Quantity (MOQ)?',
                a: 'Our standard wholesale MOQ is ₹30,000 total order value. You can mix and match different product categories (Gents, Ladies, Kids) and size sets within the single parcel.',
                color: '#6366f1',
              },
              {
                q: 'How are parcels packed and dispatched?',
                a: 'We provide 100% free wholesale packing using heavy-duty protective parcel wrap. We deliver the packed goods to your chosen transport booking office in Ludhiana free of charge.',
                color: '#10b981',
              },
              {
                q: 'What does Backward Integration mean for my shop?',
                a: 'Because we manufacture the fabric and stitch the garments in-house, there are zero middleman commissions. You get exact 270 GSM / 230 GSM quality and unbeatable wholesale margins.',
                color: '#8b5cf6',
              },
              {
                q: 'Can I request a sample parcel first?',
                a: 'Yes! For fast-moving items like our Baby Bhalu Suit, we offer a dedicated Sample Parcel of 240 pieces across sizes 22, 26, and 32 so you can test quality before large orders.',
                color: '#f59e0b',
              },
            ].map((faq, i) => (
              <div
                key={i}
                className="rounded-2xl p-5 border hover:shadow-sm transition"
                style={{ background: '#fff', borderColor: '#e5e7eb', borderLeft: `3px solid ${faq.color}` }}
              >
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 flex-shrink-0" style={{ color: faq.color }} />
                  {faq.q}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed pl-6">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════
          9. BOTTOM CTA
      ═══════════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div
          className="rounded-3xl p-8 sm:p-14 text-white text-center relative overflow-hidden shadow-2xl"
          style={{ background: 'linear-gradient(135deg,#064e3b,#065f46,#047857)' }}
        >
          {/* Dots overlay */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: 'radial-gradient(circle,#fff 1px,transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <div className="text-3xl sm:text-5xl font-black tracking-tight">
              Ready to Place Your Wholesale Order?
            </div>
            <p className="text-emerald-200 text-sm">
              Connect directly with our sales team on WhatsApp for today's ready dispatch stock, size charts, and proforma invoices.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent('Hello LineStitch Factory! I want to discuss wholesale booking for my shop.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-black text-sm text-emerald-900 shadow-xl transition hover:shadow-2xl hover:-translate-y-0.5"
                style={{ background: '#fff' }}
              >
                <MessageSquare className="w-4 h-4 text-emerald-700" />
                Chat on WhatsApp (+91 {COMPANY_INFO.primaryPhone})
              </a>
              <Link
                href="/quotation"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-sm text-white transition border"
                style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.3)' }}
              >
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                Open Quotation Basket
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
