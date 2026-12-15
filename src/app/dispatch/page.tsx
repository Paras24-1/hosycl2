'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import ErpGate from '@/components/ErpGate';
import CameraScannerModal from '@/components/CameraScannerModal';
import {
  Package, Truck, FileText, Printer, Plus, Search, CheckCircle2,
  Clock, Building2, ArrowRight, Camera, Upload, CreditCard,
  AlertCircle, ShoppingBag, RefreshCw, Layers, TrendingUp,
  Factory, Gauge, Menu, Store, Bot, Send, IndianRupee,
  Wallet, Sparkles, X, Check, BookOpen, ShieldCheck, Hash
} from 'lucide-react';

interface OrderItem {
  product_name: string;
  ordered_qty: number;
  rate: number;
  amount: number;
}

interface Order {
  id: string;
  date: string;
  party_name: string;
  party_phone: string;
  party_city: string;
  transport_name: string;
  items: OrderItem[];
  total_qty: number;
  total_amount: number;
  status: string;
}

interface ChallanItem {
  product_name: string;
  qty: number;
  rate: number;
  amount: number;
}

interface Challan {
  id: string;
  order_id: string;
  bag_number: number;
  total_bags_for_order: number;
  date: string;
  party_name: string;
  party_city: string;
  factory_name: string;
  transport_name: string;
  items: ChallanItem[];
  bag_pcs: number;
  bag_value: number;
  approx_weight_kg: number;
  status: string;
}

interface Party {
  id: string;
  name: string;
  city: string;
  state: string;
  phone: string;
  transport: string;
  total_ordered: number;
  total_dispatched: number;
  total_received: number;
  balance_due: number;
}

interface LedgerTxn {
  id: string;
  date: string;
  party_name: string;
  type: string;
  description: string;
  ref: string;
  debit: number;
  credit: number;
  payment_mode: string;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'orders', label: 'Wholesale Orders', icon: ShoppingBag },
  { id: 'bagging', label: 'Manual Bagging', icon: Package },
  { id: 'challans', label: 'Printable Challans', icon: FileText },
  { id: 'accounting', label: 'Party Accounts', icon: Wallet },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
];

