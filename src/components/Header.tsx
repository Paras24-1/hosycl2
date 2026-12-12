'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { COMPANY_INFO } from '@/data/company';
import {
  Phone, MessageSquare, ShoppingBag, Menu, X, MapPin,
  ShieldCheck, Factory, Truck, Lock, LogOut, Settings,
  Layers, ChevronDown, Sparkles, Store
} from 'lucide-react';

export default function Header() {
  const { totalItems } = useCart();
  const { isAuthenticated, role, logout, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* ── Announcement Ticker ─────────────────────────────────────── */}
      <div
        className="text-white text-[11px] font-semibold py-2 px-4 overflow-hidden"
        style={{ background: 'linear-gradient(90deg,#1e1b4b,#312e81,#1e1b4b)' }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-none">
            <span className="flex items-center gap-1.5 text-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
              Ludhiana Factory Direct · Est. 2004
            </span>
            <span className="text-indigo-500">•</span>
            <span className="text-indigo-200">In-House Fabric & Garment Manufacturing</span>
            <span className="text-indigo-500">•</span>
            <span className="text-amber-300 font-bold">Wholesale MOQ ₹30,000</span>
            <span className="text-indigo-500">•</span>
            <span className="text-emerald-400 font-bold">100% Free Packing</span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <a
              href={`tel:+91${COMPANY_INFO.primaryPhone}`}
              className="flex items-center gap-1 text-white hover:text-amber-300 transition font-bold"
            >
              <Phone className="w-3 h-3 text-amber-400" />
              +91 {COMPANY_INFO.primaryPhone}
            </a>
            <span className="text-indigo-600 hidden sm:inline">|</span>
            <a
              href={`tel:+91${COMPANY_INFO.secondaryPhone}`}
              className="hidden sm:flex items-center gap-1 text-indigo-300 hover:text-white transition"
            >
              <Phone className="w-3 h-3" />
              +91 {COMPANY_INFO.secondaryPhone}
            </a>
          </div>
        </div>
      </div>

      {/* ── Main Header ─────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50 transition-all duration-300"
        style={{
          background: scrolled ? 'rgba(255,255,255,0.97)' : '#fff',
          borderBottom: '1px solid #e5e7eb',
          backdropFilter: 'blur(12px)',
          boxShadow: scrolled ? '0 1px 20px rgba(0,0,0,0.08)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm border border-indigo-100 transition group-hover:shadow-md"
              style={{ background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' }}
            >
              <img
                src={COMPANY_INFO.logoEmblem}
                alt="LineStitch Factory"
                className="w-full h-full object-cover rounded-2xl opacity-90"
              />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-base font-black tracking-tight text-slate-900 group-hover:text-indigo-700 transition leading-none">
                  LineStitch Factory
                </span>
                <span
                  className="text-[10px] font-black px-1.5 py-0.5 rounded-md border leading-none"
                  style={{ background: '#eef2ff', color: '#4f46e5', borderColor: '#c7d2fe' }}
                >
                  ERP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-none">
                Garment Manufacturing & Wholesale
              </p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1 whitespace-nowrap">
            {[
              { href: '/', label: 'Showroom', icon: Store },
              { href: '/catalog', label: 'Catalog', icon: Layers },
              { href: '/contact', label: 'Factory', icon: MapPin },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 transition whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                {label}
              </Link>
            ))}

            {/* ERP Divider + Links */}
            {isAuthenticated ? (
              <div className="flex items-center gap-1 pl-2 ml-1 border-l border-slate-200 whitespace-nowrap">
                <Link
                  href="/production"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap"
                  style={{ background: '#eef2ff', color: '#4f46e5', border: '1px solid #c7d2fe' }}
                >
                  <Factory className="w-3.5 h-3.5 flex-shrink-0" />
                  Factory ERP
                </Link>
                <Link
                  href="/dispatch"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap"
                  style={{ background: '#fef9c3', color: '#854d0e', border: '1px solid #fde047' }}
                >
                  <Truck className="w-3.5 h-3.5 flex-shrink-0" />
                  Dispatch
                </Link>
                {role === 'owner' && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition border border-slate-200 whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5 flex-shrink-0" />
                    Admin
                  </Link>
                )}
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl whitespace-nowrap"
                  style={{ background: '#f1f5f9' }}
                >
                  <span className="text-[10px] font-black uppercase text-slate-700">
                    {role === 'owner' ? '👑 Owner' : '👔 Manager'}
                  </span>
                  <button onClick={logout} title="Lock ERP" className="text-slate-400 hover:text-rose-500 transition">
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={openAuthModal}
                className="flex items-center gap-1.5 ml-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition hover:bg-slate-50 whitespace-nowrap"
                style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
              >
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                Staff Login
              </button>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(
                'Hello LineStitch Factory! I am a wholesale buyer visiting your digital showroom. Please share your 2026/27 price list and booking details.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl text-white transition shadow-sm whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}
            >
              <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
              WhatsApp
            </a>

            <Link
              href="/quotation"
              className="relative flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl text-white shadow-sm transition whitespace-nowrap"
              style={{ background: 'linear-gradient(135deg,#1e293b,#334155)' }}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <span className="hidden md:inline">Quote Basket</span>
              {totalItems > 0 && (
                <span
                  className="font-black text-[10px] px-1.5 py-0.5 rounded-full animate-pulse"
                  style={{ background: '#f59e0b', color: '#1c1917' }}
                >
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border text-slate-600 hover:bg-slate-50 transition"
              style={{ borderColor: '#e5e7eb' }}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* ── Mobile Drawer ──────────────────────────────────────────── */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t px-4 pt-3 pb-5 space-y-1" style={{ borderColor: '#f3f4f6', background: '#fafafa' }}>
            {[
              { href: '/', label: 'Showroom Home', icon: Store },
              { href: '/catalog', label: '2026/27 Catalog', icon: Layers },
              { href: '/contact', label: 'Factory & Showroom', icon: MapPin },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition"
              >
                <Icon className="w-4 h-4 text-slate-400" />
                {label}
              </Link>
            ))}

            <div className="border-t pt-3 mt-2" style={{ borderColor: '#e5e7eb' }}>
              {isAuthenticated ? (
                <>
                  <div className="flex items-center justify-between px-3 py-1.5 mb-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Internal ERP ({role === 'owner' ? 'Owner' : 'Manager'})
                    </span>
                    <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="flex items-center gap-1 text-xs text-rose-500 font-bold">
                      <LogOut className="w-3.5 h-3.5" /> Lock
                    </button>
                  </div>
                  {[
                    { href: '/production', label: '🏭 Factory Production ERP' },
                    { href: '/dispatch', label: '📦 Dispatch & Accounts' },
                    ...(role === 'owner' ? [{ href: '/admin', label: '⚙️ Owner Admin' }] : []),
                  ].map(({ href, label }) => (
                    <Link key={href} href={href} onClick={() => setMobileMenuOpen(false)}
                      className="block py-2 px-3 rounded-xl text-sm font-bold text-slate-700 hover:bg-indigo-50 transition">
                      {label}
                    </Link>
                  ))}
                </>
              ) : (
                <button
                  onClick={() => { setMobileMenuOpen(false); openAuthModal(); }}
                  className="w-full flex items-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  <Lock className="w-4 h-4 text-slate-400" /> Staff / ERP Login
                </button>
              )}
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent('Hello LineStitch Factory! I want to inquire about wholesale booking.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#16a34a,#15803d)' }}
              >
                <MessageSquare className="w-4 h-4" /> WhatsApp
              </a>
              <a
                href={`tel:+91${COMPANY_INFO.primaryPhone}`}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#1e293b,#334155)' }}
              >
                <Phone className="w-4 h-4 text-amber-400" /> Call Now
              </a>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
