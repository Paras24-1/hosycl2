'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import ErpGate from '@/components/ErpGate';
import { ALL_PRODUCTS, CATEGORIES } from '@/data/products';
import { COMPANY_INFO } from '@/data/company';
import { Product, EnquirySubmission } from '@/types';
import { 
  ShieldCheck, 
  Settings, 
  ShoppingBag, 
  Layers, 
  Edit3, 
  Save, 
  Trash2, 
  Phone, 
  MessageSquare, 
  Download, 
  CheckCircle2, 
  Clock, 
  Search,
  Plus,
  RefreshCw,
  Eye,
  TrendingUp,
  Package
} from 'lucide-react';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'enquiries' | 'settings'>('overview');
  const [products, setProducts] = useState<Product[]>(ALL_PRODUCTS);
  const [enquiries, setEnquiries] = useState<EnquirySubmission[]>([]);
  const [searchProd, setSearchProd] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMinPrice, setEditMinPrice] = useState<number>(0);
  const [editMaxPrice, setEditMaxPrice] = useState<number>(0);
  const [editGsm, setEditGsm] = useState<string>('');

  // Business settings state
  const [settings, setSettings] = useState({
    primaryPhone: COMPANY_INFO.primaryPhone,
    secondaryPhone: COMPANY_INFO.secondaryPhone,
    moq: COMPANY_INFO.moq,
    dispatchPolicy: COMPANY_INFO.dispatchPolicy,
    packagingPolicy: COMPANY_INFO.packagingPolicy,
  });
  const [savedSettingsNotice, setSavedSettingsNotice] = useState(false);

  useEffect(() => {
    // Load enquiries from local storage
    try {
      const storedEnquiries = localStorage.getItem('dsb_enquiries');
      if (storedEnquiries) {
        setEnquiries(JSON.parse(storedEnquiries));
      } else {
        // Sample seed enquiry for demo
        const seed: EnquirySubmission = {
          id: 'DSB-QT-109283',
          date: new Date().toISOString(),
          buyerName: 'Gulshan Hosiery Store',
          businessName: 'Gulshan Enterprises',
          phone: '9812345678',
          city: 'Kanpur, UP',
          items: [
            {
              productId: 'gents-foma-heavy',
              title: 'Gents Foma Heavy Sweatshirt (270 GSM)',
              image: '/products/gents_foma_heavy/page_2_img_1.jpeg',
              gsm: '270 GSM',
              selectedSize: 'XXL',
              price: 180,
              quantity: 120,
            },
            {
              productId: 'bhalu-baby-fleece-suit',
              title: 'Baby Bhalu Suit Small Parcel (420 pcs)',
              image: '/brand/DS_Bajaj_and_Sons_Parcel_Rate_Poster.png',
              gsm: 'Plush Fleece',
              selectedSize: '22, 26, 32',
              price: 78,
              quantity: 420,
            }
          ],
          totalEstimatedValue: 54360,
          status: 'New',
          source: 'WhatsApp Quotation Basket'
        };
        setEnquiries([seed]);
      }

      // Load edited products if any
      const storedProducts = localStorage.getItem('dsb_admin_products');
      if (storedProducts) {
        setProducts(JSON.parse(storedProducts));
      }

      // Load settings if any
      const storedSettings = localStorage.getItem('dsb_admin_settings');
      if (storedSettings) {
        setSettings(JSON.parse(storedSettings));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleStartEdit = (p: Product) => {
    setEditingId(p.id);
    setEditMinPrice(p.min_price);
    setEditMaxPrice(p.max_price);
    setEditGsm(p.gsm);
  };

  const handleSaveProduct = (id: string) => {
    const updated = products.map((p) => {
      if (p.id === id) {
        return {
          ...p,
          min_price: editMinPrice,
          max_price: editMaxPrice,
          gsm: editGsm,
        };
      }
      return p;
    });
    setProducts(updated);
    setEditingId(null);
    localStorage.setItem('dsb_admin_products', JSON.stringify(updated));
  };

  const handleUpdateStatus = (id: string, newStatus: EnquirySubmission['status']) => {
    const updated = enquiries.map((enq) =>
      enq.id === id ? { ...enq, status: newStatus } : enq
    );
    setEnquiries(updated);
    localStorage.setItem('dsb_enquiries', JSON.stringify(updated));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('dsb_admin_settings', JSON.stringify(settings));
    setSavedSettingsNotice(true);
    setTimeout(() => setSavedSettingsNotice(false), 2500);
  };

  const exportEnquiriesCsv = () => {
    if (enquiries.length === 0) {
      alert('No enquiries to export.');
      return;
    }
    const headers = ['Enquiry ID', 'Date', 'Buyer Name', 'Business Name', 'Phone', 'City', 'Estimated Value', 'Status'];
    const rows = enquiries.map((e) => [
      e.id,
      new Date(e.date).toLocaleDateString(),
      `"${e.buyerName}"`,
      `"${e.businessName}"`,
      e.phone,
      `"${e.city}"`,
      e.totalEstimatedValue,
      e.status,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DSB_Enquiries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalQuotationValue = enquiries.reduce((sum, e) => sum + e.totalEstimatedValue, 0);

  return (
    <ErpGate
      pageTitle="Owner Admin Portal"
      pageSubtitle="Company Configuration, Catalog Prices, and Commercial Settings"
      requiredRole="owner"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Top Admin Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded">
              Owner Portal
            </span>
            <span className="text-xs text-slate-400">LineStitch Factory Management System</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Wholesale Administration Console
          </h1>
          <p className="text-xs text-slate-400">
            Real-time catalog pricing control, WhatsApp order tracking, and commercial policies.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold rounded-xl border border-slate-700 transition"
          >
            View Live Showroom
          </Link>
          <button
            onClick={exportEnquiriesCsv}
            className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold rounded-xl text-white transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex border-b border-slate-200 space-x-4 sm:space-x-8 text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'overview'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'products'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Product Catalogue ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('enquiries')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'enquiries'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Enquiries & Quotes ({enquiries.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'settings'
              ? 'border-amber-500 text-slate-900 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Commercial Settings</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Metric Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Products</span>
              <p className="text-3xl font-black text-slate-900 mt-1">{products.length}</p>
              <span className="text-xs text-emerald-600 font-semibold mt-1 block">
                Across Gents, Ladies & Kids
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Incoming Quotations</span>
              <p className="text-3xl font-black text-slate-900 mt-1">{enquiries.length}</p>
              <span className="text-xs text-slate-500 font-semibold mt-1 block">
                Logged from showroom basket
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pipeline Value</span>
              <p className="text-3xl font-black text-emerald-700 mt-1">
                ₹{totalQuotationValue.toLocaleString('en-IN')}
              </p>
              <span className="text-xs text-slate-500 font-semibold mt-1 block">
                Estimated wholesale demand
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Wholesale MOQ</span>
              <p className="text-3xl font-black text-amber-600 mt-1">
                ₹{settings.moq.toLocaleString('en-IN')}
              </p>
              <span className="text-xs text-slate-500 font-semibold mt-1 block">
                Free transport packing applied
              </span>
            </div>
          </div>

          {/* Quick Recent Enquiries Table */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-slate-900 text-lg">
                Recent Quotations & Inquiries
              </h3>
              <button
                onClick={() => setActiveTab('enquiries')}
                className="text-xs font-bold text-amber-600 hover:underline"
              >
                View All Enquiries →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="pb-3">Ref ID</th>
                    <th className="pb-3">Buyer & Firm</th>
                    <th className="pb-3">Mobile</th>
                    <th className="pb-3">City</th>
                    <th className="pb-3">Est. Value</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enquiries.slice(0, 5).map((enq) => (
                    <tr key={enq.id} className="hover:bg-slate-50">
                      <td className="py-3 font-mono font-bold text-slate-900">{enq.id}</td>
                      <td className="py-3">
                        <strong className="text-slate-900 block">{enq.buyerName}</strong>
                        <span className="text-slate-500">{enq.businessName}</span>
                      </td>
                      <td className="py-3 font-bold">{enq.phone}</td>
                      <td className="py-3 text-slate-600">{enq.city}</td>
                      <td className="py-3 font-black text-slate-900">
                        ₹{enq.totalEstimatedValue.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          enq.status === 'New'
                            ? 'bg-amber-100 text-amber-800'
                            : enq.status === 'Contacted'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {enq.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCT MANAGEMENT & PRICE UPDATER */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search products to edit rates..."
                value={searchProd}
                onChange={(e) => setSearchProd(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Click <strong>"Edit Rates"</strong> on any item to update wholesale prices live on the showroom without touching code.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="p-4">Item</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Fabric / GSM</th>
                    <th className="p-4">Sizes</th>
                    <th className="p-4">Wholesale Rate</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products
                    .filter((p) => p.title.toLowerCase().includes(searchProd.toLowerCase()))
                    .map((p) => {
                      const isEditing = editingId === p.id;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="p-4 flex items-center space-x-3">
                            <img
                              src={p.featured_image}
                              alt={p.title}
                              className="w-12 h-14 object-cover rounded-lg bg-slate-100 flex-shrink-0"
                            />
                            <div>
                              <strong className="text-slate-900 block font-bold">{p.title}</strong>
                              <span className="text-[11px] text-slate-500">{p.catalog_source || p.fabric} • Page {p.catalog_page || 1}</span>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className="bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
                              {p.category_slug}
                            </span>
                          </td>

                          <td className="p-4">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editGsm}
                                onChange={(e) => setEditGsm(e.target.value)}
                                className="px-2 py-1 text-xs border rounded w-28 font-bold"
                              />
                            ) : (
                              <span className="font-extrabold text-slate-800">{p.gsm}</span>
                            )}
                          </td>

                          <td className="p-4 text-slate-600">
                            {p.sizes.join(', ')}
                          </td>

                          <td className="p-4">
                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <span className="text-slate-400">₹</span>
                                <input
                                  type="number"
                                  value={editMinPrice}
                                  onChange={(e) => setEditMinPrice(Number(e.target.value))}
                                  className="w-16 px-1.5 py-1 text-xs border rounded font-bold"
                                />
                                <span>-</span>
                                <input
                                  type="number"
                                  value={editMaxPrice}
                                  onChange={(e) => setEditMaxPrice(Number(e.target.value))}
                                  className="w-16 px-1.5 py-1 text-xs border rounded font-bold"
                                />
                              </div>
                            ) : (
                              <span className="font-black text-slate-900 text-sm">
                                ₹{p.min_price}
                                {p.max_price !== p.min_price && ` - ₹${p.max_price}`}
                              </span>
                            )}
                          </td>

                          <td className="p-4 text-right">
                            {isEditing ? (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleSaveProduct(p.id)}
                                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-bold text-xs flex items-center gap-1 hover:bg-emerald-700"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>Save</span>
                                </button>
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="px-2 py-1.5 bg-slate-200 text-slate-700 rounded-lg text-xs"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleStartEdit(p)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 rounded-lg font-bold text-xs flex items-center gap-1 ml-auto"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit Rate</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ENQUIRY & CRM MANAGEMENT */}
      {activeTab === 'enquiries' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-black text-slate-900">
              Buyer Quotations & WhatsApp Inquiries
            </h3>
            <button
              onClick={exportEnquiriesCsv}
              className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="space-y-4">
            {enquiries.map((enq) => (
              <div
                key={enq.id}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap justify-between items-start gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-slate-900 text-sm">
                        {enq.id}
                      </span>
                      <span className="text-xs text-slate-400">• {new Date(enq.date).toLocaleString()}</span>
                    </div>
                    <h4 className="text-lg font-black text-slate-900 mt-1">
                      {enq.buyerName} — <span className="text-slate-600 font-bold">{enq.businessName}</span>
                    </h4>
                    <p className="text-xs text-slate-500">City / State: <strong>{enq.city}</strong></p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={enq.status}
                      onChange={(e) => handleUpdateStatus(enq.id, e.target.value as any)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                    >
                      <option value="New">Status: New</option>
                      <option value="Contacted">Status: Contacted</option>
                      <option value="Quotation Sent">Status: Quotation Sent</option>
                      <option value="Dispatched">Status: Dispatched</option>
                    </select>

                    <a
                      href={`https://wa.me/91${enq.phone}?text=${encodeURIComponent(
                        `Hello ${enq.buyerName}! This is LineStitch Factory Ludhiana regarding your quotation reference ${enq.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`tel:+91${enq.phone}`}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>
                  </div>
                </div>

                {/* Items Selected */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Selected Items ({enq.items?.length || 0}):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {enq.items?.map((it, idx) => (
                      <div key={idx} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex justify-between items-center">
                        <div>
                          <strong className="text-slate-900 block truncate max-w-xs">{it.title}</strong>
                          <span className="text-[11px] text-slate-500">Size: {it.selectedSize} • {it.quantity} pcs @ ₹{it.price}</span>
                        </div>
                        <span className="font-black text-slate-900">
                          ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total */}
                <div className="pt-2 flex justify-between items-center border-t border-slate-100 text-xs font-bold text-slate-600">
                  <span>Source: {enq.source}</span>
                  <span className="text-base font-black text-slate-900">
                    Total: ₹{enq.totalEstimatedValue.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: COMMERCIAL SETTINGS */}
      {activeTab === 'settings' && (
        <div className="max-w-3xl bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-black text-slate-900">Commercial Policies & Contacts</h3>
            <p className="text-xs text-slate-500 mt-1">
              Update wholesale minimum order quantity, phone numbers, and transport delivery terms.
            </p>
          </div>

          {savedSettingsNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Settings updated successfully! Changes are live across the showroom.</span>
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Primary Mobile Number (Calls & WhatsApp)
                </label>
                <input
                  type="text"
                  value={settings.primaryPhone}
                  onChange={(e) => setSettings({ ...settings, primaryPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Secondary Mobile Number (Sales Desk)
                </label>
                <input
                  type="text"
                  value={settings.secondaryPhone}
                  onChange={(e) => setSettings({ ...settings, secondaryPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Minimum Order Quantity (MOQ in Rupees)
              </label>
              <input
                type="number"
                value={settings.moq}
                onChange={(e) => setSettings({ ...settings, moq: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Wholesale Packaging Policy Notice
              </label>
              <input
                type="text"
                value={settings.packagingPolicy}
                onChange={(e) => setSettings({ ...settings, packagingPolicy: e.target.value })}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Transport & Dispatch Policy Notice
              </label>
              <textarea
                rows={2}
                value={settings.dispatchPolicy}
                onChange={(e) => setSettings({ ...settings, dispatchPolicy: e.target.value })}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              ></textarea>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition"
            >
              Save Commercial Settings
            </button>
          </form>
        </div>
      )}
      </div>
    </ErpGate>
  );
}