export default function SalesDispatchAccountingPage() {
  const [activeView, setActiveView] = useState<
    'overview' | 'orders' | 'bagging' | 'challans' | 'accounting' | 'assistant'
  >('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [challans, setChallans] = useState<Challan[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [ledger, setLedger] = useState<LedgerTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Bagging Workflow
  const [selectedOrderForBagging, setSelectedOrderForBagging] = useState<Order | null>(null);
  const [bagNumber, setBagNumber] = useState<number>(1);
  const [totalEstimatedBags, setTotalEstimatedBags] = useState<number>(3);
  const [factoryName, setFactoryName] = useState<string>('LineStitch Factory (Main Unit - Main Unit)');
  const [bagSelections, setBagSelections] = useState<{ [productName: string]: number }>({});
  const [isCreatingChallan, setIsCreatingChallan] = useState(false);

  // Order Scan / Manual Order
  const [isScanningOrder, setIsScanningOrder] = useState(false);
  const [showOrderCamera, setShowOrderCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [newOrderParty, setNewOrderParty] = useState('');
  const [newOrderCity, setNewOrderCity] = useState('');
  const [newOrderPhone, setNewOrderPhone] = useState('');
  const [newOrderTransport, setNewOrderTransport] = useState('');
  const [newOrderProduct, setNewOrderProduct] = useState('HN-36-COAT-ARMG');
  const [newOrderQty, setNewOrderQty] = useState('200');
  const [newOrderRate, setNewOrderRate] = useState('340');

  // Printable Challan Modal
  const [activePrintChallan, setActivePrintChallan] = useState<Challan | null>(null);

  // Accounting Payment Modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPartyForPay, setSelectedPartyForPay] = useState<Party | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<string>('NEFT/UPI');
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // AI Assistant
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: '🙏 Namaste! I am your LineStitch Dispatch, Accounts & Production AI Assistant.\n\nI have live access to all wholesale orders, bag challans, party ledgers, and factory lots.\n\nTry asking:\n• "Gupta Traders balance"\n• "Show pending dispatch orders"\n• "Vardhman Hosiery Store"\n• "How much do I owe Sotam?"',
      time: 'Just now',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/production/sales');
      const json = await res.json();
      if (json.success) {
        const fetchedOrders = json.data.orders || [];
        setOrders(fetchedOrders);
        setChallans(json.data.challans || []);
        setParties(json.data.parties || []);
        setLedger(json.data.accounting_ledger || []);
        if (!selectedOrderForBagging && fetchedOrders.length > 0) {
          const pending = fetchedOrders.find((o: Order) => o.status !== 'Fully Dispatched') || fetchedOrders[0];
          setSelectedOrderForBagging(pending);
        }
      }
    } catch (err) {
      console.error('Failed to fetch sales data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Dispatched pieces per order & item
  const getDispatchedCount = (orderId: string, productName: string) => {
    return challans
      .filter((c) => c.order_id === orderId)
      .reduce((sum, ch) => {
        const item = (ch.items || []).find((i) => i.product_name === productName);
        return sum + (item ? Number(item.qty) : 0);
      }, 0);
  };

  const getOrderDispatchedTotal = (order: Order) => {
    return (order.items || []).reduce(
      (sum, item) => sum + getDispatchedCount(order.id, item.product_name),
      0
    );
  };

  // KPIs
  const totalOrderedValue = useMemo(() => orders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0), [orders]);
  const totalDispatchedValue = useMemo(() => parties.reduce((s, p) => s + (Number(p.total_dispatched) || 0), 0), [parties]);
  const totalCollectedValue = useMemo(() => parties.reduce((s, p) => s + (Number(p.total_received) || 0), 0), [parties]);
  const totalReceivableValue = useMemo(() => parties.reduce((s, p) => s + Math.max(0, Number(p.balance_due) || 0), 0), [parties]);
  const pendingOrdersCount = useMemo(() => orders.filter((o) => o.status !== 'Fully Dispatched').length, [orders]);

  // Select Order for Bagging
  const startBaggingForOrder = (order: Order) => {
    setSelectedOrderForBagging(order);
    const existingBags = challans.filter((c) => c.order_id === order.id).length;
    setBagNumber(existingBags + 1);
    setTotalEstimatedBags(Math.max(existingBags + 2, 3));
    setBagSelections({});
    setActiveView('bagging');
  };

  // Scan Order Form via Gemini Vision
  const processOrderScanImage = async (base64: string) => {
    setIsScanningOrder(true);
    try {
      const scanRes = await fetch('/api/production/orders/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 }),
      });
      const scanJson = await scanRes.json();
      if (scanJson.success && scanJson.order) {
        const o = scanJson.order;
        const items = (o.items || []).map((it: any) => ({
          product_name: it.product_name,
          ordered_qty: Number(it.ordered_qty) || 100,
          rate: Number(it.rate) || 250,
          amount: (Number(it.ordered_qty) || 100) * (Number(it.rate) || 250),
        }));
        const newOrder: Order = {
          id: `ORD-2026-${String(orders.length + 1).padStart(3, '0')}`,
          date: o.date || new Date().toISOString().slice(0, 10),
          party_name: o.party_name || 'Scanned Wholesale Party',
          party_phone: o.party_phone || '',
          party_city: o.party_city || 'Ludhiana',
          transport_name: o.transport_name || 'Standard Transport',
          items,
          total_qty: items.reduce((s: number, i: any) => s + i.ordered_qty, 0),
          total_amount: items.reduce((s: number, i: any) => s + i.amount, 0),
          status: 'Pending Bagging',
        };
        await fetch('/api/production/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create_order', order: newOrder }),
        });
        await fetchData();
        showToast(`AI Scanned Order for ${newOrder.party_name} (${newOrder.total_qty} pcs)!`);
      } else {
        showToast('Could not parse order form. Try a clearer photo.');
      }
    } catch {
      showToast('Failed to scan order.');
    } finally {
      setIsScanningOrder(false);
    }
  };

  const handleOrderScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(ev.target?.result as string);
      reader.readAsDataURL(file);
    });
    await processOrderScanImage(base64);
  };

  // Create Manual Order
  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderParty.trim()) return;
    const qty = Number(newOrderQty) || 100;
    const rate = Number(newOrderRate) || 300;
    const newOrder: Order = {
      id: `ORD-2026-${String(orders.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      party_name: newOrderParty.trim(),
      party_phone: newOrderPhone.trim() || '9800000000',
      party_city: newOrderCity.trim() || 'Ludhiana',
      transport_name: newOrderTransport.trim() || 'Standard Roadways',
      items: [
        {
          product_name: newOrderProduct,
          ordered_qty: qty,
          rate,
          amount: qty * rate,
        },
      ],
      total_qty: qty,
      total_amount: qty * rate,
      status: 'Pending Bagging',
    };
    await fetch('/api/production/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_order', order: newOrder }),
    });
    setShowNewOrderModal(false);
    setNewOrderParty('');
    setNewOrderCity('');
    setNewOrderPhone('');
    setNewOrderTransport('');
    await fetchData();
    showToast(`Order ${newOrder.id} created for ${newOrder.party_name}`);
  };

  // Generate Bag Challan
  const handleCreateChallan = async () => {
    if (!selectedOrderForBagging) return;
    const itemsToPack: ChallanItem[] = selectedOrderForBagging.items
      .map((item) => {
        const qty = Number(bagSelections[item.product_name]) || 0;
        return {
          product_name: item.product_name,
          qty,
          rate: item.rate,
          amount: qty * item.rate,
        };
      })
      .filter((i) => i.qty > 0);

    if (itemsToPack.length === 0) {
      showToast('Select at least 1 piece to pack into this bag.');
      return;
    }

    setIsCreatingChallan(true);
    try {
      const bagPcs = itemsToPack.reduce((s, i) => s + i.qty, 0);
      const bagVal = itemsToPack.reduce((s, i) => s + i.amount, 0);
      const challan: Challan = {
        id: `CH-2026-${String(challans.length + 1).padStart(3, '0')}`,
        order_id: selectedOrderForBagging.id,
        bag_number: bagNumber,
        total_bags_for_order: totalEstimatedBags,
        date: new Date().toISOString().slice(0, 10),
        party_name: selectedOrderForBagging.party_name,
        party_city: selectedOrderForBagging.party_city,
        factory_name: factoryName,
        transport_name: selectedOrderForBagging.transport_name,
        items: itemsToPack,
        bag_pcs: bagPcs,
        bag_value: bagVal,
        approx_weight_kg: Number((bagPcs * 0.16).toFixed(1)),
        status: 'Dispatched',
      };

      const res = await fetch('/api/production/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_challan', challan }),
      });
      const json = await res.json();
      if (json.success) {
        setBagSelections({});
        setBagNumber((n) => n + 1);
        await fetchData();
        setActivePrintChallan(challan);
        showToast(`Challan ${challan.id} generated & ₹${bagVal.toLocaleString('en-IN')} debited!`);
      }
    } finally {
      setIsCreatingChallan(false);
    }
  };

  // Record Credit Payment
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartyForPay || !paymentAmount) return;
    await fetch('/api/production/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_payment',
        payment: {
          party_name: selectedPartyForPay.name,
          amount: Number(paymentAmount),
          payment_mode: paymentMode,
          ref: paymentRef || `${paymentMode}-${Date.now().toString().slice(-4)}`,
          description: paymentNotes || `Payment received from ${selectedPartyForPay.name}`,
          date: new Date().toISOString().slice(0, 10),
        },
      }),
    });
    setShowPaymentModal(false);
    setPaymentAmount('');
    setPaymentRef('');
    setPaymentNotes('');
    await fetchData();
    showToast(`Credited ₹${Number(paymentAmount).toLocaleString('en-IN')} to ${selectedPartyForPay.name}`);
  };

  // AI Assistant Query
  const handleAskAssistant = async (queryText?: string) => {
    const text = queryText || chatInput;
    if (!text.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
    ]);
    if (!queryText) setChatInput('');
    setIsAsking(true);
    try {
      const res = await fetch('/api/production/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: data.response || data.reply || 'Sorry, could not process that request.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Error connecting to AI Assistant.', time: 'Now' },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
    overview: { title: 'Dispatch & Sales Overview', subtitle: 'Wholesale orders, manual bagging, challans & party accounts' },
    orders: { title: 'Wholesale Orders', subtitle: `${orders.length} active orders · ${pendingOrdersCount} awaiting dispatch` },
    bagging: { title: 'Manual Bagging & Packing', subtitle: 'Select items & quantities to pack into transport bags' },
    challans: { title: 'Printable Bag Challans', subtitle: `${challans.length} challans issued` },
    accounting: { title: 'Party Accounts & Ledger', subtitle: `₹${totalReceivableValue.toLocaleString('en-IN')} net receivable` },
    assistant: { title: 'AI Dispatch & Accounts Assistant', subtitle: 'Live queries across orders, party ledgers & factory lots' },
  };
  const currentPage = PAGE_TITLES[activeView] || PAGE_TITLES.overview;

  return (
    <ErpGate
      pageTitle="Sales, Bagging & Dispatch Hub"
      pageSubtitle="Order Scanning, Manual Bagging, Printable Challans & Party Ledgers"
      requiredRole="manager"
    >
      <div className="flex h-screen overflow-hidden" style={{ background: '#F0F2F7', fontFamily: 'Inter, system-ui, sans-serif' }}>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-5 right-5 z-[300] flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════
            LEFT SIDEBAR
        ════════════════════════════════════════════════════════════════════ */}
        <aside
          className="flex flex-col h-full fixed left-0 top-0 z-50 transition-all duration-300"
          style={{
            width: sidebarCollapsed ? 64 : 240,
            background: '#0A0E1A',
            borderRight: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          {/* Logo */}
          <div className="flex items-center px-4 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#f59e0b,#f97316)' }}>
              <Truck className="w-5 h-5 text-slate-950" />
            </div>
            {!sidebarCollapsed && (
              <div className="ml-3 overflow-hidden">
                <div className="text-white font-bold text-sm leading-none">LineStitch</div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: '#fbbf24' }}>Dispatch & Sales</div>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="ml-auto p-1 rounded-lg transition"
              style={{ color: '#4b5563' }}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
            {!sidebarCollapsed && (
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#374151' }}>
                Dispatch & Accounts
              </div>
            )}
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id as any)}
                  className="w-full flex items-center rounded-xl transition-all duration-150"
                  style={{
                    padding: sidebarCollapsed ? '10px 12px' : '9px 12px',
                    background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                    borderLeft: isActive ? '2px solid #6366f1' : '2px solid transparent',
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: isActive ? '#a5b4fc' : '#6b7280' }} />
                  {!sidebarCollapsed && (
                    <span className="ml-3 text-sm font-medium" style={{ color: isActive ? '#c7d2fe' : '#9ca3af' }}>
                      {item.label}
                    </span>
                  )}
                  {isActive && !sidebarCollapsed && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: '#6366f1' }} />
                  )}
                </button>
              );
            })}

            <div className="pt-4 pb-2">
              <div className="border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }} />
            </div>

            {!sidebarCollapsed && (
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#374151' }}>
                Other Modules
              </div>
            )}

            {[
              { href: '/production', label: 'Job-Work ERP', icon: Factory },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="w-full flex items-center rounded-xl transition-all duration-150"
                style={{ padding: sidebarCollapsed ? '10px 12px' : '9px 12px' }}
              >
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: '#6b7280' }} />
                {!sidebarCollapsed && (
                  <span className="ml-3 text-sm font-medium" style={{ color: '#9ca3af' }}>{label}</span>
                )}
              </Link>
            ))}
          </nav>

          {/* Footer */}
          <div className="px-3 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            {!sidebarCollapsed ? (
              <div className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'rgba(99,102,241,0.08)' }}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#6366f1' }}>
                  D
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs font-semibold text-white/80 leading-none">Dispatch Desk</div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#a5b4fc' }}>Factory Unit</div>
                </div>
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: '#6366f1' }} />
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#6366f1' }}>D</div>
              </div>
            )}
          </div>
        </aside>

        {/* ════════════════════════════════════════════════════════════════════
            MAIN CONTENT
        ════════════════════════════════════════════════════════════════════ */}
        <main
          className="flex-1 flex flex-col h-full overflow-y-auto"
          style={{ marginLeft: sidebarCollapsed ? 64 : 240, transition: 'margin 0.3s' }}
        >
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3.5 border-b" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
            <div>
              <h1 className="text-base font-bold text-slate-900">{currentPage.title}</h1>
              <p className="text-xs text-slate-500 mt-0.5">{currentPage.subtitle}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <input type="file" ref={fileInputRef} onChange={handleOrderScan} accept="image/*" className="hidden" />
              <button
                onClick={() => setShowOrderCamera(true)}
                disabled={isScanningOrder}
                className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl text-white transition disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
              >
                <Camera className="w-3.5 h-3.5" />
                {isScanningOrder ? 'Scanning Order…' : 'Scan Order (Camera)'}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanningOrder}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border transition hover:bg-slate-50 disabled:opacity-50"
                style={{ borderColor: '#e5e7eb', color: '#374151' }}
                title="Upload order photo"
              >
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowNewOrderModal(true)}
                className="flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border transition hover:bg-slate-50"
                style={{ borderColor: '#e5e7eb', color: '#374151' }}
              >
                <Plus className="w-3.5 h-3.5" />
                New Order
              </button>
              <button
                onClick={fetchData}
                className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl border transition hover:bg-slate-50"
                style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* KPI Row */}
          {!loading && (
            <div className="px-6 pt-5 pb-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Active Orders', value: orders.length, icon: ShoppingBag, color: '#6366f1', bg: '#eef2ff', badge: `${pendingOrdersCount} pending` },
                { label: 'Order Value', value: `₹${(totalOrderedValue / 100000).toFixed(2)}L`, icon: TrendingUp, color: '#8b5cf6', bg: '#f5f3ff', badge: 'Booked' },
                { label: 'Dispatched', value: `₹${(totalDispatchedValue / 100000).toFixed(2)}L`, icon: Truck, color: '#06b6d4', bg: '#ecfeff', badge: `${challans.length} bags` },
                { label: 'Collected', value: `₹${(totalCollectedValue / 100000).toFixed(2)}L`, icon: CheckCircle2, color: '#10b981', bg: '#f0fdf4', badge: 'Payments' },
                { label: 'Receivable', value: `₹${(totalReceivableValue / 1000).toFixed(1)}k`, icon: IndianRupee, color: '#f59e0b', bg: '#fffbeb', badge: 'Balance Due' },
                { label: 'Parties', value: parties.length, icon: Building2, color: '#ec4899', bg: '#fdf2f8', badge: 'Wholesale' },
              ].map((kpi, i) => {
                const Icon = kpi.icon;
                return (
                  <div key={i} className="rounded-2xl p-4 border" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: kpi.bg }}>
                        <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                      </div>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: kpi.bg, color: kpi.color }}>
                        {kpi.badge}
                      </span>
                    </div>
                    <div className="text-xl font-black text-slate-900">{kpi.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5 font-medium">{kpi.label}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center animate-pulse" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                  <Truck className="w-6 h-6 text-white" />
                </div>
                <div className="text-sm font-semibold text-slate-700">Loading Dispatch & Accounts…</div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: OVERVIEW
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'overview' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              {/* Quick Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    title: 'Wholesale Orders',
                    desc: `${orders.length} active orders · ${pendingOrdersCount} awaiting bagging`,
                    icon: ShoppingBag, color: '#6366f1', bg: '#eef2ff',
                    action: 'Manage Orders', view: 'orders' as const, badge: 'Orders',
                  },
                  {
                    title: 'Manual Bagging',
                    desc: 'Select items & quantities per bag to generate GST/factory challans',
                    icon: Package, color: '#f59e0b', bg: '#fffbeb',
                    action: 'Pack Bag', view: 'bagging' as const, badge: 'Packing',
                  },
                  {
                    title: 'Printable Challans',
                    desc: `${challans.length} challans with party, factory & transport details`,
                    icon: FileText, color: '#10b981', bg: '#f0fdf4',
                    action: 'View Challans', view: 'challans' as const, badge: `${challans.length} issued`,
                  },
                  {
                    title: 'Party Accounts',
                    desc: `₹${totalReceivableValue.toLocaleString('en-IN')} due · Record Cash/UPI/NEFT credits`,
                    icon: Wallet, color: '#8b5cf6', bg: '#f5f3ff',
                    action: 'Open Ledger', view: 'accounting' as const, badge: 'Accounting',
                  },
                ].map((c, i) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => setActiveView(c.view)}
                      className="text-left p-5 rounded-2xl border transition hover:shadow-lg group"
                      style={{ background: '#fff', borderColor: '#e5e7eb' }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: c.bg }}>
                          <Icon className="w-5 h-5" style={{ color: c.color }} />
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: c.bg, color: c.color }}>
                          {c.badge}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mb-1">{c.title}</div>
                      <div className="text-xs text-slate-500 mb-3 leading-relaxed">{c.desc}</div>
                      <div className="flex items-center gap-1 text-xs font-semibold group-hover:gap-2 transition-all" style={{ color: c.color }}>
                        {c.action} <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Two-column summary: Pending Orders + Party Balances */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                    <span className="text-sm font-bold text-slate-900">Order Dispatch Progress</span>
                    <button onClick={() => setActiveView('orders')} className="text-xs font-semibold text-indigo-600">View All →</button>
                  </div>
                  <div className="p-4 space-y-3">
                    {orders.slice(0, 5).map((order) => {
                      const dispatchedPcs = getOrderDispatchedTotal(order);
                      const pct = order.total_qty > 0 ? Math.min(100, Math.round((dispatchedPcs / order.total_qty) * 100)) : 0;
                      return (
                        <div key={order.id} className="p-3 rounded-xl border hover:bg-slate-50 transition" style={{ borderColor: '#f3f4f6' }}>
                          <div className="flex items-center justify-between mb-1.5">
                            <div>
                              <span className="font-bold text-xs text-slate-900">{order.party_name}</span>
                              <span className="text-[10px] text-slate-400 ml-2">{order.party_city}</span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                              style={{
                                background: pct === 100 ? '#f0fdf4' : pct > 0 ? '#eef2ff' : '#fffbeb',
                                color: pct === 100 ? '#16a34a' : pct > 0 ? '#4f46e5' : '#d97706',
                              }}>
                              {order.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                            <span>{dispatchedPcs} / {order.total_qty} pcs packed</span>
                            <span className="font-bold text-slate-700">₹{order.total_amount.toLocaleString('en-IN')}</span>
                          </div>
                          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#f1f5f9' }}>
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? '#10b981' : '#6366f1' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                    <span className="text-sm font-bold text-slate-900">Party Account Balances</span>
                    <button onClick={() => setActiveView('accounting')} className="text-xs font-semibold text-indigo-600">Open Ledger →</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Party', 'Dispatched', 'Paid', 'Balance Due'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parties.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="text-[10px] text-slate-400">{p.city}</div>
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-700">₹{p.total_dispatched.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 font-semibold text-emerald-600">₹{p.total_received.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3 font-black" style={{ color: p.balance_due > 0 ? '#f59e0b' : '#10b981' }}>
                              ₹{p.balance_due.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: WHOLESALE ORDERS
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'orders' && (
            <div className="px-6 pb-8 pt-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search party name, city, order ID…"
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb', background: '#fff' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {orders
                  .filter(
                    (o) =>
                      !searchQuery ||
                      o.party_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      o.party_city.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((order) => {
                    const dispatchedTotal = getOrderDispatchedTotal(order);
                    const pct = order.total_qty > 0 ? Math.min(100, Math.round((dispatchedTotal / order.total_qty) * 100)) : 0;
                    return (
                      <div key={order.id} className="rounded-2xl border p-5 space-y-4" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 text-white">{order.id}</span>
                              <span className="text-xs text-slate-400">{order.date}</span>
                            </div>
                            <h3 className="text-base font-black text-slate-900 mt-1.5">{order.party_name}</h3>
                            <p className="text-xs text-slate-500">{order.party_city} · 🚚 {order.transport_name}</p>
                          </div>
                          <div className="text-right">
                            <span
                              className="text-[10px] font-bold px-2.5 py-1 rounded-full"
                              style={{
                                background: pct === 100 ? '#f0fdf4' : pct > 0 ? '#eef2ff' : '#fffbeb',
                                color: pct === 100 ? '#16a34a' : pct > 0 ? '#4f46e5' : '#d97706',
                              }}
                            >
                              {order.status}
                            </span>
                            <div className="text-lg font-black text-slate-900 mt-1.5">₹{order.total_amount.toLocaleString('en-IN')}</div>
                            <div className="text-[10px] text-slate-400">{dispatchedTotal}/{order.total_qty} pcs dispatched</div>
                          </div>
                        </div>

                        {/* Item Breakdown */}
                        <div className="rounded-xl border overflow-hidden" style={{ borderColor: '#f3f4f6' }}>
                          <table className="w-full text-xs">
                            <thead>
                              <tr style={{ background: '#f9fafb' }}>
                                <th className="px-3 py-2 text-left text-[10px] font-semibold text-slate-500 uppercase">Product</th>
                                <th className="px-3 py-2 text-right text-[10px] font-semibold text-slate-500 uppercase">Ordered</th>
                                <th className="px-3 py-2 text-right text-[10px] font-semibold text-slate-500 uppercase">Packed</th>
                                <th className="px-3 py-2 text-right text-[10px] font-semibold text-slate-500 uppercase">Pending</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {order.items.map((item, idx) => {
                                const packed = getDispatchedCount(order.id, item.product_name);
                                const pending = Math.max(0, item.ordered_qty - packed);
                                return (
                                  <tr key={idx}>
                                    <td className="px-3 py-2 font-mono font-semibold text-slate-800">{item.product_name}</td>
                                    <td className="px-3 py-2 text-right text-slate-600">{item.ordered_qty}</td>
                                    <td className="px-3 py-2 text-right font-bold text-emerald-600">{packed}</td>
                                    <td className="px-3 py-2 text-right font-bold" style={{ color: pending > 0 ? '#f59e0b' : '#10b981' }}>{pending}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex-1 mr-4">
                            <div className="h-2 rounded-full overflow-hidden" style={{ background: '#f1f5f9' }}>
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? '#10b981' : '#6366f1' }} />
                            </div>
                          </div>
                          {pct < 100 && (
                            <button
                              onClick={() => startBaggingForOrder(order)}
                              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition"
                              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                            >
                              <Package className="w-3.5 h-3.5" />
                              Pack Next Bag
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: MANUAL BAGGING
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'bagging' && (
            <div className="px-6 pb-8 pt-4 grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Left: Order Selector & Bag Meta */}
              <div className="rounded-2xl border p-5 space-y-4 h-fit" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="text-sm font-bold text-slate-900">1. Select Order & Bag Details</div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">Wholesale Order</label>
                  <select
                    value={selectedOrderForBagging?.id || ''}
                    onChange={(e) => {
                      const found = orders.find((o) => o.id === e.target.value);
                      if (found) startBaggingForOrder(found);
                    }}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.id} — {o.party_name} ({o.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Bag #</label>
                    <input
                      type="number"
                      min={1}
                      value={bagNumber}
                      onChange={(e) => setBagNumber(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 text-xs rounded-xl border outline-none"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Total Est. Bags</label>
                    <input
                      type="number"
                      min={1}
                      value={totalEstimatedBags}
                      onChange={(e) => setTotalEstimatedBags(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 text-xs rounded-xl border outline-none"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">Dispatching Factory Unit</label>
                  <select
                    value={factoryName}
                    onChange={(e) => setFactoryName(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <option>LineStitch Factory (Main Unit - Main Unit)</option>
                    <option>LineStitch Factory (Unit HN - Main Unit)</option>
                    <option>LineStitch Factory (Unit CH-2 - Main Industrial Area)</option>
                    <option>LineStitch Factory (Unit NF - Ludhiana)</option>
                  </select>
                </div>

                {selectedOrderForBagging && (
                  <div className="p-3.5 rounded-xl space-y-1 text-xs" style={{ background: '#eef2ff' }}>
                    <div className="font-bold text-indigo-900">{selectedOrderForBagging.party_name}</div>
                    <div className="text-indigo-700">{selectedOrderForBagging.party_city}</div>
                    <div className="text-indigo-600">🚚 {selectedOrderForBagging.transport_name}</div>
                  </div>
                )}
              </div>

              {/* Right: Manual Item Quantity Picker */}
              <div className="lg:col-span-2 rounded-2xl border overflow-hidden flex flex-col" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                  <div>
                    <div className="text-sm font-bold text-slate-900">2. Arrange Products into Bag #{bagNumber}</div>
                    <div className="text-xs text-slate-500">Enter exact pieces being packed into this physical parcel</div>
                  </div>
                  {selectedOrderForBagging && (
                    <button
                      onClick={() => {
                        const filled: { [k: string]: number } = {};
                        selectedOrderForBagging.items.forEach((it) => {
                          const rem = Math.max(0, it.ordered_qty - getDispatchedCount(selectedOrderForBagging.id, it.product_name));
                          if (rem > 0) filled[it.product_name] = rem;
                        });
                        setBagSelections(filled);
                      }}
                      className="text-xs font-semibold px-3 py-1.5 rounded-xl border hover:bg-indigo-50 text-indigo-600"
                      style={{ borderColor: '#c7d2fe' }}
                    >
                      Fill All Pending
                    </button>
                  )}
                </div>

                {selectedOrderForBagging && (
                  <div className="p-5 space-y-3 flex-1">
                    {selectedOrderForBagging.items.map((item, idx) => {
                      const packed = getDispatchedCount(selectedOrderForBagging.id, item.product_name);
                      const pending = Math.max(0, item.ordered_qty - packed);
                      const currentQty = bagSelections[item.product_name] || 0;
                      return (
                        <div key={idx} className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4" style={{ borderColor: '#e5e7eb' }}>
                          <div>
                            <div className="font-mono font-bold text-sm text-slate-900">{item.product_name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Ordered: {item.ordered_qty} · Packed: <span className="text-emerald-600 font-semibold">{packed}</span> ·{' '}
                              Pending: <span className="text-amber-600 font-bold">{pending}</span> · Rate: ₹{item.rate}/pc
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="number"
                              min={0}
                              max={pending}
                              value={currentQty}
                              onChange={(e) =>
                                setBagSelections((prev) => ({
                                  ...prev,
                                  [item.product_name]: Math.min(pending, Math.max(0, Number(e.target.value) || 0)),
                                }))
                              }
                              className="w-24 px-3 py-2 text-sm font-bold text-center rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                              style={{ borderColor: '#e5e7eb' }}
                            />
                            <div className="w-24 text-right text-xs font-bold text-emerald-600">
                              ₹{(currentQty * item.rate).toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Bag Summary Footer */}
                {selectedOrderForBagging && (
                  <div className="px-5 py-4 border-t flex flex-wrap items-center justify-between gap-4" style={{ background: '#f8fafc', borderColor: '#e5e7eb' }}>
                    {(() => {
                      const totalPcs = Object.values(bagSelections).reduce((a, b) => a + (Number(b) || 0), 0);
                      const totalVal = selectedOrderForBagging.items.reduce(
                        (s, it) => s + (Number(bagSelections[it.product_name]) || 0) * it.rate,
                        0
                      );
                      return (
                        <>
                          <div className="flex items-center gap-6 text-xs">
                            <div>
                              <span className="text-slate-500">Bag Pieces:</span>{' '}
                              <span className="font-black text-slate-900 text-sm">{totalPcs} pcs</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Est. Weight:</span>{' '}
                              <span className="font-bold text-slate-700">{(totalPcs * 0.16).toFixed(1)} kg</span>
                            </div>
                            <div>
                              <span className="text-slate-500">Challan Value:</span>{' '}
                              <span className="font-black text-emerald-600 text-sm">₹{totalVal.toLocaleString('en-IN')}</span>
                            </div>
                          </div>
                          <button
                            onClick={handleCreateChallan}
                            disabled={isCreatingChallan || totalPcs === 0}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white transition disabled:opacity-50"
                            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                          >
                            <Printer className="w-4 h-4" />
                            {isCreatingChallan ? 'Creating…' : 'Generate Printable Challan'}
                          </button>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: PRINTABLE CHALLANS
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'challans' && (
            <div className="px-6 pb-8 pt-4">
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Challan #', 'Date', 'Party', 'Bag', 'Factory Unit', 'Transport', 'Pcs', 'Weight', 'Value', 'Action'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {challans.map((ch) => (
                        <tr key={ch.id} className="hover:bg-indigo-50/30 transition">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 text-white">{ch.id}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{ch.date}</td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{ch.party_name}</div>
                            <div className="text-[10px] text-slate-400">{ch.party_city}</div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-indigo-600">
                            Bag {ch.bag_number} of {ch.total_bags_for_order}
                          </td>
                          <td className="px-4 py-3 text-slate-600 max-w-[180px] truncate">{ch.factory_name}</td>
                          <td className="px-4 py-3 text-slate-600">{ch.transport_name}</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{ch.bag_pcs}</td>
                          <td className="px-4 py-3 text-slate-600">{ch.approx_weight_kg} kg</td>
                          <td className="px-4 py-3 font-bold text-emerald-600">₹{ch.bag_value.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => setActivePrintChallan(ch)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: PARTY ACCOUNTS & LEDGER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'accounting' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              {/* Party Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {parties.map((p) => {
                  const hasDue = p.balance_due > 0;
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border p-5 flex flex-col gap-3"
                      style={{
                        background: '#fff',
                        borderColor: '#e5e7eb',
                        borderLeft: `4px solid ${hasDue ? '#f59e0b' : '#10b981'}`,
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-bold text-sm text-slate-900">{p.name}</h3>
                          <p className="text-xs text-slate-400">{p.city} · 🚚 {p.transport}</p>
                        </div>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: hasDue ? '#fffbeb' : '#f0fdf4',
                            color: hasDue ? '#d97706' : '#16a34a',
                          }}
                        >
                          {hasDue ? 'Due' : 'Settled'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl py-2" style={{ background: '#f8fafc' }}>
                          <div className="text-xs font-black text-indigo-600">₹{(p.total_dispatched / 1000).toFixed(1)}k</div>
                          <div className="text-[10px] text-slate-400">Dispatched</div>
                        </div>
                        <div className="rounded-xl py-2" style={{ background: '#f8fafc' }}>
                          <div className="text-xs font-black text-emerald-600">₹{(p.total_received / 1000).toFixed(1)}k</div>
                          <div className="text-[10px] text-slate-400">Received</div>
                        </div>
                        <div className="rounded-xl py-2" style={{ background: '#f8fafc' }}>
                          <div className="text-xs font-black" style={{ color: hasDue ? '#f59e0b' : '#10b981' }}>
                            ₹{p.balance_due.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-400">Balance Due</div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedPartyForPay(p);
                          setPaymentAmount(p.balance_due > 0 ? String(p.balance_due) : '');
                          setShowPaymentModal(true);
                        }}
                        className="w-full py-2 rounded-xl text-xs font-bold text-white transition flex items-center justify-center gap-1.5"
                        style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Enter Credit Payment
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Full Ledger Table */}
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                  <span className="text-sm font-bold text-slate-900">Accounting Ledger ({ledger.length} entries)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Date', 'Party', 'Type', 'Description', 'Ref / Mode', 'Debit (Dispatch)', 'Credit (Received)'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ledger.map((txn) => (
                        <tr key={txn.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{txn.date}</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{txn.party_name}</td>
                          <td className="px-4 py-3">
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                              style={{
                                background: txn.debit > 0 ? '#eef2ff' : '#f0fdf4',
                                color: txn.debit > 0 ? '#4f46e5' : '#16a34a',
                              }}
                            >
                              {txn.debit > 0 ? 'DISPATCH DEBIT' : 'PAYMENT CREDIT'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{txn.description}</td>
                          <td className="px-4 py-3 font-mono text-slate-500">{txn.ref} {txn.payment_mode !== '-' ? `(${txn.payment_mode})` : ''}</td>
                          <td className="px-4 py-3 font-bold text-indigo-600">{txn.debit > 0 ? `₹${txn.debit.toLocaleString('en-IN')}` : '-'}</td>
                          <td className="px-4 py-3 font-bold text-emerald-600">{txn.credit > 0 ? `₹${txn.credit.toLocaleString('en-IN')}` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: AI ASSISTANT
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'assistant' && (
            <div className="px-6 pb-6 pt-4 flex gap-5 h-[calc(100vh-200px)]">
              <div className="flex-1 flex flex-col rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-3.5 border-b flex items-center gap-3" style={{ borderColor: '#f3f4f6', background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Dispatch & Accounts AI</div>
                    <div className="flex items-center gap-1.5 text-[10px]" style={{ color: '#a5b4fc' }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Online · Live orders, ledgers & production
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: '#f8fafc' }}>
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {msg.sender === 'bot' && (
                        <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-1 flex-shrink-0" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                          <Bot className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}
                      <div
                        className="max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap"
                        style={
                          msg.sender === 'user'
                            ? { background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', borderRadius: '18px 18px 4px 18px' }
                            : { background: '#fff', color: '#374151', border: '1px solid #e5e7eb', borderRadius: '18px 18px 18px 4px' }
                        }
                      >
                        {msg.text}
                        <div className="text-[10px] mt-1 opacity-60">{msg.time}</div>
                      </div>
                    </div>
                  ))}
                  {isAsking && (
                    <div className="flex justify-start">
                      <div className="px-4 py-2.5 rounded-2xl text-xs text-slate-500" style={{ background: '#fff', border: '1px solid #e5e7eb' }}>
                        Thinking…
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-4 py-3.5 border-t" style={{ borderColor: '#f3f4f6' }}>
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAskAssistant()}
                      placeholder="Ask: Gupta Traders balance or Show pending dispatch orders"
                      className="flex-1 px-4 py-2.5 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                    <button
                      onClick={() => handleAskAssistant()}
                      disabled={isAsking}
                      className="px-4 py-2.5 rounded-xl text-white font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="w-64 hidden md:flex flex-col gap-4">
                <div className="rounded-2xl border p-4" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold text-slate-900 mb-3">Quick Queries</div>
                  <div className="space-y-2">
                    {[
                      'Gupta Traders balance',
                      'Show pending dispatch orders',
                      'Vardhman Hosiery Store',
                      'Aggarwal Garments balance',
                      'Total receivables summary',
                      'How much do I owe Sotam?',
                      'Who stitched Lot 3258?',
                    ].map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleAskAssistant(q)}
                        className="w-full text-left text-xs px-3 py-2 rounded-xl border transition hover:border-indigo-300 hover:bg-indigo-50 text-slate-600"
                        style={{ borderColor: '#e5e7eb' }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ════════════════════════════════════════════════════════════════════
            MODALS
        ════════════════════════════════════════════════════════════════════ */}

        {/* Printable Challan Modal */}
        {activePrintChallan && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-2xl rounded-2xl bg-white border overflow-hidden shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-6 py-4 border-b flex items-center justify-between print:hidden" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Delivery Challan Preview — {activePrintChallan.id}</div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white"
                    style={{ background: '#10b981' }}
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Challan
                  </button>
                  <button onClick={() => setActivePrintChallan(null)} className="p-1 text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-6 text-slate-900">
                <div className="flex justify-between items-start border-b pb-4" style={{ borderColor: '#e5e7eb' }}>
                  <div>
                    <h2 className="text-xl font-black tracking-tight">{activePrintChallan.factory_name}</h2>
                    <p className="text-xs text-slate-500">Garment Manufacturing Unit</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold uppercase text-indigo-600">Packing / Delivery Challan</div>
                    <div className="text-lg font-black font-mono">{activePrintChallan.id}</div>
                    <div className="text-xs text-slate-500">Date: {activePrintChallan.date}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                  <div>
                    <div className="text-slate-400 uppercase font-semibold text-[10px]">Party Name</div>
                    <div className="font-bold text-sm text-slate-900">{activePrintChallan.party_name}</div>
                    <div className="text-slate-600">{activePrintChallan.party_city}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-slate-400 uppercase font-semibold text-[10px]">Transport & Bag</div>
                    <div className="font-bold text-slate-900">{activePrintChallan.transport_name}</div>
                    <div className="text-indigo-600 font-bold">
                      Bag {activePrintChallan.bag_number} of {activePrintChallan.total_bags_for_order} · {activePrintChallan.approx_weight_kg} kg
                    </div>
                  </div>
                </div>

                <table className="w-full text-xs border" style={{ borderColor: '#e5e7eb' }}>
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="px-3 py-2 text-left font-bold">Item / Design</th>
                      <th className="px-3 py-2 text-right font-bold">Qty (Pcs)</th>
                      <th className="px-3 py-2 text-right font-bold">Rate (₹)</th>
                      <th className="px-3 py-2 text-right font-bold">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activePrintChallan.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-mono font-semibold">{it.product_name}</td>
                        <td className="px-3 py-2 text-right font-bold">{it.qty}</td>
                        <td className="px-3 py-2 text-right">₹{it.rate}</td>
                        <td className="px-3 py-2 text-right font-bold">₹{it.amount.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-black border-t-2 border-slate-300">
                      <td className="px-3 py-2.5">TOTAL</td>
                      <td className="px-3 py-2.5 text-right">{activePrintChallan.bag_pcs} pcs</td>
                      <td className="px-3 py-2.5" />
                      <td className="px-3 py-2.5 text-right text-emerald-700">₹{activePrintChallan.bag_value.toLocaleString('en-IN')}</td>
                    </tr>
                  </tfoot>
                </table>

                <div className="flex justify-between pt-8 text-xs text-slate-500">
                  <div>Receiver&apos;s Signature</div>
                  <div>For LineStitch Factory (Authorized Signatory)</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Record Payment Modal */}
        {showPaymentModal && selectedPartyForPay && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Enter Credit Entry</div>
                <button onClick={() => setShowPaymentModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form onSubmit={handleRecordPayment} className="p-5 space-y-4">
                <div className="p-3 rounded-xl" style={{ background: '#eef2ff' }}>
                  <div className="text-sm font-bold text-slate-900">{selectedPartyForPay.name}</div>
                  <div className="text-xs text-indigo-600 font-semibold">
                    Balance Due: ₹{selectedPartyForPay.balance_due.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Amount Received (₹)</label>
                  <input
                    type="number"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <option>NEFT/UPI</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                    <option>RTGS</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Reference / UTR #</label>
                  <input
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. UTR-982341"
                    className="w-full px-3 py-2 text-sm rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes</label>
                  <input
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="Optional notes…"
                    className="w-full px-3 py-2 text-sm rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowPaymentModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    Save Credit Entry
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* New Manual Order Modal */}
        {showNewOrderModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Create Wholesale Order</div>
                <button onClick={() => setShowNewOrderModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form onSubmit={handleCreateManualOrder} className="p-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Party Name</label>
                  <input required value={newOrderParty} onChange={(e) => setNewOrderParty(e.target.value)} placeholder="e.g. Gupta Traders" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">City</label>
                    <input value={newOrderCity} onChange={(e) => setNewOrderCity(e.target.value)} placeholder="Kanpur, UP" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Transport</label>
                    <input value={newOrderTransport} onChange={(e) => setNewOrderTransport(e.target.value)} placeholder="Golden Transport" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Design / Product</label>
                  <input required value={newOrderProduct} onChange={(e) => setNewOrderProduct(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Ordered Qty (Pcs)</label>
                    <input type="number" required value={newOrderQty} onChange={(e) => setNewOrderQty(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Rate (₹/pc)</label>
                    <input type="number" required value={newOrderRate} onChange={(e) => setNewOrderRate(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowNewOrderModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>Create Order</button>
                </div>
              </form>
            </div>
          </div>
        )}
        <CameraScannerModal
          isOpen={showOrderCamera}
          title="Scan Order Form"
          subtitle="Point your tablet camera at the order slip and tap Capture & Scan"
          onClose={() => setShowOrderCamera(false)}
          onCapture={processOrderScanImage}
        />
      </div>
    </ErpGate>
  );
}
