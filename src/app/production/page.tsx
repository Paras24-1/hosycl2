'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import ErpGate from '@/components/ErpGate';
import {
  Factory, Camera, Upload, CheckCircle2, AlertCircle, Search, Filter,
  UserCheck, CreditCard, MessageSquare, Send, RotateCw, ZoomIn, ZoomOut,
  Plus, Trash2, FileSpreadsheet, Printer, RefreshCw, TrendingUp, Scale,
  Shirt, DollarSign, Bot, ExternalLink, ShieldCheck, ArrowRight, Scissors,
  Layers, LayoutGrid, List, BarChart3, ChevronRight, Sparkles, Download,
  Calendar, Eye, Check, X, Clock, Award, Video, Home, Package, Store,
  LogOut, Settings, ChevronDown, Activity, Zap, Users, TrendingDown,
  IndianRupee, Hash, Gauge, Bell, Moon, Sun, Menu, ArrowUpRight,
  Box, Truck, BookOpen, PieChart, Wallet, FileText, MapPin, Navigation, AlertTriangle
} from 'lucide-react';

interface LotRow {
  temp_id?: string;
  lot_no: number;
  date: string;
  detected_code?: string;
  code: string;
  master: string;
  factory: string;
  size: string;
  weight: number;
  pieces: number;
  colour: string;
  worker_id?: string;
  worker_name: string;
  worker_hindi?: string;
  challan_no: number;
  stitching_rate: number;
  wage_earned: number;
  status?: 'cutting' | 'stitching' | 'verified' | 'bagged';
  split_part?: string | null;
  is_split?: boolean;
}

interface WorkerStat {
  id: string;
  name: string;
  hindi_name: string;
  role: string;
  total_pieces: number;
  gross_earned: number;
  total_paid: number;
  pending_balance: number;
  lots_count: number;
}

interface RateItem {
  code: string;
  description: string;
  stitching_rate: number;
  cutting_rate: number;
}

// ─── Sidebar Nav Items ───────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: Gauge, section: 'main' },
  { id: 'list', label: 'Production Lots', icon: List, section: 'main' },
  { id: 'kanban', label: 'Kanban Board', icon: LayoutGrid, section: 'main' },
  { id: 'scanner', label: 'AI Scanner', icon: Sparkles, section: 'main' },
  { id: 'wages', label: 'Tailor Wages', icon: Wallet, section: 'main' },
  { id: 'attendance', label: 'Attendance (GPS)', icon: MapPin, section: 'main' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, section: 'main' },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, section: 'main' },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  cutting: { label: 'Cutting', color: 'text-amber-600', bg: 'bg-amber-50 border border-amber-200', dot: 'bg-amber-400' },
  stitching: { label: 'Stitching', color: 'text-violet-600', bg: 'bg-violet-50 border border-violet-200', dot: 'bg-violet-400' },
  verified: { label: 'Verified', color: 'text-indigo-600', bg: 'bg-indigo-50 border border-indigo-200', dot: 'bg-indigo-400' },
  bagged: { label: 'Bagged', color: 'text-emerald-600', bg: 'bg-emerald-50 border border-emerald-200', dot: 'bg-emerald-400' },
};

export default function ProductionPage() {
  const [activeView, setActiveView] = useState<
    'overview' | 'list' | 'kanban' | 'scanner' | 'wages' | 'attendance' | 'analytics' | 'assistant'
  >('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Geofenced Attendance States
  const [attendanceRecords, setAttendanceRecords] = useState<Array<{
    id: string;
    date: string;
    employee_name: string;
    punch_in: string;
    punch_out?: string;
    hours?: string;
    distance_m: number;
    status: 'Present' | 'Late';
  }>>([]);
  const [geofence, setGeofence] = useState({
    factory_name: 'DS Bajaj Factory Unit',
    lat: 30.901,
    lng: 75.8573,
    radius_m: 150,
    shift_start: '09:30',
  });
  const [attEmployees, setAttEmployees] = useState<Array<{ id: string; name: string; pin: string }>>([
    { id: 'emp-1', name: 'Harinath', pin: '1111' },
    { id: 'emp-2', name: 'Sotam', pin: '2222' },
    { id: 'emp-3', name: 'Darshan', pin: '3333' },
    { id: 'emp-4', name: 'Mukesh', pin: '4444' },
    { id: 'emp-5', name: 'Satpal', pin: '5555' },
  ]);
  const [attPinInput, setAttPinInput] = useState('');
  const [newAttEmpName, setNewAttEmpName] = useState('');
  const [newAttEmpPin, setNewAttEmpPin] = useState('');
  const [attDateFilter, setAttDateFilter] = useState('');
  const [isPunching, setIsPunching] = useState(false);
  const [attError, setAttError] = useState('');
  const [attStatusMsg, setAttStatusMsg] = useState('');

  const matchedAttEmployee = useMemo(
    () => attEmployees.find((e) => e.pin === attPinInput.trim()) || null,
    [attEmployees, attPinInput]
  );

  useEffect(() => {
    try {
      const savedAtt = localStorage.getItem('dsb_attendance_v1');
      if (savedAtt) {
        const parsed = JSON.parse(savedAtt);
        if (Array.isArray(parsed.attendanceRecords)) setAttendanceRecords(parsed.attendanceRecords);
        if (Array.isArray(parsed.attEmployees)) setAttEmployees(parsed.attEmployees);
        if (parsed.geofence) setGeofence(parsed.geofence);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('dsb_attendance_v1', JSON.stringify({ attendanceRecords, attEmployees, geofence }));
    } catch {}
  }, [attendanceRecords, attEmployees, geofence]);

  const handleSetFactoryLocation = () => {
    if (!navigator.geolocation) {
      setAttError('GPS is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeofence((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        setAttError('');
        setAttStatusMsg('Factory GPS location updated to your current position!');
      },
      (err) => setAttError(`Location error: ${err.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePunchAttendance = async (type: 'in' | 'out') => {
    if (!matchedAttEmployee) {
      setAttError('Please enter a valid employee secret PIN.');
      return;
    }
    const name = matchedAttEmployee.name;
    setIsPunching(true);
    setAttError('');
    setAttStatusMsg('');

    const verifyWithCoords = async (empLat: number, empLng: number) => {
      try {
        const res = await fetch('/api/production/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employee_name: name,
            type,
            employee_lat: empLat,
            employee_lng: empLng,
            factory_lat: geofence.lat,
            factory_lng: geofence.lng,
            radius_m: geofence.radius_m,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setAttError(json.error || 'Outside factory radius!');
          return;
        }
        const today = json.date;
        const timeNow = json.time;
        if (type === 'in') {
          const isLate = timeNow > geofence.shift_start;
          setAttendanceRecords((prev) => [
            {
              id: `ATT-${Date.now().toString().slice(-4)}`,
              date: today,
              employee_name: json.employee_name,
              punch_in: timeNow,
              distance_m: json.distance_m,
              status: isLate ? 'Late' : 'Present',
            },
            ...prev,
          ]);
          setAttStatusMsg(`Punched IN: ${json.employee_name} at ${timeNow} (${json.distance_m}m from factory)`);
          setAttPinInput('');
        } else {
          const idx = attendanceRecords.findIndex(
            (a) => a.date === today && a.employee_name.toLowerCase() === json.employee_name.toLowerCase() && !a.punch_out
          );
          if (idx === -1) {
            setAttError(`No open Punch-In found for ${json.employee_name} today.`);
            return;
          }
          const calcHrs = (inT: string, outT: string) => {
            const [ih, im] = inT.split(':').map(Number);
            const [oh, om] = outT.split(':').map(Number);
            const mins = Math.max(0, oh * 60 + om - (ih * 60 + im));
            return `${Math.floor(mins / 60)}h ${mins % 60}m`;
          };
          setAttendanceRecords((prev) =>
            prev.map((a, i) => (i === idx ? { ...a, punch_out: timeNow, hours: calcHrs(a.punch_in, timeNow) } : a))
          );
          setAttStatusMsg(`Punched OUT: ${json.employee_name} at ${timeNow} (${json.distance_m}m from factory)`);
          setAttPinInput('');
        }
      } finally {
        setIsPunching(false);
      }
    };

    if (!navigator.geolocation) {
      setIsPunching(false);
      setAttError('GPS is not supported in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => verifyWithCoords(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        setIsPunching(false);
        setAttError(`GPS Permission Required: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Data
  const [lots, setLots] = useState<LotRow[]>([]);
  const [workers, setWorkers] = useState<WorkerStat[]>([]);
  const [rates, setRates] = useState<RateItem[]>([]);
  const [odooProducts, setOdooProducts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'SPLIT' | 'VERIFIED' | 'STITCHING' | 'HN' | 'CH-2' | 'NF'>('ALL');
  const [groupBy, setGroupBy] = useState<'none' | 'master' | 'worker' | 'factory' | 'status'>('none');

  // Scanner
  const [registerImage, setRegisterImage] = useState<string>('/lot-register-sample-upright.jpg');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [extractedRows, setExtractedRows] = useState<LotRow[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrSuccess, setOcrSuccess] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedWorkerForPay, setSelectedWorkerForPay] = useState<WorkerStat | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payNotes, setPayNotes] = useState('');

  // Passbook Modal
  const [showPassbookModal, setShowPassbookModal] = useState(false);
  const [passbookWorker, setPassbookWorker] = useState<WorkerStat | null>(null);

  // AI Chat
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: '🙏 Namaste! I am your DS Bajaj Factory AI Assistant.\n\nI have live access to 45 cutting lots, 44 tailors, and wage ledgers.\n\nAsk me anything:\n• "How much do I owe Sotam?"\n• "Show Harinath output today"\n• "Which lots are stitched by Satpal?"',
      time: 'Just now'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // ─── Data Fetching ─────────────────────────────────────────────────────────
  const fetchData = async () => {
    try {
      setLoading(true);
      const [lotsRes, workersRes, ratesRes, odooRes] = await Promise.all([
        fetch('/api/production/lots').then(r => r.json()),
        fetch('/api/production/workers').then(r => r.json()),
        fetch('/api/production/rates').then(r => r.json()),
        fetch('/api/production/odoo-products').then(r => r.json()),
      ]);
      if (lotsRes.success) setLots(lotsRes.lots);
      if (workersRes.success) {
        setWorkers(workersRes.workers);
        setPayments(workersRes.payments || []);
      }
      if (ratesRes.success) setRates(ratesRes.rates);
      if (odooRes.success) setOdooProducts(odooRes.products || []);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // OCR
  const runOCR = async (imageSrc: string) => {
    setIsScanning(true);
    setOcrSuccess(false);
    setCommitSuccess(false);
    try {
      const res = await fetch('/api/production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageSrc })
      });
      const data = await res.json();
      if (data.success) { setExtractedRows(data.data); setOcrSuccess(true); }
    } catch (err) {
      console.error('OCR error:', err);
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (extractedRows.length === 0) runOCR('/lot-register-sample-upright.jpg');
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const img = new Image();
        img.onload = () => {
          const maxDim = 1600;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          const compressed = ctx ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.82)) : dataUrl;
          setRegisterImage(compressed);
          setRotation(0);
          setZoomLevel(1);
          runOCR(compressed);
        };
        img.onerror = () => {
          setRegisterImage(dataUrl);
          setRotation(0);
          setZoomLevel(1);
          runOCR(dataUrl);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCommitLots = async () => {
    if (extractedRows.length === 0) return;
    try {
      const res = await fetch('/api/production/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lots: extractedRows })
      });
      const data = await res.json();
      if (data.success) {
        setCommitSuccess(true);
        fetchData();
        setTimeout(() => { setActiveView('list'); setCommitSuccess(false); }, 1200);
      }
    } catch (err) {
      console.error('Commit error:', err);
    }
  };

  const handleAskAssistant = async (queryText?: string) => {
    const text = queryText || chatInput;
    if (!text.trim()) return;
    const userMsg = { sender: 'user' as const, text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    setChatMessages(prev => [...prev, userMsg]);
    if (!queryText) setChatInput('');
    setIsAsking(true);
    try {
      const res = await fetch('/api/production/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text })
      });
      const data = await res.json();
      setChatMessages(prev => [...prev, { sender: 'bot', text: data.response || 'Sorry, could not process that.', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch {
      setChatMessages(prev => [...prev, { sender: 'bot', text: 'Error connecting to factory assistant.', time: 'Now' }]);
    } finally {
      setIsAsking(false);
    }
  };

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages]);

  // ─── KPIs ──────────────────────────────────────────────────────────────────
  const totalPiecesCut = useMemo(() => lots.reduce((acc, l) => acc + (Number(l.pieces) || 0), 0), [lots]);
  const totalWeightKg = useMemo(() => lots.reduce((acc, l) => acc + (Number(l.weight) || 0), 0), [lots]);
  const totalWagesEarned = useMemo(() => lots.reduce((acc, l) => acc + (Number(l.wage_earned) || 0), 0), [lots]);
  const totalSplitLotsCount = useMemo(() => lots.filter(l => l.split_part || l.is_split).length, [lots]);
  const verifiedLotsCount = useMemo(() => lots.filter(l => l.status === 'verified' || l.status === 'bagged').length, [lots]);
  const totalWagesPaid = useMemo(() => workers.reduce((acc, w) => acc + (Number(w.total_paid) || 0), 0), [workers]);
  const totalWagesPending = useMemo(() => workers.reduce((acc, w) => acc + Math.max(0, Number(w.pending_balance) || 0), 0), [workers]);

  // ─── Filtering ─────────────────────────────────────────────────────────────
  const filteredLots = useMemo(() => {
    return lots.filter(l => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || (
        String(l.lot_no).includes(q) ||
        (l.code || '').toLowerCase().includes(q) ||
        (l.master || '').toLowerCase().includes(q) ||
        (l.factory || '').toLowerCase().includes(q) ||
        (l.worker_name || '').toLowerCase().includes(q) ||
        (l.colour || '').toLowerCase().includes(q)
      );
      let matchesFilter = true;
      if (activeFilter === 'SPLIT') matchesFilter = !!(l.split_part || l.is_split);
      else if (activeFilter === 'VERIFIED') matchesFilter = (l.status === 'verified' || l.status === 'bagged');
      else if (activeFilter === 'STITCHING') matchesFilter = (l.status === 'stitching');
      else if (activeFilter === 'HN') matchesFilter = (l.factory === 'HN');
      else if (activeFilter === 'CH-2') matchesFilter = (l.factory === 'CH-2');
      else if (activeFilter === 'NF') matchesFilter = (l.factory === 'NF');
      return matchesSearch && matchesFilter;
    });
  }, [lots, searchQuery, activeFilter]);

  const groupedLots = useMemo(() => {
    if (groupBy === 'none') return { 'All Production Lots': filteredLots };
    const groups: { [key: string]: LotRow[] } = {};
    filteredLots.forEach(l => {
      let key = 'Other';
      if (groupBy === 'master') key = `Master: ${l.master || 'UNASSIGNED'}`;
      else if (groupBy === 'worker') key = `Tailor: ${l.worker_name || 'UNASSIGNED'}`;
      else if (groupBy === 'factory') key = `Unit: ${l.factory || 'MAIN'}`;
      else if (groupBy === 'status') key = `${(l.status || 'verified').toUpperCase()}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(l);
    });
    return groups;
  }, [filteredLots, groupBy]);

  // ─── Page Titles ───────────────────────────────────────────────────────────
  const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
    overview: { title: 'Production Overview', subtitle: 'Live floor dashboard — DS Bajaj Factory' },
    list: { title: 'Production Lots', subtitle: `${filteredLots.length} of ${lots.length} lots` },
    kanban: { title: 'Kanban Board', subtitle: 'Drag-view by production stage' },
    scanner: { title: 'AI Scanner Studio', subtitle: 'Scan lot register with Gemini Vision' },
    wages: { title: 'Tailor Wages & Passbooks', subtitle: `${workers.length} tailors · ₹${totalWagesPending.toLocaleString('en-IN')} pending` },
    attendance: { title: 'Attendance (GPS Geofenced)', subtitle: `${geofence.factory_name} · Radius ${geofence.radius_m}m` },
    analytics: { title: 'Production Analytics', subtitle: 'Trends, output & factory performance' },
    assistant: { title: 'AI Factory Assistant', subtitle: 'Ask anything in Hindi or English' },
  };

  const currentPage = PAGE_TITLES[activeView] || PAGE_TITLES.overview;

  // ─── RENDER ────────────────────────────────────────────────────────────────
  return (
    <ErpGate pageTitle="Factory Production & Labour Suite" pageSubtitle="Lot Registers, Tailor Wages & Factory Analytics" requiredRole="manager">
      <div className="flex h-screen overflow-hidden" style={{ background: '#F0F2F7', fontFamily: 'Inter, system-ui, sans-serif' }}>

        {/* Mobile Drawer Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
          />
        )}

        {/* ════════════════════════════════════════════════════════════════════
            LEFT SIDEBAR (Desktop fixed + Mobile slide-over drawer)
        ════════════════════════════════════════════════════════════════════ */}
        <aside
          className={`flex flex-col h-full fixed left-0 top-0 z-50 transition-all duration-300 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
          style={{
            width: sidebarCollapsed ? 64 : 240,
            background: '#0A0E1A',
            borderRight: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          {/* Logo */}
          <div className="flex items-center px-4 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
              <Factory className="w-5 h-5 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div className="ml-3 overflow-hidden">
                <div className="text-white font-bold text-sm leading-none">DS Bajaj</div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: '#6366f1' }}>Factory ERP</div>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed(c => !c)}
              className="hidden md:block ml-auto p-1 rounded-lg transition"
              style={{ color: '#4b5563' }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden ml-auto p-1 rounded-lg text-slate-400 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
            {!sidebarCollapsed && (
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#374151' }}>
                Production
              </div>
            )}
            {NAV_ITEMS.map(item => {
              const isActive = activeView === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id as any);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center rounded-xl transition-all duration-150 group relative"
                  style={{
                    padding: sidebarCollapsed ? '10px 12px' : '9px 12px',
                    background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                    borderLeft: isActive ? '2px solid #6366f1' : '2px solid transparent',
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon
                    className="w-4 h-4 flex-shrink-0"
                    style={{ color: isActive ? '#a5b4fc' : '#6b7280' }}
                  />
                  {!sidebarCollapsed && (
                    <span
                      className="ml-3 text-sm font-medium"
                      style={{ color: isActive ? '#c7d2fe' : '#9ca3af' }}
                    >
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
              { href: '/dispatch', label: 'Dispatch & Sales', icon: Truck },
              { href: '/', label: 'Showroom', icon: Store },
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
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: '#6366f1', color: '#fff' }}>
                  M
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs font-semibold text-white/80 leading-none">Manager</div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#6366f1' }}>DS Bajaj Factory</div>
                </div>
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: '#6366f1' }} />
              </div>
            ) : (
              <div className="flex justify-center">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: '#6366f1', color: '#fff' }}>M</div>
              </div>
            )}
          </div>
        </aside>

        {/* ════════════════════════════════════════════════════════════════════
            MAIN CONTENT
        ════════════════════════════════════════════════════════════════════ */}
        <main
          className={`flex-1 min-w-0 flex flex-col h-full overflow-y-auto pb-20 md:pb-6 transition-all duration-300 ml-0 ${
            sidebarCollapsed ? 'md:ml-[64px]' : 'md:ml-[240px]'
          }`}
        >
          {/* Top Header Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 px-3 sm:px-6 py-3 sm:py-3.5 border-b" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 flex-shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">{currentPage.title}</h1>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">{currentPage.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg" style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Floor Active
              </div>
              <button
                onClick={fetchData}
                className="flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border transition hover:bg-slate-50"
                style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              {activeView === 'list' && (
                <button
                  onClick={() => setActiveView('scanner')}
                  className="flex items-center gap-1.5 text-xs font-semibold px-2.5 sm:px-3.5 py-1.5 rounded-lg text-white transition"
                  style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Scan Register</span>
                  <span className="sm:hidden">Scan</span>
                </button>
              )}
            </div>
          </header>

          {/* KPI Row (always visible) */}
          {!loading && (
            <div className="px-3 sm:px-6 pt-4 sm:pt-5 pb-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {[
                { label: 'Total Lots', value: lots.length, icon: Hash, color: '#6366f1', bg: '#eef2ff', trend: '+3 today' },
                { label: 'Pieces Cut', value: totalPiecesCut.toLocaleString('en-IN'), icon: Scissors, color: '#8b5cf6', bg: '#f5f3ff', trend: `${lots.length} lots` },
                { label: 'Weight (kg)', value: totalWeightKg.toFixed(1), icon: Scale, color: '#06b6d4', bg: '#ecfeff', trend: 'Fabric used' },
                { label: 'Verified', value: verifiedLotsCount, icon: CheckCircle2, color: '#10b981', bg: '#f0fdf4', trend: `of ${lots.length}` },
                { label: 'Wages Due', value: `₹${(totalWagesPending / 1000).toFixed(1)}k`, icon: IndianRupee, color: '#f59e0b', bg: '#fffbeb', trend: 'Outstanding' },
                { label: 'Split Lots', value: totalSplitLotsCount, icon: Layers, color: '#ec4899', bg: '#fdf2f8', trend: 'AI-detected' },
              ].map((kpi, i) => {
                const Icon = kpi.icon;
                return (
                  <div key={i} className="rounded-2xl p-4 border" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: kpi.bg }}>
                        <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                      </div>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: kpi.bg, color: kpi.color }}>
                        {kpi.trend}
                      </span>
                    </div>
                    <div className="text-xl font-black text-slate-900">{kpi.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5 font-medium">{kpi.label}</div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 rounded-2xl mx-auto mb-4 flex items-center justify-center animate-pulse" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                  <Factory className="w-6 h-6 text-white" />
                </div>
                <div className="text-sm font-semibold text-slate-700">Loading Factory Data…</div>
                <div className="text-xs text-slate-400 mt-1">Fetching lots, tailors & wages</div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: OVERVIEW
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'overview' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              {/* Quick Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  {
                    title: 'AI Scanner Studio',
                    desc: 'Scan lot registers with Gemini Vision AI — auto-extracts all tailor data',
                    icon: Sparkles, color: '#6366f1', bg: '#eef2ff',
                    action: 'Open Scanner', view: 'scanner' as const,
                    badge: 'AI-Powered',
                  },
                  {
                    title: 'Production Lots',
                    desc: `${lots.length} active lots · ${verifiedLotsCount} verified · ${totalSplitLotsCount} split lots detected`,
                    icon: List, color: '#10b981', bg: '#f0fdf4',
                    action: 'View All Lots', view: 'list' as const,
                    badge: `${lots.length} lots`,
                  },
                  {
                    title: 'Tailor Wages',
                    desc: `${workers.length} tailors · ₹${totalWagesEarned.toLocaleString('en-IN')} earned · ₹${totalWagesPending.toLocaleString('en-IN')} pending`,
                    icon: Wallet, color: '#f59e0b', bg: '#fffbeb',
                    action: 'Pay Wages', view: 'wages' as const,
                    badge: 'Payroll',
                  },
                  {
                    title: 'Kanban Board',
                    desc: 'Visual drag-view: Cutting → Stitching → Verified → Bagged',
                    icon: LayoutGrid, color: '#8b5cf6', bg: '#f5f3ff',
                    action: 'View Board', view: 'kanban' as const,
                    badge: 'Visual',
                  },
                  {
                    title: 'Analytics',
                    desc: 'Production trends, factory unit output, and wage analysis',
                    icon: BarChart3, color: '#06b6d4', bg: '#ecfeff',
                    action: 'View Analytics', view: 'analytics' as const,
                    badge: 'Insights',
                  },
                  {
                    title: 'AI Assistant',
                    desc: 'Ask anything in Hindi or English — live wage & lot queries',
                    icon: Bot, color: '#ec4899', bg: '#fdf2f8',
                    action: 'Chat Now', view: 'assistant' as const,
                    badge: 'GPT',
                  },
                ].map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => setActiveView(card.view)}
                      className="text-left p-5 rounded-2xl border transition hover:shadow-lg group"
                      style={{ background: '#fff', borderColor: '#e5e7eb' }}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: card.bg }}>
                          <Icon className="w-5 h-5" style={{ color: card.color }} />
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: card.bg, color: card.color }}>
                          {card.badge}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mb-1">{card.title}</div>
                      <div className="text-xs text-slate-500 mb-4 leading-relaxed">{card.desc}</div>
                      <div className="flex items-center gap-1 text-xs font-semibold group-hover:gap-2 transition-all" style={{ color: card.color }}>
                        {card.action} <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Recent Lots */}
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                  <div className="text-sm font-bold text-slate-900">Recent Lots</div>
                  <button onClick={() => setActiveView('list')} className="text-xs font-medium" style={{ color: '#6366f1' }}>View All →</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Lot #', 'Date', 'Tailor', 'Code', 'Pcs', 'Wage', 'Status'].map(h => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lots.slice(0, 8).map((lot, i) => {
                        const st = STATUS_CONFIG[lot.status || 'verified'];
                        return (
                          <tr key={i} className="hover:bg-slate-50 transition">
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg" style={{ background: '#1e293b', color: '#fff' }}>
                                #{lot.lot_no}
                              </span>
                              {lot.split_part && (
                                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded font-bold" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                                  {lot.split_part}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{lot.date}</td>
                            <td className="px-4 py-3 font-medium text-slate-800">{lot.worker_name}</td>
                            <td className="px-4 py-3 font-mono text-slate-600">{lot.code}</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{lot.pieces}</td>
                            <td className="px-4 py-3 font-semibold" style={{ color: '#10b981' }}>₹{lot.wage_earned}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.color}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                {st.label}
                              </span>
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

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: LIST
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'list' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search lots, tailors, codes…"
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb', background: '#fff', fontSize: 12 }}
                  />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {(['ALL', 'SPLIT', 'VERIFIED', 'STITCHING', 'HN', 'CH-2', 'NF'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setActiveFilter(f)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold transition"
                      style={{
                        background: activeFilter === f ? '#6366f1' : '#fff',
                        color: activeFilter === f ? '#fff' : '#6b7280',
                        border: `1px solid ${activeFilter === f ? '#6366f1' : '#e5e7eb'}`,
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <select
                  value={groupBy}
                  onChange={e => setGroupBy(e.target.value as any)}
                  className="text-xs px-3 py-2 rounded-xl border outline-none"
                  style={{ borderColor: '#e5e7eb', background: '#fff', color: '#6b7280' }}
                >
                  <option value="none">No Grouping</option>
                  <option value="status">Group by Status</option>
                  <option value="master">Group by Master</option>
                  <option value="worker">Group by Tailor</option>
                  <option value="factory">Group by Factory</option>
                </select>
              </div>

              {/* Table */}
              {Object.entries(groupedLots).map(([groupName, groupLots]) => (
                <div key={groupName} className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  {groupBy !== 'none' && (
                    <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: '#f3f4f6', background: '#f9fafb' }}>
                      <span className="text-xs font-bold text-slate-700">{groupName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: '#eef2ff', color: '#6366f1' }}>{groupLots.length} lots</span>
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Lot #', 'Date', 'Code', 'Master', 'Factory', 'Tailor', 'Size', 'Pcs', 'Wt(kg)', 'Rate', 'Wage', 'Status'].map(h => (
                            <th key={h} className="px-3 py-3 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {groupLots.map((lot, i) => {
                          const st = STATUS_CONFIG[lot.status || 'verified'];
                          return (
                            <tr key={i} className="border-t hover:bg-indigo-50/30 transition" style={{ borderColor: '#f3f4f6' }}>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg" style={{ background: '#1e293b', color: '#fff' }}>#{lot.lot_no}</span>
                                  {lot.split_part && <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ background: '#f5f3ff', color: '#7c3aed' }}>{lot.split_part}</span>}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{lot.date}</td>
                              <td className="px-3 py-2.5 font-mono font-bold" style={{ color: '#6366f1' }}>{lot.code}</td>
                              <td className="px-3 py-2.5 font-medium text-slate-700">{lot.master}</td>
                              <td className="px-3 py-2.5">
                                <span className="px-2 py-0.5 rounded-lg font-bold text-[10px]" style={{ background: '#f1f5f9', color: '#475569' }}>{lot.factory}</span>
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="font-medium text-slate-800">{lot.worker_name}</div>
                                {lot.worker_hindi && <div className="text-[10px] text-slate-400">{lot.worker_hindi}</div>}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">{lot.size}</td>
                              <td className="px-3 py-2.5 font-bold text-slate-900">{lot.pieces}</td>
                              <td className="px-3 py-2.5 text-slate-600">{lot.weight}</td>
                              <td className="px-3 py-2.5 text-slate-600">₹{lot.stitching_rate}</td>
                              <td className="px-3 py-2.5 font-bold" style={{ color: '#10b981' }}>₹{lot.wage_earned}</td>
                              <td className="px-3 py-2.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.color}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                  {st.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-5 py-2.5 border-t text-[11px] text-slate-500 flex gap-6" style={{ borderColor: '#f3f4f6', background: '#f9fafb' }}>
                    <span>{groupLots.length} lots</span>
                    <span>{groupLots.reduce((a, l) => a + (Number(l.pieces) || 0), 0)} pcs</span>
                    <span>₹{groupLots.reduce((a, l) => a + (Number(l.wage_earned) || 0), 0).toLocaleString('en-IN')} wages</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: KANBAN
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'kanban' && (
            <div className="px-3 sm:px-6 pb-8 pt-4">
              <div className="grid grid-cols-4 gap-4">
                {[
                  { key: 'cutting', label: 'Cutting', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
                  { key: 'stitching', label: 'Stitching', color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' },
                  { key: 'verified', label: 'Verified', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' },
                  { key: 'bagged', label: 'Bagged', color: '#10b981', bg: '#f0fdf4', border: '#a7f3d0' },
                ].map(col => {
                  const colLots = lots.filter(l => (l.status || 'verified') === col.key);
                  return (
                    <div key={col.key} className="rounded-2xl overflow-hidden border" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                      <div className="px-4 py-3 border-b flex items-center justify-between" style={{ background: col.bg, borderColor: col.border }}>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: col.color }} />
                          <span className="text-xs font-bold" style={{ color: col.color }}>{col.label}</span>
                        </div>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.7)', color: col.color }}>{colLots.length}</span>
                      </div>
                      <div className="p-3 space-y-2 max-h-[calc(100vh-320px)] overflow-y-auto">
                        {colLots.length === 0 && (
                          <div className="text-center py-8 text-xs text-slate-400">No lots</div>
                        )}
                        {colLots.map((lot, i) => (
                          <div key={i} className="rounded-xl p-3 border hover:shadow-md transition group" style={{ background: '#fff', borderColor: '#f3f4f6' }}>
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg" style={{ background: '#1e293b', color: '#fff' }}>#{lot.lot_no}</span>
                              {lot.split_part && <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ background: '#f5f3ff', color: '#7c3aed' }}>{lot.split_part}</span>}
                            </div>
                            <div className="text-xs font-bold text-slate-800 mb-0.5">{lot.worker_name}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{lot.code}</div>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="text-[10px] text-slate-500">{lot.pieces} pcs · {lot.factory}</span>
                              <span className="text-[10px] font-bold" style={{ color: col.color }}>₹{lot.wage_earned}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: SCANNER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'scanner' && (
            <div className="px-3 sm:px-6 pb-8 pt-4">
              <div className="grid grid-cols-5 gap-5 h-[calc(100vh-220px)]">
                {/* Left: Image Panel */}
                <div className="col-span-2 rounded-2xl overflow-hidden border flex flex-col" style={{ background: '#0a0e1a', borderColor: '#1e293b' }}>
                  <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: '#1e293b' }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                        <Camera className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="text-xs font-bold text-white">Lot Register Image</span>
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                      style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)' }}
                    >
                      <Upload className="w-3 h-3 inline mr-1" />Upload
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden relative">
                    {registerImage && (
                      <img
                        src={registerImage}
                        alt="Register"
                        className="w-full h-full object-contain transition-transform"
                        style={{ transform: `scale(${zoomLevel}) rotate(${rotation}deg)` }}
                      />
                    )}
                    {isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(10,14,26,0.85)' }}>
                        <div className="text-center">
                          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center animate-pulse" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                            <Sparkles className="w-6 h-6 text-white" />
                          </div>
                          <div className="text-sm font-bold text-white">Gemini AI Scanning…</div>
                          <div className="text-xs text-indigo-300 mt-1">Extracting lot data</div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-3 flex items-center gap-2 border-t" style={{ borderColor: '#1e293b' }}>
                    <button onClick={() => setZoomLevel(z => Math.min(z + 0.25, 3))} className="p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: '#9ca3af' }}><ZoomIn className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setZoomLevel(z => Math.max(z - 0.25, 0.5))} className="p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: '#9ca3af' }}><ZoomOut className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setRotation(r => (r + 90) % 360)} className="p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.05)', color: '#9ca3af' }}><RotateCw className="w-3.5 h-3.5" /></button>
                    <span className="text-xs text-slate-500 ml-auto">{Math.round(zoomLevel * 100)}%</span>
                  </div>
                </div>

                {/* Right: OCR Results */}
                <div className="col-span-3 flex flex-col gap-4">
                  {/* Controls */}
                  <div className="rounded-2xl p-4 border flex items-center gap-3" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <button
                      onClick={() => runOCR(registerImage)}
                      disabled={isScanning}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white transition disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                    >
                      <Sparkles className="w-4 h-4" />
                      {isScanning ? 'Scanning…' : 'Run AI Scan'}
                    </button>
                    {ocrSuccess && extractedRows.length > 0 && (
                      <>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span className="text-xs font-semibold text-emerald-700">{extractedRows.length} rows extracted</span>
                        </div>
                        <button
                          onClick={handleCommitLots}
                          className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white"
                          style={{ background: '#10b981' }}
                        >
                          <Check className="w-4 h-4" />
                          {commitSuccess ? 'Saved!' : 'Commit to ERP'}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Extracted Table */}
                  <div className="flex-1 rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-3 border-b" style={{ borderColor: '#f3f4f6', background: '#f9fafb' }}>
                      <span className="text-xs font-bold text-slate-700">AI-Extracted Lot Data</span>
                    </div>
                    <div className="overflow-auto max-h-[calc(100vh-380px)]">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Lot#', 'Tailor', 'Code', 'Pcs', 'Wt', 'Rate', 'Wage', 'Split'].map(h => (
                              <th key={h} className="px-3 py-2.5 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {extractedRows.length === 0 && !isScanning && (
                            <tr><td colSpan={8} className="text-center py-12 text-slate-400 text-xs">Run AI scan to extract lot data</td></tr>
                          )}
                          {extractedRows.map((row, i) => (
                            <tr key={i} className="border-t hover:bg-indigo-50/30 transition" style={{ borderColor: '#f3f4f6' }}>
                              <td className="px-3 py-2">
                                <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg" style={{ background: '#1e293b', color: '#fff' }}>#{row.lot_no}</span>
                              </td>
                              <td className="px-3 py-2 font-medium text-slate-800">{row.worker_name}</td>
                              <td className="px-3 py-2 font-mono" style={{ color: '#6366f1' }}>{row.code}</td>
                              <td className="px-3 py-2 font-bold">{row.pieces}</td>
                              <td className="px-3 py-2 text-slate-600">{row.weight}</td>
                              <td className="px-3 py-2 text-slate-600">₹{row.stitching_rate}</td>
                              <td className="px-3 py-2 font-bold" style={{ color: '#10b981' }}>₹{row.wage_earned}</td>
                              <td className="px-3 py-2">
                                {row.split_part && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ background: '#f5f3ff', color: '#7c3aed' }}>{row.split_part}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: WAGES
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'wages' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-4">
              {/* Summary Bar */}
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Total Earned', value: `₹${totalWagesEarned.toLocaleString('en-IN')}`, color: '#6366f1', bg: '#eef2ff' },
                  { label: 'Total Paid', value: `₹${totalWagesPaid.toLocaleString('en-IN')}`, color: '#10b981', bg: '#f0fdf4' },
                  { label: 'Outstanding', value: `₹${totalWagesPending.toLocaleString('en-IN')}`, color: '#f59e0b', bg: '#fffbeb' },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-4 border flex items-center gap-4" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-black" style={{ background: s.bg, color: s.color }}>₹</div>
                    <div>
                      <div className="text-xs text-slate-500 font-medium">{s.label}</div>
                      <div className="text-lg font-black text-slate-900">{s.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Workers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {workers.slice(0, 24).map((worker, i) => {
                  const isPending = worker.pending_balance > 0;
                  return (
                    <div
                      key={i}
                      className="rounded-2xl border p-4 flex flex-col gap-3 hover:shadow-md transition"
                      style={{
                        background: '#fff',
                        borderColor: '#e5e7eb',
                        borderLeft: `4px solid ${isPending ? '#f59e0b' : '#10b981'}`
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black text-white flex-shrink-0"
                          style={{ background: `hsl(${(i * 47) % 360},60%,50%)` }}
                        >
                          {worker.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate">{worker.name}</div>
                          <div className="text-xs text-slate-400">{worker.hindi_name} · {worker.role}</div>
                        </div>
                        <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPending ? 'text-amber-700' : 'text-emerald-700'}`}
                          style={{ background: isPending ? '#fffbeb' : '#f0fdf4' }}>
                          {isPending ? 'Pending' : 'Settled'}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        {[
                          { label: 'Lots', value: worker.lots_count, color: '#6366f1' },
                          { label: 'Earned', value: `₹${(worker.gross_earned / 1000).toFixed(1)}k`, color: '#8b5cf6' },
                          { label: 'Pending', value: `₹${Math.max(0, worker.pending_balance).toLocaleString('en-IN')}`, color: isPending ? '#f59e0b' : '#10b981' },
                        ].map((m, j) => (
                          <div key={j} className="rounded-xl py-2" style={{ background: '#f8fafc' }}>
                            <div className="text-xs font-black" style={{ color: m.color }}>{m.value}</div>
                            <div className="text-[10px] text-slate-400">{m.label}</div>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => { setPassbookWorker(worker); setShowPassbookModal(true); }}
                          className="flex-1 py-1.5 text-xs font-semibold rounded-xl border transition hover:bg-slate-50"
                          style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
                        >
                          <BookOpen className="w-3 h-3 inline mr-1" />Passbook
                        </button>
                        {isPending && (
                          <button
                            onClick={() => { setSelectedWorkerForPay(worker); setPayAmount(String(worker.pending_balance)); setShowPayModal(true); }}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-xl text-white transition"
                            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                          >
                            <CreditCard className="w-3 h-3 inline mr-1" />Pay Now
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
              VIEW: ANALYTICS
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'analytics' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              {/* Factory Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl border p-5" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="text-sm font-bold text-slate-900 mb-4">Production by Factory Unit</div>
                  <div className="space-y-3">
                    {['HN', 'CH-2', 'NF', 'MAIN'].map(factory => {
                      const fLots = lots.filter(l => (l.factory || 'MAIN') === factory);
                      const pct = lots.length > 0 ? Math.round((fLots.length / lots.length) * 100) : 0;
                      const colors = { HN: '#6366f1', 'CH-2': '#8b5cf6', NF: '#10b981', MAIN: '#f59e0b' };
                      const color = colors[factory as keyof typeof colors] || '#6b7280';
                      return (
                        <div key={factory}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-700">Unit {factory}</span>
                            <span className="font-bold" style={{ color }}>{fLots.length} lots ({pct}%)</span>
                          </div>
                          <div className="h-2 rounded-full overflow-hidden" style={{ background: '#f1f5f9' }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl border p-5" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="text-sm font-bold text-slate-900 mb-4">Status Distribution</div>
                  <div className="space-y-3">
                    {(['cutting', 'stitching', 'verified', 'bagged'] as const).map(status => {
                      const sLots = lots.filter(l => (l.status || 'verified') === status);
                      const pct = lots.length > 0 ? Math.round((sLots.length / lots.length) * 100) : 0;
                      const st = STATUS_CONFIG[status];
                      const colors: Record<string, string> = { cutting: '#f59e0b', stitching: '#8b5cf6', verified: '#6366f1', bagged: '#10b981' };
                      return (
                        <div key={status}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-700 capitalize">{status}</span>
                            <span className="font-bold" style={{ color: colors[status] }}>{sLots.length} lots ({pct}%)</span>
                          </div>
                          <div className="h-2 rounded-full overflow-hidden" style={{ background: '#f1f5f9' }}>
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: colors[status] }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Top Tailors */}
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b" style={{ borderColor: '#f3f4f6' }}>
                  <div className="text-sm font-bold text-slate-900">Top Performers by Pieces</div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Rank', 'Tailor', 'Lots', 'Pieces', 'Earned', 'Pending'].map(h => (
                          <th key={h} className="px-4 py-3 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...workers].sort((a, b) => b.total_pieces - a.total_pieces).slice(0, 12).map((worker, i) => (
                        <tr key={i} className="border-t hover:bg-indigo-50/30" style={{ borderColor: '#f3f4f6' }}>
                          <td className="px-4 py-3">
                            <span className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black"
                              style={{ background: i === 0 ? '#fef3c7' : i === 1 ? '#f1f5f9' : '#f9fafb', color: i === 0 ? '#d97706' : '#475569' }}>
                              {i + 1}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800">{worker.name}</div>
                            <div className="text-[10px] text-slate-400">{worker.hindi_name}</div>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-700">{worker.lots_count}</td>
                          <td className="px-4 py-3 font-black" style={{ color: '#6366f1' }}>{worker.total_pieces.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 font-bold" style={{ color: '#10b981' }}>₹{worker.gross_earned.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 font-bold" style={{ color: worker.pending_balance > 0 ? '#f59e0b' : '#10b981' }}>
                            ₹{Math.max(0, worker.pending_balance).toLocaleString('en-IN')}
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
              VIEW: ASSISTANT
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'assistant' && (
            <div className="px-3 sm:px-6 pb-6 pt-4 flex gap-5 h-[calc(100vh-200px)]">
              {/* Chat Panel */}
              <div className="flex-1 flex flex-col rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-3.5 border-b flex items-center gap-3" style={{ borderColor: '#f3f4f6', background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">DS Bajaj AI Assistant</div>
                    <div className="flex items-center gap-1.5 text-[10px]" style={{ color: '#6366f1' }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Online · Live factory data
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
                        className="max-w-sm px-4 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap"
                        style={msg.sender === 'user'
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
                      <div className="w-7 h-7 rounded-full flex items-center justify-center mr-2 mt-1" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                      <div className="px-4 py-2.5 rounded-2xl" style={{ background: '#fff', border: '1px solid #e5e7eb' }}>
                        <div className="flex gap-1">
                          {[0, 1, 2].map(d => (
                            <span key={d} className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: `${d * 0.15}s` }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-4 py-3.5 border-t" style={{ borderColor: '#f3f4f6' }}>
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleAskAssistant()}
                      placeholder="Ask: Sotam ka hisaab kya hai?"
                      className="flex-1 px-4 py-2.5 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: '#e5e7eb', fontSize: 12 }}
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

              {/* Quick Queries */}
              <div className="w-64 flex flex-col gap-4">
                <div className="rounded-2xl border p-4" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold text-slate-900 mb-3">Quick Queries</div>
                  <div className="space-y-2">
                    {[
                      'How much do I owe Sotam?',
                      'Show all verified lots',
                      'Who are the top 5 tailors?',
                      'Total pending wages',
                      'Harinath ka hisaab dikhao',
                      'Which lots are stitching stage?',
                      'Split lot details',
                      'Factory HN production today',
                    ].map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleAskAssistant(q)}
                        className="w-full text-left text-xs px-3 py-2 rounded-xl border transition hover:border-indigo-300 hover:bg-indigo-50"
                        style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: GEOFENCED ATTENDANCE (GPS RADIUS)
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'attendance' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Employee Punch-In / Out */}
                <div className="rounded-2xl border p-5 bg-white space-y-4" style={{ borderColor: '#e5e7eb' }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-indigo-600" /> Employee GPS Punch-In / Out
                      </div>
                      <div className="text-xs text-slate-500">
                        Allowed only within <b>{geofence.radius_m}m</b> of {geofence.factory_name}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Geofence Active
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Enter Your Secret PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={attPinInput}
                      onChange={(e) => {
                        setAttPinInput(e.target.value);
                        setAttError('');
                      }}
                      placeholder="Enter secret PIN (e.g. 1111)"
                      className="w-full px-3 py-2.5 text-sm font-black tracking-widest rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: matchedAttEmployee ? '#10b981' : '#e5e7eb' }}
                    />
                    {matchedAttEmployee ? (
                      <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                        <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Employee: {matchedAttEmployee.name}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                          PIN Verified
                        </span>
                      </div>
                    ) : attPinInput.trim().length >= 4 ? (
                      <div className="mt-2 text-xs font-bold text-rose-600">
                        Invalid PIN — no employee found
                      </div>
                    ) : (
                      <div className="mt-1.5 text-[11px] text-slate-400">
                        Name appears automatically when you enter your secret PIN.
                      </div>
                    )}
                  </div>

                  {attError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{attError}</span>
                    </div>
                  )}
                  {attStatusMsg && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>{attStatusMsg}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handlePunchAttendance('in')}
                      disabled={isPunching || !matchedAttEmployee}
                      className="py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-40 flex items-center justify-center gap-1.5"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                    >
                      <Clock className="w-3.5 h-3.5" /> {isPunching ? 'Checking GPS…' : 'Punch In'}
                    </button>
                    <button
                      onClick={() => handlePunchAttendance('out')}
                      disabled={isPunching || !matchedAttEmployee}
                      className="py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-40 flex items-center justify-center gap-1.5"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                    >
                      <Clock className="w-3.5 h-3.5" /> {isPunching ? 'Checking GPS…' : 'Punch Out'}
                    </button>
                  </div>
                </div>

                {/* Factory Geofence Setup */}
                <div className="rounded-2xl border p-5 bg-white space-y-3" style={{ borderColor: '#e5e7eb' }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">Factory Geofence Setup (Owner)</div>
                      <div className="text-xs text-slate-500">Set factory coordinates &amp; allowed punch-in radius</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleSetFactoryLocation}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" /> Use My Location
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="col-span-2">
                      <label className="font-semibold text-slate-600 block mb-1">Factory Name</label>
                      <input
                        value={geofence.factory_name}
                        onChange={(e) => setGeofence((p) => ({ ...p, factory_name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 block mb-1">Factory Latitude</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={geofence.lat}
                        onChange={(e) => setGeofence((p) => ({ ...p, lat: Number(e.target.value) || 0 }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 block mb-1">Factory Longitude</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={geofence.lng}
                        onChange={(e) => setGeofence((p) => ({ ...p, lng: Number(e.target.value) || 0 }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 block mb-1">Allowed Radius</label>
                      <select
                        value={geofence.radius_m}
                        onChange={(e) => setGeofence((p) => ({ ...p, radius_m: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                      >
                        <option value={50}>50 meters</option>
                        <option value={100}>100 meters</option>
                        <option value={150}>150 meters (Recommended)</option>
                        <option value={250}>250 meters</option>
                        <option value={500}>500 meters</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 block mb-1">Shift Start (Late After)</label>
                      <input
                        type="time"
                        value={geofence.shift_start}
                        onChange={(e) => setGeofence((p) => ({ ...p, shift_start: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                      />
                    </div>
                  </div>

                  {/* Employee Secret PINs Directory */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-bold text-slate-800">Employee Secret PINs</div>
                    <div className="flex gap-2">
                      <input
                        value={newAttEmpName}
                        onChange={(e) => setNewAttEmpName(e.target.value)}
                        placeholder="Employee Name"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
                      />
                      <input
                        value={newAttEmpPin}
                        onChange={(e) => setNewAttEmpPin(e.target.value)}
                        placeholder="PIN (e.g. 6666)"
                        maxLength={6}
                        className="w-28 px-2.5 py-1.5 text-xs font-mono font-bold rounded-xl border border-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAttEmpName.trim() || newAttEmpPin.trim().length < 4) return;
                          if (attEmployees.some((e) => e.pin === newAttEmpPin.trim())) {
                            setAttError('PIN already assigned to another employee!');
                            return;
                          }
                          setAttEmployees((prev) => [
                            ...prev,
                            { id: `emp-${Date.now()}`, name: newAttEmpName.trim(), pin: newAttEmpPin.trim() },
                          ]);
                          setNewAttEmpName('');
                          setNewAttEmpPin('');
                          setAttError('');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                      >
                        + Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {attEmployees.map((emp) => (
                        <span
                          key={emp.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
                        >
                          {emp.name} <span className="font-mono text-indigo-600">({emp.pin})</span>
                          <button
                            type="button"
                            onClick={() => setAttEmployees((prev) => prev.filter((x) => x.id !== emp.id))}
                            className="text-rose-500 hover:text-rose-700 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Daily Attendance Register */}
              <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2 bg-slate-50" style={{ borderColor: '#f3f4f6' }}>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Daily Attendance Register</div>
                    <div className="text-xs text-slate-400">GPS-verified punch-in/out logs with distance &amp; working hours</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={attDateFilter}
                      onChange={(e) => setAttDateFilter(e.target.value)}
                      className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white"
                    />
                    {attDateFilter && (
                      <button onClick={() => setAttDateFilter('')} className="text-xs font-bold text-indigo-600">
                        All Dates
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const rows = attendanceRecords
                          .filter((a) => !attDateFilter || a.date === attDateFilter)
                          .map((a) => [a.date, a.employee_name, a.punch_in, a.punch_out || '', a.hours || '', `${a.distance_m}m`, a.status]);
                        const csv = [['Date', 'Employee', 'Punch In', 'Punch Out', 'Hours', 'Distance', 'Status'], ...rows]
                          .map((r) => r.join(','))
                          .join('\n');
                        const blob = new Blob([csv], { type: 'text/csv' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `attendance-${attDateFilter || 'all'}.csv`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Date', 'Employee', 'Punch In', 'Punch Out', 'Hours', 'GPS Distance', 'Status'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attendanceRecords.filter((a) => !attDateFilter || a.date === attDateFilter).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No attendance logs yet — punch in above to test GPS geofencing</td>
                        </tr>
                      ) : (
                        attendanceRecords
                          .filter((a) => !attDateFilter || a.date === attDateFilter)
                          .map((a) => (
                            <tr key={a.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{a.date}</td>
                              <td className="px-4 py-3 font-bold text-slate-900">{a.employee_name}</td>
                              <td className="px-4 py-3 font-mono font-bold text-emerald-700">{a.punch_in}</td>
                              <td className="px-4 py-3 font-mono text-slate-700">{a.punch_out || '—'}</td>
                              <td className="px-4 py-3 font-semibold text-indigo-600">{a.hours || 'Active'}</td>
                              <td className="px-4 py-3 text-slate-600">{a.distance_m}m</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    a.status === 'Present'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {a.status}
                                </span>
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>

        {/* ════════════════════════════════════════════════════════════════════
            MODALS
        ════════════════════════════════════════════════════════════════════ */}

        {/* Pay Modal */}
        {showPayModal && selectedWorkerForPay && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6', background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                <div className="text-sm font-bold text-white">Record Payment</div>
                <button onClick={() => setShowPayModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#eef2ff' }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center font-black text-white" style={{ background: '#6366f1' }}>
                    {selectedWorkerForPay.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{selectedWorkerForPay.name}</div>
                    <div className="text-xs text-indigo-600 font-semibold">Pending: ₹{Math.max(0, selectedWorkerForPay.pending_balance).toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Amount (₹)</label>
                  <input
                    type="number"
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Mode</label>
                  <select
                    value={payMode}
                    onChange={e => setPayMode(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <option>Cash</option>
                    <option>UPI</option>
                    <option>Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes</label>
                  <input
                    value={payNotes}
                    onChange={e => setPayNotes(e.target.value)}
                    placeholder="Optional note…"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => setShowPayModal(false)} className="flex-1 py-2.5 rounded-xl border text-sm font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button
                    onClick={async () => {
                      await fetch('/api/production/payments', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ worker_id: selectedWorkerForPay.id, amount: Number(payAmount), mode: payMode, notes: payNotes })
                      });
                      setShowPayModal(false);
                      fetchData();
                    }}
                    className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    Record Payment
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Passbook Modal */}
        {showPassbookModal && passbookWorker && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-lg rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6', background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                <div>
                  <div className="text-sm font-bold text-white">Passbook — {passbookWorker.name}</div>
                  <div className="text-xs mt-0.5" style={{ color: '#a5b4fc' }}>{passbookWorker.hindi_name} · {passbookWorker.role}</div>
                </div>
                <button onClick={() => setShowPassbookModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Lots', value: passbookWorker.lots_count, color: '#6366f1' },
                    { label: 'Gross Earned', value: `₹${passbookWorker.gross_earned.toLocaleString('en-IN')}`, color: '#8b5cf6' },
                    { label: 'Paid', value: `₹${passbookWorker.total_paid.toLocaleString('en-IN')}`, color: '#10b981' },
                  ].map((s, i) => (
                    <div key={i} className="rounded-xl p-3 text-center" style={{ background: '#f8fafc', border: '1px solid #e5e7eb' }}>
                      <div className="text-sm font-black" style={{ color: s.color }}>{s.value}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{s.label}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl overflow-hidden border" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-4 py-2.5 text-xs font-bold text-slate-700 border-b" style={{ background: '#f9fafb', borderColor: '#f3f4f6' }}>Production Lots</div>
                  <div className="max-h-64 overflow-y-auto">
                    {lots.filter(l => l.worker_name === passbookWorker.name).map((lot, i) => {
                      const st = STATUS_CONFIG[lot.status || 'verified'];
                      return (
                        <div key={i} className="flex items-center px-4 py-2.5 border-b text-xs hover:bg-slate-50" style={{ borderColor: '#f3f4f6' }}>
                          <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg mr-3" style={{ background: '#1e293b', color: '#fff' }}>#{lot.lot_no}</span>
                          <span className="font-mono text-slate-600 mr-3">{lot.code}</span>
                          <span className="text-slate-500 mr-3">{lot.date}</span>
                          <span className="font-bold mr-3">{lot.pieces} pcs</span>
                          <span className="ml-auto font-bold" style={{ color: '#10b981' }}>₹{lot.wage_earned}</span>
                          <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${st.bg} ${st.color}`}>{st.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="text-sm font-bold text-slate-700">
                    Balance Due: <span style={{ color: passbookWorker.pending_balance > 0 ? '#f59e0b' : '#10b981' }}>
                      ₹{Math.max(0, passbookWorker.pending_balance).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border" style={{ borderColor: '#e5e7eb', color: '#6b7280' }}>
                    <Printer className="w-3.5 h-3.5" />Print
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around py-1.5 px-1 shadow-lg">
          {[
            { id: 'overview', label: 'Home', icon: Gauge },
            { id: 'list', label: 'Lots', icon: List },
            { id: 'scanner', label: 'Scan', icon: Sparkles },
            { id: 'wages', label: 'Wages', icon: Wallet },
            { id: 'attendance', label: 'GPS', icon: MapPin },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as any)}
                className={`flex flex-col items-center justify-center px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
                  active ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

      </div>
    </ErpGate>
  );
}
