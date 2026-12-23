'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import ErpGate from '@/components/ErpGate';
import CameraScannerModal from '@/components/CameraScannerModal';
import { DASHBOARD_OPERATIONS } from '@/data/production/operations';
import { useAuth } from '@/context/AuthContext';
import {
  Factory, Camera, Upload, CheckCircle2, AlertCircle, Search, Filter,
  UserCheck, CreditCard, MessageSquare, Send, RotateCw, ZoomIn, ZoomOut,
  Plus, Trash2, FileSpreadsheet, Printer, RefreshCw, TrendingUp, Scale,
  Shirt, DollarSign, Bot, ExternalLink, ShieldCheck, ArrowRight, Scissors,
  Layers, LayoutGrid, List, BarChart3, ChevronRight, Sparkles, Download,
  Calendar, Eye, Check, X, Clock, Award, Video, Home, Package, Store,
  LogOut, Settings, ChevronDown, Activity, Zap, Users, TrendingDown,
  IndianRupee, Hash, Gauge, Bell, Moon, Sun, Menu, ArrowUpRight,
  Box, Truck, BookOpen, PieChart, Wallet, FileText, MapPin, Navigation, AlertTriangle, Edit3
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
  status?: 'cut_only' | 'cutting' | 'stitching' | 'verified' | 'bagged';
  split_part?: string | null;
  is_split?: boolean;
  given_qty?: number;
  received_qty?: number;
  rejection_qty?: number;
  shortage_qty?: number;
  received_date?: string;
  brand?: string;
  style_description?: string;
  fabric_no?: string;
  fabric_batch?: string;
  fabric_shrinkage?: string;
  balance_fabric_qty?: string;
  width?: string;
  roll_no?: string;
  size_ratio?: Record<string, number>;
  avg?: string;
  line_incharge?: string;
  hod?: string;
  tailor_operations?: Array<{
    op_name: string;
    rate: number;
    allocations: Array<{ worker_id: string; worker_name: string; qty: number }>;
  }>;
  tailor_names?: string[];
  tailor_total_rate?: number;
  tailor_total_wage?: number;
  tailor_scanned_at?: string;
  color_breakdown?: Array<{
    colour: string;
    width?: string;
    roll_no?: string;
    size_ratio?: Record<string, number>;
    pieces: number;
    avg?: string;
  }>;
}

interface FabricBatch {
  id: string;
  date: string;
  fabric_name: string;
  supplier: string;
  supplier_id?: string;
  unit?: 'mtr' | 'kg' | 'yards';
  purchased_mtr: number;
  gr_qty?: number;
  gr_amount?: number;
  net_purchased_mtr?: number;
  consumed_mtr: number;
  remaining_mtr: number;
  rate_per_mtr: number;
  gross_cost?: number;
  total_cost: number;
  paid_amount?: number;
  balance_due?: number;
  credit_days?: number;
  due_date?: string;
  days_overdue?: number;
  days_since_purchase?: number;
  stock_status?: 'received' | 'in_transit';
  received_date?: string;
  notes: string;
  lots_used?: Array<{ lot_no: number; contractor: string; mtr: number; date: string }>;
}

interface FabricVendor {
  id: string;
  name: string;
  phone?: string;
  location?: string;
}

interface FabricGrItem {
  id: string;
  date: string;
  fabric_id: string;
  fabric_name: string;
  supplier: string;
  gr_qty: number;
  unit: string;
  gr_amount: number;
  notes: string;
}

interface FabricPaymentItem {
  id: string;
  date: string;
  fabric_id: string;
  fabric_name: string;
  supplier: string;
  amount: number;
  mode: string;
  notes: string;
}

interface CustomProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  gsm: string;
  sizes: string;
  job_work_rate: number;
  wholesale_rate: number;
  image: string;
  notes: string;
  default_fabric_id?: string;
}

interface WorkerStat {
  id: string;
  name: string;
  hindi_name: string;
  role: string;
  phone?: string;
  tailor_count?: number;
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
  { id: 'daybook', label: 'Day Book & Parchi', icon: BookOpen, section: 'main' },
  { id: 'fabric', label: 'Fabric Stock', icon: Layers, section: 'main' },
  { id: 'warehouse', label: 'Warehouse Stock', icon: Package, section: 'main' },
  { id: 'products', label: 'Product Master', icon: Shirt, section: 'main' },
  { id: 'attendance', label: 'Attendance (GPS)', icon: MapPin, section: 'main' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, section: 'main' },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, section: 'main' },
  { id: 'audit', label: 'Backup, Audit & Trash', icon: ShieldCheck, section: 'main' },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  cut_only: { label: 'Unassigned', color: 'text-slate-600', bg: 'bg-slate-100 border border-slate-300', dot: 'bg-slate-400' },
  cutting: { label: 'Cutting', color: 'text-amber-600', bg: 'bg-amber-50 border border-amber-200', dot: 'bg-amber-400' },
  stitching: { label: 'Stitching', color: 'text-violet-600', bg: 'bg-violet-50 border border-violet-200', dot: 'bg-violet-400' },
  verified: { label: 'Verified', color: 'text-indigo-600', bg: 'bg-indigo-50 border border-indigo-200', dot: 'bg-indigo-400' },
  bagged: { label: 'Bagged', color: 'text-emerald-600', bg: 'bg-emerald-50 border border-emerald-200', dot: 'bg-emerald-400' },
};

export default function ProductionPage() {
  const { canEdit, canDelete, canPay } = useAuth();
  const [activeView, setActiveView] = useState<
    'overview' | 'list' | 'kanban' | 'scanner' | 'wages' | 'daybook' | 'fabric' | 'warehouse' | 'products' | 'attendance' | 'analytics' | 'assistant' | 'audit'
  >('overview');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [trashItems, setTrashItems] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [editFabricTarget, setEditFabricTarget] = useState<any | null>(null);
  const [editPaymentTarget, setEditPaymentTarget] = useState<any | null>(null);
  const [editLotTarget, setEditLotTarget] = useState<any | null>(null);
  const [editWorkerTarget, setEditWorkerTarget] = useState<{
    id: string;
    name: string;
    role: string;
    phone: string;
    hindi_name: string;
    tailor_count: string;
  } | null>(null);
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
    factory_name: 'Factory Unit',
    lat: 30.901,
    lng: 75.8573,
    radius_m: 150,
    shift_start: '09:30',
  });
  const [attEmployees, setAttEmployees] = useState<Array<{ id: string; name: string; pin: string }>>([]);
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
  const [toast, setToast] = useState<string | null>(null);

  // Fabric Stock, Products, Sales Ledger, Day Book & Parchi
  const [customProducts, setCustomProducts] = useState<CustomProduct[]>([]);
  const [fabrics, setFabrics] = useState<FabricBatch[]>([]);
  const [fabricPayments, setFabricPayments] = useState<FabricPaymentItem[]>([]);
  const [fabricVendors, setFabricVendors] = useState<FabricVendor[]>([]);
  const [fabricGrs, setFabricGrs] = useState<FabricGrItem[]>([]);
  const [salesLedger, setSalesLedger] = useState<any[]>([]);

  const [fabricSubTab, setFabricSubTab] = useState<'all' | 'register' | 'pending_payment' | 'in_stock' | 'in_transit' | 'gr_register'>('all');
  const [fabStockStatus, setFabStockStatus] = useState<'received' | 'in_transit'>('received');
  const [fabRegVendorFilter, setFabRegVendorFilter] = useState<string>('ALL');
  const [fabRegDateSort, setFabRegDateSort] = useState<'desc' | 'asc'>('desc');
  const [showFabricModal, setShowFabricModal] = useState(false);
  const [fabName, setFabName] = useState('');
  const [fabSupplier, setFabSupplier] = useState('');
  const [fabUnit, setFabUnit] = useState<'mtr' | 'kg' | 'yards'>('mtr');
  const [fabPurchasedMtr, setFabPurchasedMtr] = useState('');
  const [fabRatePerMtr, setFabRatePerMtr] = useState('');
  const [fabDate, setFabDate] = useState(new Date().toISOString().slice(0, 10));
  const [fabCreditDays, setFabCreditDays] = useState('30');
  const [fabNotes, setFabNotes] = useState('');
  const [isSavingFabric, setIsSavingFabric] = useState(false);
  const [payFabricTarget, setPayFabricTarget] = useState<FabricBatch | null>(null);
  const [payFabricAmount, setPayFabricAmount] = useState('');
  const [payFabricMode, setPayFabricMode] = useState('Cash');
  const [payFabricDate, setPayFabricDate] = useState(new Date().toISOString().slice(0, 10));
  const [payFabricNotes, setPayFabricNotes] = useState('');
  const [isSavingFabricPay, setIsSavingFabricPay] = useState(false);
  const [fabPayModalTab, setFabPayModalTab] = useState<'pay' | 'gr'>('pay');
  const [grQtyInput, setGrQtyInput] = useState('');
  const [grDateInput, setGrDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [grNotesInput, setGrNotesInput] = useState('');
  const [isSavingGr, setIsSavingGr] = useState(false);

  const [showAddFabVendorModal, setShowAddFabVendorModal] = useState(false);
  const [newFabVendorName, setNewFabVendorName] = useState('');
  const [newFabVendorPhone, setNewFabVendorPhone] = useState('');
  const [newFabVendorLocation, setNewFabVendorLocation] = useState('');
  const [isSavingFabVendor, setIsSavingFabVendor] = useState(false);
  const [inlineNewVendor, setInlineNewVendor] = useState(false);

  const [dayBookDate, setDayBookDate] = useState<string>('');
  const [dayBookType, setDayBookType] = useState<'ALL' | 'PAYMENTS' | 'LOTS'>('ALL');
  const [printParchi, setPrintParchi] = useState<any | null>(null);

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CustomProduct | null>(null);
  const [prodCode, setProdCode] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Gents');
  const [prodGsm, setProdGsm] = useState('270 GSM');
  const [prodSizes, setProdSizes] = useState('M / L / XL');
  const [prodJobRate, setProdJobRate] = useState('');
  const [prodWholesaleRate, setProdWholesaleRate] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodNotes, setProdNotes] = useState('');
  const [prodDefaultFabricId, setProdDefaultFabricId] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const prodImageInputRef = useRef<HTMLInputElement>(null);

  // Manual Cutting Lot Modal
  const [showManualLotModal, setShowManualLotModal] = useState(false);
  const [manLotNo, setManLotNo] = useState('');
  const [manDate, setManDate] = useState(new Date().toISOString().slice(0, 10));
  const [manBrand, setManBrand] = useState('');
  const [manCode, setManCode] = useState('');
  const [manStyleDesc, setManStyleDesc] = useState('');
  const [manFabricNo, setManFabricNo] = useState('');
  const [manFabricBatch, setManFabricBatch] = useState('');
  const [manColour, setManColour] = useState('');
  const [manWidth, setManWidth] = useState('');
  const [manRollNo, setManRollNo] = useState('');
  const [manSizeRatio, setManSizeRatio] = useState<Record<string, string>>({
    '36': '',
    '38': '',
    '40': '',
    '42': '',
    '44': '',
    '46': '',
  });
  const [manPieces, setManPieces] = useState('');
  const [manMaster, setManMaster] = useState('');
  const [manWorker, setManWorker] = useState('');
  const [manRate, setManRate] = useState('');
  const [manAvg, setManAvg] = useState('');
  const [manStatus, setManStatus] = useState<'cutting' | 'stitching' | 'verified' | 'bagged'>('cutting');
  const [isSavingManualLot, setIsSavingManualLot] = useState(false);

  // Fabric Purchase Bill AI Scanner
  const [showFabScanModal, setShowFabScanModal] = useState(false);
  const [fabScanImage, setFabScanImage] = useState('');
  const [cameraTarget, setCameraTarget] = useState<'lot' | 'fabric_bill' | 'tailor' | null>(null);

  // Operation-Wise Tailor Sheet Scanner (per Lot)
  const [tailorScanLot, setTailorScanLot] = useState<LotRow | null>(null);
  const [tailorScanImage, setTailorScanImage] = useState('');
  const [isScanningTailors, setIsScanningTailors] = useState(false);
  const [tailorScanError, setTailorScanError] = useState<string | null>(null);
  const [tailorRows, setTailorRows] = useState<Array<{
    id: string;
    raw_op_name: string;
    op_name: string;
    rate: string;
    allocations: Array<{
      id: string;
      raw_name: string;
      worker_id: string;
      worker_name: string;
      qty: string;
    }>;
  }>>([]);
  const [missingEmpNames, setMissingEmpNames] = useState<string[]>([]);
  const [showMissingEmpPopup, setShowMissingEmpPopup] = useState(false);
  const [isAssigningTailors, setIsAssigningTailors] = useState(false);
  const [creatingEmpName, setCreatingEmpName] = useState<string | null>(null);
  const [editingOpRowId, setEditingOpRowId] = useState<string | null>(null);
  const tailorFileInputRef = useRef<HTMLInputElement>(null);

  // Multi-select bulk actions across sections
  const [selectedLotNos, setSelectedLotNos] = useState<Set<string>>(new Set());
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<Set<string>>(new Set());
  const [selectedFabricIds, setSelectedFabricIds] = useState<Set<string>>(new Set());
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [isBulkWorking, setIsBulkWorking] = useState(false);

  const toggleSetValue = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, val: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return next;
    });
  };

  const handleBulkDeleteLots = async () => {
    const ids = Array.from(selectedLotNos);
    if (ids.length === 0 || isBulkWorking) return;
    if (!window.confirm(`Move ${ids.length} selected lot(s) (${ids.map((n) => `#${n}`).join(', ')}) to Trash?`)) return;
    setIsBulkWorking(true);
    try {
      const res = await fetch(`/api/production/lots?lot_nos=${encodeURIComponent(ids.join(','))}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast(`Moved ${data.deletedCount ?? ids.length} lot(s) to Trash`);
        setSelectedLotNos(new Set());
        await fetchData();
      } else {
        showToast(data.error || 'Bulk delete failed');
      }
    } finally {
      setIsBulkWorking(false);
    }
  };

  const handleBulkDeleteWorkers = async () => {
    const ids = Array.from(selectedWorkerIds);
    if (ids.length === 0 || isBulkWorking) return;
    if (!window.confirm(`Move ${ids.length} selected employee(s) / contractor(s) to Trash?`)) return;
    setIsBulkWorking(true);
    try {
      await Promise.all(ids.map((id) => fetch(`/api/production/workers?contractor_id=${encodeURIComponent(id)}`, { method: 'DELETE' })));
      showToast(`Moved ${ids.length} employee(s) to Trash`);
      setSelectedWorkerIds(new Set());
      await fetchData();
    } finally {
      setIsBulkWorking(false);
    }
  };

  const handleBulkDeleteFabrics = async () => {
    const ids = Array.from(selectedFabricIds);
    if (ids.length === 0 || isBulkWorking) return;
    if (!window.confirm(`Move ${ids.length} selected fabric batch(es) to Trash?`)) return;
    setIsBulkWorking(true);
    try {
      await Promise.all(ids.map((id) => fetch(`/api/production/fabric?id=${encodeURIComponent(id)}`, { method: 'DELETE' })));
      showToast(`Moved ${ids.length} fabric batch(es) to Trash`);
      setSelectedFabricIds(new Set());
      await fetchData();
    } finally {
      setIsBulkWorking(false);
    }
  };

  const handleBulkDeleteProducts = async () => {
    const ids = Array.from(selectedProductIds);
    if (ids.length === 0 || isBulkWorking) return;
    if (!window.confirm(`Move ${ids.length} selected product(s) to Trash?`)) return;
    setIsBulkWorking(true);
    try {
      await Promise.all(ids.map((id) => fetch(`/api/production/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' })));
      showToast(`Moved ${ids.length} product(s) to Trash`);
      setSelectedProductIds(new Set());
      await fetchData();
    } finally {
      setIsBulkWorking(false);
    }
  };
  const [isScanningFabBill, setIsScanningFabBill] = useState(false);
  const [fabScanError, setFabScanError] = useState<string | null>(null);
  const [scannedInvoice, setScannedInvoice] = useState<{
    supplier_name: string;
    supplier_phone?: string;
    supplier_location?: string;
    invoice_no: string;
    date: string;
    grand_total: number;
    items: Array<{ fabric_name: string; qty: number; unit: string; rate_per_unit: number; amount: number }>;
  } | null>(null);
  const [fabScanStatus, setFabScanStatus] = useState<'received' | 'in_transit'>('received');
  const [fabScanCreditDays, setFabScanCreditDays] = useState('30');
  const [isApprovingFabBill, setIsApprovingFabBill] = useState(false);
  const fabBillInputRef = useRef<HTMLInputElement>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'SPLIT' | 'VERIFIED' | 'STITCHING' | 'HN' | 'CH-2' | 'NF'>('ALL');
  const [groupBy, setGroupBy] = useState<'none' | 'master' | 'worker' | 'factory' | 'status'>('none');

  // Scanner (Cutting Format)
  const [registerImage, setRegisterImage] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [extractedRows, setExtractedRows] = useState<LotRow[]>([]);
  const [ocrMeta, setOcrMeta] = useState<any | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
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
      text: '🙏 Namaste! I am your Factory Production AI Assistant.\n\nI have live access to your cutting lots, tailors, and wage ledgers.\n\nAsk me anything:\n• "Show pending lots"\n• "Show today\'s production output"\n• "Show tailor wage summary"',
      time: 'Just now'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // ─── Helpers & Data Fetching ───────────────────────────────────────────────
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const getGiven = (l: LotRow) => Number(l.given_qty ?? l.pieces) || 0;
  const getReceived = (l: LotRow) =>
    Number(l.received_qty ?? (l.status === 'verified' || l.status === 'bagged' ? l.pieces : 0)) || 0;
  const getRejection = (l: LotRow) => Number(l.rejection_qty) || 0;
  const getPending = (l: LotRow) => Math.max(0, getGiven(l) - getReceived(l) - getRejection(l));

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendParchiWhatsApp = (parchi: any) => {
    const msg = [
      `*PAYMENT PARCHI*`,
      `Parchi No: ${parchi.id}`,
      `Date: ${parchi.date}`,
      `Paid To: ${parchi.worker_name}`,
      `Payment Mode: ${parchi.mode}`,
      `Amount Paid: ₹${Number(parchi.amount).toLocaleString('en-IN')}`,
      `Notes: ${parchi.notes || 'Payment voucher'}`,
    ].join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const downloadParchiPdf = async (parchi: any) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a5' });
    const w = doc.internal.pageSize.getWidth();
    doc.setFillColor(10, 14, 26);
    doc.rect(0, 0, w, 64, 'F');
    doc.setTextColor(165, 180, 252);
    doc.setFontSize(9);
    doc.text('JOB-WORK PAYMENT VOUCHER', w / 2, 24, { align: 'center' });
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('PAYMENT PARCHI', w / 2, 46, { align: 'center' });
    doc.setTextColor(71, 85, 105);
    doc.setFontSize(10);
    doc.text(`Parchi No: ${parchi.id}   |   Date: ${parchi.date}`, w / 2, 86, { align: 'center' });
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(28, 104, w - 56, 150, 8, 8, 'FD');
    const rows = [
      ['Paid To:', parchi.worker_name],
      ['Payment Mode:', parchi.mode],
      ['Particulars / Notes:', parchi.notes || 'Payment voucher'],
    ];
    let y = 132;
    rows.forEach(([k, v]) => {
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(10);
      doc.text(k, 44, y);
      doc.setTextColor(15, 23, 42);
      doc.text(String(v), w - 44, y, { align: 'right' });
      y += 26;
    });
    doc.line(44, 206, w - 44, 206);
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(12);
    doc.text('Amount Paid:', 44, 232);
    doc.setTextColor(5, 150, 105);
    doc.setFontSize(16);
    doc.text(`Rs. ${Number(parchi.amount).toLocaleString('en-IN')}`, w - 44, 232, { align: 'right' });
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.line(36, 320, 156, 320);
    doc.text('Receiver Signature', 96, 334, { align: 'center' });
    doc.line(w - 156, 320, w - 36, 320);
    doc.text('Authorized Signatory', w - 96, 334, { align: 'center' });
    doc.save(`Parchi-${parchi.id}-${String(parchi.worker_name || 'worker').replace(/\s+/g, '_')}.pdf`);
  };

  const hasLoadedOnceRef = useRef(false);

  const fetchData = async () => {
    try {
      // Only show full-page spinner on the very first load if no cached data exists
      if (!hasLoadedOnceRef.current) {
        try {
          const cached = localStorage.getItem('erp_prod_cache_v1');
          if (cached) {
            const p = JSON.parse(cached);
            if (Array.isArray(p.lots)) setLots(p.lots);
            if (Array.isArray(p.workers)) setWorkers(p.workers);
            if (Array.isArray(p.payments)) setPayments(p.payments);
            if (Array.isArray(p.fabrics)) setFabrics(p.fabrics);
            if (Array.isArray(p.customProducts)) setCustomProducts(p.customProducts);
            setLoading(false);
            hasLoadedOnceRef.current = true;
          } else {
            setLoading(true);
          }
        } catch {
          setLoading(true);
        }
      }

      // Phase 1: Critical core ERP data — unlock UI immediately once ready
      const [lotsRes, workersRes, fabRes] = await Promise.all([
        fetch('/api/production/lots').then(r => r.json()).catch(() => ({ success: false })),
        fetch('/api/production/workers').then(r => r.json()).catch(() => ({ success: false })),
        fetch('/api/production/fabric').then(r => r.json()).catch(() => ({ success: false })),
      ]);
      if (lotsRes.success) setLots(lotsRes.lots);
      if (workersRes.success) {
        setWorkers(workersRes.workers);
        setPayments(workersRes.payments || []);
      }
      if (fabRes.success) {
        setFabrics(fabRes.fabrics || []);
        setFabricPayments(fabRes.fabricPayments || []);
        setFabricVendors(fabRes.vendors || []);
        setFabricGrs(fabRes.fabricGrs || []);
      }
      hasLoadedOnceRef.current = true;
      setLoading(false);

      // Phase 2: Secondary data — load silently in background without blocking UI
      const [ratesRes, prodsRes, salesRes, odooRes] = await Promise.all([
        fetch('/api/production/rates').then(r => r.json()).catch(() => ({ success: false })),
        fetch('/api/production/products').then(r => r.json()).catch(() => ({ success: false })),
        fetch('/api/production/sales').then(r => r.json()).catch(() => ({ success: false })),
        odooProducts.length === 0
          ? fetch('/api/production/odoo-products').then(r => r.json()).catch(() => ({ success: false }))
          : Promise.resolve({ success: false }),
      ]);
      if (ratesRes.success) setRates(ratesRes.rates);
      if (prodsRes.success) setCustomProducts(prodsRes.products || []);
      if (salesRes.success) setSalesLedger(salesRes.accounting_ledger || []);
      if (odooRes.success) setOdooProducts(odooRes.products || []);

      try {
        localStorage.setItem(
          'erp_prod_cache_v1',
          JSON.stringify({
            lots: lotsRes.success ? lotsRes.lots : lots,
            workers: workersRes.success ? workersRes.workers : workers,
            payments: workersRes.success ? workersRes.payments || [] : payments,
            fabrics: fabRes.success ? fabRes.fabrics || [] : fabrics,
            customProducts: prodsRes.success ? prodsRes.products || [] : customProducts,
          })
        );
      } catch {}
    } catch (err) {
      console.error('Fetch error:', err);
      setLoading(false);
    }
  };

  const handleAddFabVendor = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nm = newFabVendorName.trim();
    if (!nm) {
      showToast('Enter fabric vendor name');
      return;
    }
    setIsSavingFabVendor(true);
    try {
      const res = await fetch('/api/production/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_vendor',
          name: nm,
          phone: newFabVendorPhone.trim(),
          location: newFabVendorLocation.trim(),
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFabSupplier(json.vendor.name);
        setShowAddFabVendorModal(false);
        setInlineNewVendor(false);
        setNewFabVendorName('');
        setNewFabVendorPhone('');
        setNewFabVendorLocation('');
        showToast(`Saved Fabric Vendor: ${json.vendor.name}`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not save vendor');
      }
    } finally {
      setIsSavingFabVendor(false);
    }
  };

  const handleSaveGr = async () => {
    if (!payFabricTarget) return;
    const qty = Math.max(0, Number(grQtyInput) || 0);
    if (qty <= 0) {
      showToast('Enter GR (Goods Return) quantity greater than 0');
      return;
    }
    setIsSavingGr(true);
    try {
      const res = await fetch('/api/production/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'gr_fabric',
          fabric_id: payFabricTarget.id,
          supplier: payFabricTarget.supplier || 'Supplier',
          gr_qty: qty,
          date: grDateInput,
          notes: grNotesInput.trim() || `GR (${qty} ${payFabricTarget.unit || 'mtr'} returned)`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setPayFabricTarget(null);
        setGrQtyInput('');
        setGrNotesInput('');
        showToast(`GR Recorded: ${qty} ${payFabricTarget.unit || 'mtr'} returned for ${payFabricTarget.fabric_name}`);
        await fetchData();
      } else {
        showToast(json.error || 'Failed to record GR');
      }
    } finally {
      setIsSavingGr(false);
    }
  };

  const handleSaveFabric = async () => {
    if (!fabName.trim() || !fabPurchasedMtr) {
      showToast('Enter fabric name and purchased quantity');
      return;
    }
    setIsSavingFabric(true);
    try {
      let supplierName = fabSupplier.trim();
      if (inlineNewVendor && newFabVendorName.trim()) {
        const vRes = await fetch('/api/production/fabric', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'add_vendor',
            name: newFabVendorName.trim(),
            phone: newFabVendorPhone.trim(),
            location: newFabVendorLocation.trim(),
          }),
        });
        const vJson = await vRes.json();
        if (vJson.success) supplierName = vJson.vendor.name;
        else if (vRes.status === 409) supplierName = newFabVendorName.trim();
      }
      const res = await fetch('/api/production/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fabric_name: fabName,
          supplier: supplierName,
          unit: fabUnit,
          purchased_mtr: Number(fabPurchasedMtr) || 0,
          rate_per_mtr: Number(fabRatePerMtr) || 0,
          date: fabDate,
          credit_days: Number(fabCreditDays) || 30,
          stock_status: fabStockStatus,
          notes: fabNotes,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setShowFabricModal(false);
        setInlineNewVendor(false);
        setNewFabVendorName('');
        setNewFabVendorPhone('');
        setNewFabVendorLocation('');
        setFabName('');
        setFabSupplier('');
        setFabUnit('mtr');
        setFabPurchasedMtr('');
        setFabRatePerMtr('');
        setFabCreditDays('30');
        setFabStockStatus('received');
        setFabNotes('');
        showToast(
          fabStockStatus === 'in_transit'
            ? `Saved ${json.fabric.fabric_name} as Ordered / In Transit!`
            : `Added ${json.fabric.purchased_mtr} ${json.fabric.unit || 'mtr'} of ${json.fabric.fabric_name} to stock!`
        );
        await fetchData();
      } else {
        showToast(json.error || 'Could not save fabric');
      }
    } finally {
      setIsSavingFabric(false);
    }
  };

  const handleMarkFabricReceived = async (fab: FabricBatch) => {
    const res = await fetch('/api/production/fabric', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: fab.id, stock_status: 'received', received_date: new Date().toISOString().slice(0, 10) }),
    });
    const json = await res.json();
    if (json.success) {
      showToast(`Marked "${fab.fabric_name}" as Received in Stock!`);
      await fetchData();
    } else {
      showToast(json.error || 'Could not update fabric status');
    }
  };

  const handleDeleteFabricPayment = async (paymentId: string) => {
    if (!window.confirm(`Delete fabric payment ${paymentId}?`)) return;
    await fetch(`/api/production/fabric?payment_id=${encodeURIComponent(paymentId)}`, { method: 'DELETE' });
    showToast(`Deleted fabric payment ${paymentId}`);
    await fetchData();
  };

  const handleDeleteFabric = async (id: string, name: string) => {
    if (!window.confirm(`Do you want to delete fabric "${name}"?`)) return;
    await fetch(`/api/production/fabric?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    showToast(`Deleted fabric ${name}`);
    await fetchData();
  };

  const handleDeleteFabricGr = async (grId: string, label: string) => {
    if (!window.confirm(`Delete GR entry ${label}?`)) return;
    await fetch(`/api/production/fabric?gr_id=${encodeURIComponent(grId)}`, { method: 'DELETE' });
    showToast(`Deleted GR entry ${grId}`);
    await fetchData();
  };

  const handleDeletePayment = async (paymentId: string) => {
    if (!window.confirm(`Delete payment ${paymentId}?`)) return;
    await fetch(`/api/production/workers?payment_id=${encodeURIComponent(paymentId)}`, { method: 'DELETE' });
    showToast(`Deleted payment ${paymentId}`);
    await fetchData();
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setProdCode('');
    setProdName('');
    setProdCategory('Gents');
    setProdGsm('270 GSM');
    setProdSizes('M / L / XL');
    setProdJobRate('');
    setProdWholesaleRate('');
    setProdImage('');
    setProdNotes('');
    setProdDefaultFabricId(fabrics[0]?.id || '');
    setShowProductModal(true);
  };

  const openEditProduct = (p: CustomProduct) => {
    setEditingProduct(p);
    setProdCode(p.code);
    setProdName(p.name);
    setProdCategory(p.category);
    setProdGsm(p.gsm);
    setProdSizes(p.sizes);
    setProdJobRate(String(p.job_work_rate));
    setProdWholesaleRate(String(p.wholesale_rate));
    setProdImage(p.image);
    setProdNotes(p.notes || '');
    setProdDefaultFabricId(p.default_fabric_id || '');
    setShowProductModal(true);
  };

  const handleProdImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) setProdImage(ev.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async () => {
    if (!prodCode.trim()) {
      showToast('Enter Design Code');
      return;
    }
    setIsSavingProduct(true);
    try {
      const payload = {
        ...(editingProduct ? { id: editingProduct.id } : {}),
        code: prodCode.trim().toUpperCase(),
        name: prodName.trim() || prodCode.trim().toUpperCase(),
        category: prodCategory,
        gsm: prodGsm,
        sizes: prodSizes,
        job_work_rate: Number(prodJobRate) || 0,
        wholesale_rate: Number(prodWholesaleRate) || 0,
        image: prodImage,
        notes: prodNotes,
        default_fabric_id: prodDefaultFabricId,
      };
      const res = await fetch('/api/production/products', {
        method: editingProduct ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setShowProductModal(false);
        showToast(editingProduct ? `Updated ${payload.code}` : `Added ${payload.code} to Product Master!`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not save product');
      }
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, code: string) => {
    if (!window.confirm(`Do you want to delete product ${code}?`)) return;
    await fetch(`/api/production/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    showToast(`Deleted ${code}`);
    await fetchData();
  };

  const openManualLotModal = () => {
    const maxLot = lots.reduce((m, l) => Math.max(m, Number(l.lot_no) || 0), 1000);
    setManLotNo(String(maxLot + 1));
    setManDate(new Date().toISOString().slice(0, 10));
    setManBrand('');
    setManCode(customProducts[0]?.code || '');
    setManStyleDesc('');
    setManFabricNo('');
    setManFabricBatch('');
    setManColour('');
    setManWidth('');
    setManRollNo('');
    setManSizeRatio({ '36': '', '38': '', '40': '', '42': '', '44': '', '46': '' });
    setManPieces('');
    setManMaster('');
    setManWorker('');
    setManRate(customProducts[0]?.job_work_rate ? String(customProducts[0].job_work_rate) : '');
    setManAvg('');
    setManStatus('cutting');
    setShowManualLotModal(true);
  };

  const handleSaveManualLot = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const ratioObj: Record<string, number> = {};
    Object.entries(manSizeRatio).forEach(([sz, val]) => {
      const n = Number(val) || 0;
      if (n > 0) ratioObj[sz] = n;
    });
    const ratioSum = Object.values(ratioObj).reduce((s, v) => s + v, 0);
    const totalQty = ratioSum > 0 ? ratioSum : (Number(manPieces) || 0);
    if (!manLotNo.trim() || !manCode.trim() || totalQty <= 0) {
      showToast('Enter S.No / Lot #, Style Name, and Cut Qty (or Size Ratio)');
      return;
    }
    const rate = Number(manRate) || 0;
    const lotNum = Number(manLotNo) || Date.now();
    const sizeLabels = Object.keys(ratioObj);
    setIsSavingManualLot(true);
    try {
      const payload = {
        lot_no: lotNum,
        challan_no: lotNum,
        date: manDate,
        brand: manBrand.trim(),
        code: manCode.trim().toUpperCase(),
        style_description: manStyleDesc.trim(),
        fabric_no: manFabricNo.trim(),
        fabric_batch: manFabricBatch.trim(),
        colour: (manColour.trim() || 'MIX').toUpperCase(),
        width: manWidth.trim(),
        roll_no: manRollNo.trim(),
        size_ratio: ratioObj,
        size: sizeLabels.length > 0 ? sizeLabels.join(' / ') : 'MIX',
        pieces: totalQty,
        given_qty: totalQty,
        received_qty: manStatus === 'verified' || manStatus === 'bagged' ? totalQty : 0,
        master: (manMaster.trim() || 'CUTTING MASTER').toUpperCase(),
        worker_name: (manWorker.trim() || 'UNASSIGNED').toUpperCase(),
        factory: (manBrand.trim() || 'MAIN').toUpperCase(),
        stitching_rate: rate,
        wage_earned: totalQty * rate,
        avg: manAvg.trim(),
        weight: 0,
        status: manStatus,
      };
      const res = await fetch('/api/production/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setShowManualLotModal(false);
        showToast(`Saved Lot #${lotNum} (${totalQty} pcs)`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not save lot');
      }
    } finally {
      setIsSavingManualLot(false);
    }
  };

  const runFabricBillScan = async (imageSrc: string) => {
    if (!imageSrc) return;
    setIsScanningFabBill(true);
    setFabScanError(null);
    try {
      const res = await fetch('/api/production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageSrc, scanType: 'fabric_invoice' }),
      });
      const json = await res.json();
      if (json.success && json.invoice) {
        setScannedInvoice(json.invoice);
      } else {
        setFabScanError(json.error || 'Could not scan purchase bill.');
      }
    } catch (err: any) {
      setFabScanError(err?.message || 'Network error while scanning bill.');
    } finally {
      setIsScanningFabBill(false);
    }
  };

  const handleFabricBillUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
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
        const compressed = ctx ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.78)) : dataUrl;
        setFabScanImage(compressed);
        runFabricBillScan(compressed);
      };
      img.onerror = () => {
        setFabScanImage(dataUrl);
        runFabricBillScan(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleApproveFabricBill = async () => {
    if (!scannedInvoice || scannedInvoice.items.length === 0) return;
    setIsApprovingFabBill(true);
    try {
      const supName = (scannedInvoice.supplier_name || '').trim();
      if (supName) {
        await fetch('/api/production/fabric', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'add_vendor',
            name: supName,
            phone: scannedInvoice.supplier_phone || '',
            location: scannedInvoice.supplier_location || '',
          }),
        }).catch(() => null);
      }

      for (const item of scannedInvoice.items) {
        const qty = Number(item.qty) || 0;
        if (qty <= 0 || !item.fabric_name.trim()) continue;
        const unitNorm = ['mtr', 'kg', 'yards'].includes(item.unit) ? item.unit : 'mtr';
        const noteExtra = item.unit === 'pcs' ? ` (${qty} pcs)` : '';
        await fetch('/api/production/fabric', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fabric_name: item.fabric_name.trim(),
            supplier: supName,
            unit: unitNorm,
            purchased_mtr: qty,
            rate_per_mtr: Number(item.rate_per_unit) || 0,
            date: scannedInvoice.date || new Date().toISOString().slice(0, 10),
            credit_days: Number(fabScanCreditDays) || 30,
            stock_status: fabScanStatus,
            notes: `Inv #${scannedInvoice.invoice_no || 'N/A'}${noteExtra}`,
          }),
        });
      }

      showToast(`Added ${scannedInvoice.items.length} item(s) from Bill #${scannedInvoice.invoice_no || ''} to Fabric Stock!`);
      setShowFabScanModal(false);
      setScannedInvoice(null);
      setFabScanImage('');
      await fetchData();
    } finally {
      setIsApprovingFabBill(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // OCR
  const runOCR = async (imageSrc: string) => {
    if (!imageSrc) {
      setOcrError('Please upload a Cutting Format sheet photo first.');
      return;
    }
    setIsScanning(true);
    setOcrSuccess(false);
    setOcrError(null);
    setCommitSuccess(false);
    try {
      const res = await fetch('/api/production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageSrc })
      });
      const data = await res.json();
      if (data.success) {
        setExtractedRows(data.data || []);
        setOcrMeta(data.sheet_meta || null);
        setOcrSuccess(true);
      } else {
        setOcrError(data.error || 'AI scan failed.');
      }
    } catch (err: any) {
      setOcrError(err?.message || 'Network error while scanning sheet.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const img = new Image();
        img.onload = () => {
          const maxDim = 1280;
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
          const compressed = ctx ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.78)) : dataUrl;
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

  const [isCommitting, setIsCommitting] = useState(false);

  const handleCommitLots = async () => {
    if (extractedRows.length === 0 || isCommitting) return;
    setIsCommitting(true);
    try {
      const res = await fetch('/api/production/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lots: extractedRows })
      });
      const data = await res.json();
      if (data.success) {
        const committedCount = data.count ?? extractedRows.length;
        showToast(`Committed ${committedCount} lot(s) to Production Lots!`);
        setExtractedRows([]);
        setOcrMeta(null);
        setOcrSuccess(false);
        setOcrError(null);
        setRegisterImage('');
        setRotation(0);
        setZoomLevel(1);
        setCommitSuccess(false);
        setActiveView('list');
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
        await fetchData();
      } else {
        showToast(data.error || 'Could not commit lots — check Lot # and try again.');
      }
    } catch (err: any) {
      console.error('Commit error:', err);
      showToast(err?.message || 'Network error while committing lots');
    } finally {
      setIsCommitting(false);
    }
  };

  // Operation-Wise Tailor Challan Scanner (strictly matched against dashboard workers & operations)
  const openTailorScanModal = (lot: LotRow) => {
    setTailorScanLot(lot);
    setTailorScanImage('');
    setTailorScanError(null);
    setShowMissingEmpPopup(false);
    setMissingEmpNames([]);
    if (Array.isArray(lot.tailor_operations) && lot.tailor_operations.length > 0) {
      setTailorRows(
        lot.tailor_operations.map((op, i) => ({
          id: `tr-exist-${i}-${Date.now()}`,
          raw_op_name: op.op_name,
          op_name: op.op_name,
          rate: String(op.rate ?? 0),
          allocations: (op.allocations || []).map((a, j) => ({
            id: `ta-exist-${i}-${j}-${Date.now()}`,
            raw_name: a.worker_name,
            worker_id: a.worker_id,
            worker_name: a.worker_name,
            qty: String(a.qty ?? 0),
          })),
        }))
      );
    } else {
      setTailorRows([]);
    }
  };

  const runTailorScan = async (imageSrc: string) => {
    if (!imageSrc) {
      setTailorScanError('Please upload or capture a tailor challan sheet first.');
      return;
    }
    setIsScanningTailors(true);
    setTailorScanError(null);
    setShowMissingEmpPopup(false);
    setMissingEmpNames([]);
    try {
      const knownOperations = DASHBOARD_OPERATIONS.map((o) => o.op_name);
      const knownWorkers = workers.map((w: any) => String(w.name || '').trim()).filter(Boolean);
      const res = await fetch('/api/line-production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageSrc,
          sheetType: 'line',
          knownOperations,
          knownWorkers,
        }),
      });
      const data = await res.json();
      if (!data.success || !data.data) {
        setTailorScanError(data.error || 'Could not extract tailor operations from sheet.');
        return;
      }

      const rawOps = Array.isArray(data.data.operations) ? data.data.operations : [];
      if (rawOps.length === 0) {
        setTailorScanError('No operation rows found on this sheet. Make sure the photo is clear and well-lit.');
        return;
      }

      const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase();
      const mappedRows = rawOps.map((op: any, i: number) => {
        const rawOpName = String(op.op_name || '').trim();
        const matchedOp = DASHBOARD_OPERATIONS.find((o) => norm(o.op_name) === norm(rawOpName));
        const rateVal =
          matchedOp !== undefined
            ? String(Number(op.rate) > 0 ? Number(op.rate) : matchedOp.default_rate)
            : String(Number(op.rate) || 0);

        const rawAllocs = Array.isArray(op.allocations) ? op.allocations : [];
        const mappedAllocs = rawAllocs
          .map((a: any, j: number) => {
            const rawName = String(a.operator_name || '').trim();
            const qty = Number(a.qty) || 0;
            if (!rawName && qty <= 0) return null;
            // Strict dashboard match ONLY — never randomly assign another worker
            const matchedWorker = workers.find(
              (w: any) => norm(String(w.name || '')) === norm(rawName)
            );
            return {
              id: `ta-${i}-${j}-${Date.now()}`,
              raw_name: rawName,
              worker_id: matchedWorker ? matchedWorker.id : '',
              worker_name: matchedWorker ? matchedWorker.name : '',
              qty: String(qty),
            };
          })
          .filter(Boolean) as Array<{ id: string; raw_name: string; worker_id: string; worker_name: string; qty: string }>;

        return {
          id: `tr-${i}-${Date.now()}`,
          raw_op_name: rawOpName,
          op_name: matchedOp ? matchedOp.op_name : '',
          rate: rateVal,
          allocations:
            mappedAllocs.length > 0
              ? mappedAllocs
              : [{ id: `ta-${i}-0-${Date.now()}`, raw_name: '', worker_id: '', worker_name: '', qty: '0' }],
        };
      });

      setTailorRows(mappedRows);
      showToast(`Extracted ${mappedRows.length} operation row(s) from tailor sheet`);
    } catch (err: any) {
      setTailorScanError(err?.message || 'Network error while scanning tailor sheet.');
    } finally {
      setIsScanningTailors(false);
    }
  };

  const handleTailorFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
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
        const compressed = ctx ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.78)) : dataUrl;
        setTailorScanImage(compressed);
        runTailorScan(compressed);
      };
      img.onerror = () => {
        setTailorScanImage(dataUrl);
        runTailorScan(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleQuickCreateTailor = async (rawName: string) => {
    const empName = rawName.trim();
    if (!empName || creatingEmpName) return;
    setCreatingEmpName(empName.toUpperCase());
    try {
      const wRes = await fetch('/api/production/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_contractor',
          name: empName,
          tailor_count: 1,
          location: 'In-House Line',
        }),
      });
      const wData = await wRes.json();
      if (!wData.success || !wData.contractor) {
        showToast(wData.error || `Failed to create employee "${empName}"`);
        return;
      }
      const created = wData.contractor;
      // Add new employee to dashboard dropdown immediately without closing the modal
      setWorkers((prev: any[]) =>
        prev.some((w: any) => w.id === created.id)
          ? prev
          : [
              ...prev,
              {
                ...created,
                total_pieces: 0,
                total_given: 0,
                total_received: 0,
                total_pending_pcs: 0,
                gross_earned: 0,
                total_paid: 0,
                pending_balance: 0,
                lots_count: 0,
              },
            ]
      );
      // Auto-select the newly created employee on every matching unmatched row in this lot
      const targetUpper = empName.toUpperCase();
      setTailorRows((prev) =>
        prev.map((r) => ({
          ...r,
          allocations: r.allocations.map((a) =>
            !a.worker_id && a.raw_name.trim().toUpperCase() === targetUpper
              ? { ...a, worker_id: created.id, worker_name: created.name }
              : a
          ),
        }))
      );
      showToast(`Created employee "${created.name}" & selected in this lot`);
    } catch (err: any) {
      showToast(err?.message || `Error creating employee "${empName}"`);
    } finally {
      setCreatingEmpName(null);
    }
  };

  const handleAssignTailors = async (createMissing: boolean) => {
    if (!tailorScanLot || isAssigningTailors) return;

    // Collect unique unmatched scanned employee names
    const missingMap = new Map<string, string>();
    for (const row of tailorRows) {
      for (const a of row.allocations) {
        const raw = a.raw_name.trim();
        if (!a.worker_id && raw && !missingMap.has(raw.toUpperCase())) {
          missingMap.set(raw.toUpperCase(), raw);
        }
      }
    }
    const missingList = Array.from(missingMap.values());

    if (missingList.length > 0 && !createMissing) {
      setMissingEmpNames(missingList);
      setShowMissingEmpPopup(true);
      return;
    }

    setIsAssigningTailors(true);
    setTailorScanError(null);
    try {
      const createdByUpper = new Map<string, { id: string; name: string }>();

      // Create ALL missing employees in a SINGLE fast bulk request (instead of sequential N round-trips)
      if (missingList.length > 0 && createMissing) {
        const wRes = await fetch('/api/production/workers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'bulk_add_contractors',
            names: missingList,
          }),
        });
        const wData = await wRes.json();
        if (wData.success && Array.isArray(wData.contractors)) {
          for (const c of wData.contractors) {
            createdByUpper.set(String(c.name || '').trim().toUpperCase(), {
              id: c.id,
              name: c.name,
            });
          }
        } else {
          throw new Error(wData.error || 'Failed to create missing employees');
        }
      }

      const payloadOps = tailorRows
        .map((row) => ({
          op_name: row.op_name || row.raw_op_name || 'UNSPECIFIED OPERATION',
          rate: Math.max(0, Number(row.rate) || 0),
          allocations: row.allocations
            .map((a) => {
              let workerId = a.worker_id;
              let workerName = a.worker_name;
              if (!workerId && a.raw_name.trim()) {
                const created = createdByUpper.get(a.raw_name.trim().toUpperCase());
                if (created) {
                  workerId = created.id;
                  workerName = created.name;
                }
              }
              const qty = Math.max(0, Number(a.qty) || 0);
              if (!workerId || !workerName || qty <= 0) return null;
              return { worker_id: workerId, worker_name: workerName, qty };
            })
            .filter(Boolean),
        }))
        .filter((op) => op.allocations.length > 0);

      if (payloadOps.length === 0) {
        const msg = 'Please select at least one dashboard employee & qty (> 0) before assigning.';
        setTailorScanError(msg);
        showToast(msg);
        return;
      }

      const res = await fetch('/api/production/lots', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_no: tailorScanLot.lot_no,
          action: 'assign_tailors',
          tailor_operations: payloadOps,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        const msg = data.error || 'Could not assign tailors to lot.';
        setTailorScanError(msg);
        showToast(msg);
        return;
      }

      // Immediately update the lot in local state & close modal — then sync in background
      if (data.lot) {
        setLots((prev) =>
          prev.map((l) => (Number(l.lot_no) === Number(data.lot.lot_no) ? { ...l, ...data.lot } : l))
        );
      }
      showToast(
        createdByUpper.size > 0
          ? `Created ${createdByUpper.size} employee(s) & assigned to Lot #${tailorScanLot.lot_no}!`
          : `Assigned scanned tailors to Lot #${tailorScanLot.lot_no}!`
      );
      setShowMissingEmpPopup(false);
      setMissingEmpNames([]);
      setTailorScanLot(null);
      fetchData();
    } catch (err: any) {
      const msg = err?.message || 'Error while assigning tailors to lot.';
      setTailorScanError(msg);
      showToast(msg);
    } finally {
      setIsAssigningTailors(false);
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
  const totalWagesEarned = useMemo(() => workers.reduce((acc, w) => acc + (Number(w.gross_earned) || 0), 0), [workers]);
  const totalSplitLotsCount = useMemo(() => lots.filter(l => l.split_part || l.is_split).length, [lots]);
  const verifiedLotsCount = useMemo(() => lots.filter(l => l.status === 'verified' || l.status === 'bagged').length, [lots]);
  const totalWagesPaid = useMemo(() => workers.reduce((acc, w) => acc + (Number(w.total_paid) || 0), 0), [workers]);
  const totalWagesPending = useMemo(() => workers.reduce((acc, w) => acc + Math.max(0, Number(w.pending_balance) || 0), 0), [workers]);

  // ─── Consolidate any legacy split rows sharing the same lot_no into 1 lot ──
  const consolidatedLots = useMemo(() => {
    const byNo = new Map<number, LotRow[]>();
    const order: number[] = [];
    for (const l of lots) {
      const no = Number(l.lot_no);
      if (!byNo.has(no)) {
        byNo.set(no, []);
        order.push(no);
      }
      byNo.get(no)!.push(l);
    }
    return order.map((no) => {
      const group = byNo.get(no)!;
      if (group.length === 1) return group[0];
      const first = group[0];
      const mergedSizes: Record<string, number> = {};
      let totalPieces = 0;
      let totalReceived = 0;
      let totalWages = 0;
      const breakdown = group.flatMap((r) => {
        if (r.size_ratio && typeof r.size_ratio === 'object') {
          Object.entries(r.size_ratio).forEach(([sz, q]) => {
            const n = Number(q) || 0;
            if (n > 0) mergedSizes[sz] = (mergedSizes[sz] || 0) + n;
          });
        }
        totalPieces += Number(r.given_qty ?? r.pieces) || 0;
        totalReceived += Number(r.received_qty ?? 0) || 0;
        totalWages += Number(r.wage_earned) || 0;
        return r.color_breakdown && r.color_breakdown.length > 0
          ? r.color_breakdown
          : [{ colour: r.colour || 'MIX', width: r.width, roll_no: r.roll_no, size_ratio: r.size_ratio, pieces: Number(r.given_qty ?? r.pieces) || 0, avg: r.avg }];
      });
      const withTailors = group.find((r) => r.tailor_operations && r.tailor_operations.length > 0);
      return {
        ...first,
        ...(withTailors
          ? {
              tailor_operations: withTailors.tailor_operations,
              tailor_names: withTailors.tailor_names,
              tailor_total_rate: withTailors.tailor_total_rate,
              tailor_total_wage: withTailors.tailor_total_wage,
            }
          : {}),
        colour: Array.from(new Set(breakdown.map((b) => b.colour).filter(Boolean))).join(', '),
        color_breakdown: breakdown,
        size_ratio: mergedSizes,
        pieces: totalPieces,
        given_qty: totalPieces,
        received_qty: totalReceived,
        wage_earned: totalWages,
        split_part: null,
        is_split: false,
      };
    });
  }, [lots]);

  // ─── Filtering ─────────────────────────────────────────────────────────────
  const filteredLots = useMemo(() => {
    return consolidatedLots.filter(l => {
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
  }, [consolidatedLots, searchQuery, activeFilter]);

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

  const totalReceivedPcs = lots.reduce((s, l) => s + getReceived(l), 0);

  // ─── Page Titles ───────────────────────────────────────────────────────────
  const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
    overview: { title: 'Production Overview', subtitle: 'Live floor dashboard — Factory Production' },
    list: { title: 'Production Lots', subtitle: `${filteredLots.length} of ${consolidatedLots.length} lots` },
    kanban: { title: 'Kanban Board', subtitle: 'Drag-view by production stage' },
    scanner: { title: 'AI Scanner Studio', subtitle: 'Scan lot register with Gemini Vision' },
    wages: { title: 'Tailor Wages & Passbooks', subtitle: `${workers.length} tailors · ₹${totalWagesPending.toLocaleString('en-IN')} pending` },
    daybook: { title: 'Day Book & Parchi', subtitle: `${payments.length} payment parchis · ${lots.length} lots` },
    fabric: { title: 'Fabric Stock & Ledger', subtitle: `${fabrics.length} fabric batches · ₹${fabrics.reduce((s, f) => s + (Number(f.total_cost) || 0), 0).toLocaleString('en-IN')} total` },
    warehouse: { title: 'Warehouse Ready Stock', subtitle: `${totalReceivedPcs.toLocaleString('en-IN')} ready pcs in warehouse` },
    products: { title: 'Product Master', subtitle: `${customProducts.length} styles configured` },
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
                <div className="text-white font-bold text-sm leading-none">LineStitch</div>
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
                  <div className="text-[10px] mt-0.5" style={{ color: '#6366f1' }}>Factory Production</div>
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
              <button
                onClick={openManualLotModal}
                className="flex items-center gap-1.5 text-xs font-bold px-2.5 sm:px-3.5 py-1.5 rounded-lg text-white transition"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add Lot</span>
                <span className="sm:hidden">Lot</span>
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
                { label: 'Total Lots', value: lots.length, icon: Hash, color: '#6366f1', bg: '#eef2ff', trend: `${lots.length} total` },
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

              {/* Bulk Action Bar (Production Lots) */}
              {selectedLotNos.size > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-indigo-200 bg-indigo-50">
                  <div className="text-xs font-bold text-indigo-900">
                    {selectedLotNos.size} lot(s) selected
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        const rows = consolidatedLots.filter((l) => selectedLotNos.has(String(l.lot_no)));
                        downloadCsv(
                          `selected-lots-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['Lot #', 'Date', 'Style', 'Colour', 'Pieces', 'Tailor', 'Rate', 'Wage', 'Status'],
                          rows.map((l) => [l.lot_no, l.date, l.code, l.colour, l.pieces, l.worker_name, l.stitching_rate, l.wage_earned, l.status || 'cutting'])
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Selected
                    </button>
                    {canDelete && (
                      <button
                        disabled={isBulkWorking}
                        onClick={handleBulkDeleteLots}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> {isBulkWorking ? 'Deleting…' : 'Delete Selected'}
                      </button>
                    )}
                    <button
                      onClick={() => setSelectedLotNos(new Set())}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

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
                          <th className="px-3 py-3 w-9">
                            <input
                              type="checkbox"
                              aria-label="Select all lots"
                              checked={groupLots.length > 0 && groupLots.every((l) => selectedLotNos.has(String(l.lot_no)))}
                              onChange={(e) => {
                                setSelectedLotNos((prev) => {
                                  const next = new Set(prev);
                                  groupLots.forEach((l) => {
                                    if (e.target.checked) next.add(String(l.lot_no));
                                    else next.delete(String(l.lot_no));
                                  });
                                  return next;
                                });
                              }}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </th>
                          {['S.No / Lot #', 'Date', 'Brand & Style', 'Colour', 'Size Ratio', 'Fabric / Roll', 'Cut Qty', 'Tailors / Ops', 'Rate', 'Wage', 'Status', 'Actions'].map(h => (
                            <th key={h} className="px-3 py-3 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {groupLots.map((lot, i) => {
                          const st = STATUS_CONFIG[lot.status || 'cutting'] || STATUS_CONFIG.cutting;
                          const ratioEntries = lot.size_ratio ? Object.entries(lot.size_ratio) : [];
                          const isSelected = selectedLotNos.has(String(lot.lot_no));
                          return (
                            <tr key={i} className={`border-t hover:bg-indigo-50/30 transition ${isSelected ? 'bg-indigo-50/50' : ''}`} style={{ borderColor: '#f3f4f6' }}>
                              <td className="px-3 py-2.5">
                                <input
                                  type="checkbox"
                                  aria-label={`Select Lot #${lot.lot_no}`}
                                  checked={isSelected}
                                  onChange={() => toggleSetValue(setSelectedLotNos, String(lot.lot_no))}
                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg" style={{ background: '#1e293b', color: '#fff' }}>#{lot.lot_no}</span>
                                  {lot.split_part && <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ background: '#f5f3ff', color: '#7c3aed' }}>{lot.split_part}</span>}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{lot.date}</td>
                              <td className="px-3 py-2.5">
                                {lot.brand && <div className="text-[10px] font-bold uppercase text-slate-400">{lot.brand}</div>}
                                <div className="font-mono font-bold" style={{ color: '#6366f1' }}>{lot.code}</div>
                                {lot.style_description && <div className="text-[10px] text-slate-500">{lot.style_description}</div>}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-slate-800">
                                {lot.color_breakdown && lot.color_breakdown.length > 1 ? (
                                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                                    {lot.color_breakdown.map((cb, idx) => (
                                      <span
                                        key={`${cb.colour}-${idx}`}
                                        className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700"
                                      >
                                        {cb.colour}: {cb.pieces}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  lot.colour || '—'
                                )}
                              </td>
                              <td className="px-3 py-2.5">
                                {ratioEntries.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {ratioEntries.map(([sz, q]) => (
                                      <span key={sz} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">
                                        {sz}:{q}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-slate-600">{lot.size}</span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">
                                <div>{lot.fabric_no || '—'}</div>
                                {(lot.fabric_batch || lot.roll_no) && (
                                  <div className="text-[10px] text-slate-400">
                                    {[lot.fabric_batch, lot.roll_no ? `Roll ${lot.roll_no}` : ''].filter(Boolean).join(' · ')}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-black text-slate-900">{lot.pieces} pcs</td>
                              <td className="px-3 py-2.5">
                                {lot.tailor_operations && lot.tailor_operations.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => openTailorScanModal(lot)}
                                    className="text-left group"
                                  >
                                    <div className="font-semibold text-slate-800 group-hover:text-emerald-700">
                                      {lot.tailor_names && lot.tailor_names.length > 0
                                        ? lot.tailor_names.length === 1
                                          ? lot.tailor_names[0]
                                          : `${lot.tailor_names[0]} +${lot.tailor_names.length - 1}`
                                        : lot.worker_name}
                                    </div>
                                    <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      {lot.tailor_operations.length} ops · {lot.tailor_names?.length || 0} tailors
                                    </span>
                                  </button>
                                ) : (
                                  <div className="font-medium text-slate-700">
                                    {lot.worker_name && !lot.worker_name.toUpperCase().includes('UNASSIGNED')
                                      ? lot.worker_name
                                      : <span className="text-slate-400 italic">Not assigned</span>}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">₹{lot.stitching_rate}</td>
                              <td className="px-3 py-2.5 font-bold" style={{ color: '#10b981' }}>₹{lot.wage_earned}</td>
                              <td className="px-3 py-2.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.color}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                  {st.label}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => openTailorScanModal(lot)}
                                    title="Scan / Edit Tailors & Operation Challan"
                                    className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold inline-flex items-center gap-1"
                                  >
                                    <Camera className="w-3 h-3" /> {lot.tailor_operations && lot.tailor_operations.length > 0 ? `Edit Tailors (${lot.tailor_names?.length || 0})` : 'Scan Tailors'}
                                  </button>
                                  <button
                                    onClick={() =>
                                      setEditLotTarget({
                                        original_lot_no: lot.lot_no,
                                        lot_no: String(lot.lot_no),
                                        date: lot.date || '',
                                        code: lot.code || '',
                                        brand: lot.brand || '',
                                        style_description: lot.style_description || '',
                                        colour: lot.colour || '',
                                        fabric_no: lot.fabric_no || '',
                                        fabric_batch: lot.fabric_batch || '',
                                        roll_no: lot.roll_no || '',
                                        avg: lot.avg || '',
                                        size: lot.size || '',
                                        worker_id: lot.worker_id || '',
                                        worker_name: lot.worker_name || '',
                                        worker_hindi: lot.worker_hindi || '',
                                        given_qty: String(lot.given_qty ?? lot.pieces ?? 0),
                                        received_qty: String(lot.received_qty ?? 0),
                                        rejection_qty: String(lot.rejection_qty ?? 0),
                                        shortage_qty: String(lot.shortage_qty ?? 0),
                                        stitching_rate: String(lot.stitching_rate ?? 0),
                                        status: lot.status || 'cutting',
                                        closure_note: (lot as any).closure_note || '',
                                        _fullLot: lot,
                                      })
                                    }
                                    title="Edit Lot / Assign Worker"
                                    className="px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold inline-flex items-center gap-1"
                                  >
                                    <Edit3 className="w-3 h-3" /> {!lot.worker_id ? 'Assign / Edit' : 'Edit'}
                                  </button>
                                  {canDelete && (
                                    <button
                                      onClick={async () => {
                                        if (!window.confirm(`Move Lot #${lot.lot_no} to Trash?`)) return;
                                        const res = await fetch(`/api/production/lots?lot_no=${encodeURIComponent(String(lot.lot_no))}`, { method: 'DELETE' });
                                        if ((await res.json()).success) {
                                          showToast(`Moved Lot #${lot.lot_no} to Trash`);
                                          fetchData();
                                        }
                                      }}
                                      title="Delete Lot"
                                      className="p-1 rounded-lg text-rose-500 hover:bg-rose-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:h-[calc(100vh-220px)]">
                {/* Left: Image Panel */}
                <div className="lg:col-span-2 rounded-2xl overflow-hidden border flex flex-col min-h-[320px]" style={{ background: '#0a0e1a', borderColor: '#1e293b' }}>
                  <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: '#1e293b' }}>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                        <Camera className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="text-xs font-bold text-white">Cutting Format Sheet</span>
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCameraTarget('lot')}
                        className="text-xs px-3 py-1.5 rounded-lg font-bold text-white flex items-center gap-1"
                        style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                      >
                        <Camera className="w-3.5 h-3.5" /> Scan with Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                        style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)' }}
                      >
                        <Upload className="w-3 h-3 inline mr-1" />Upload
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-hidden relative flex items-center justify-center p-4">
                    {registerImage ? (
                      <img
                        src={registerImage}
                        alt="Cutting Format Sheet"
                        className="w-full h-full object-contain transition-transform"
                        style={{ transform: `scale(${zoomLevel}) rotate(${rotation}deg)` }}
                      />
                    ) : (
                      <div className="w-full h-full min-h-[220px] rounded-2xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center text-center p-6 gap-3">
                        <Camera className="w-9 h-9 text-emerald-400" />
                        <div className="text-xs font-bold text-white">Scan Cutting Format Sheet</div>
                        <div className="text-[11px] text-slate-400">
                          Reads S. No., Brand, Style Name, Fabric No., Colour &amp; Size Ratio (18–48)
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setCameraTarget('lot')}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-lg active:scale-95 transition"
                            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                          >
                            <Camera className="w-3.5 h-3.5" /> Scan with Camera
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-600 text-slate-200 hover:bg-slate-800 flex items-center gap-1.5"
                          >
                            <Upload className="w-3.5 h-3.5" /> Upload Photo
                          </button>
                        </div>
                      </div>
                    )}
                    {isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(10,14,26,0.85)' }}>
                        <div className="text-center">
                          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center animate-pulse" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                            <Sparkles className="w-6 h-6 text-white" />
                          </div>
                          <div className="text-sm font-bold text-white">Gemini AI Scanning…</div>
                          <div className="text-xs text-indigo-300 mt-1">Extracting Cutting Format rows &amp; size ratios</div>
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
                <div className="lg:col-span-3 flex flex-col gap-4">
                  {/* Controls */}
                  <div className="rounded-2xl p-4 border flex flex-wrap items-center gap-3" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <button
                      onClick={() => runOCR(registerImage)}
                      disabled={isScanning || !registerImage}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white transition disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                    >
                      <Sparkles className="w-4 h-4" />
                      {isScanning ? 'Scanning…' : 'Run AI Scan'}
                    </button>
                    {ocrError && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{ocrError}</span>
                      </div>
                    )}
                    {ocrSuccess && extractedRows.length > 0 && (
                      <>
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span className="text-xs font-semibold text-emerald-700">
                            {extractedRows.length} colour rows · {extractedRows.reduce((s, r) => s + (Number(r.pieces) || 0), 0)} pcs
                          </span>
                        </div>
                        <button
                          onClick={handleCommitLots}
                          disabled={isCommitting}
                          className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white disabled:opacity-60"
                          style={{ background: '#10b981' }}
                        >
                          <Check className="w-4 h-4" />
                          {isCommitting ? 'Committing…' : commitSuccess ? 'Saved!' : 'Commit to Production Lots'}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Cutting Format Header Metadata (Editable) */}
                  {ocrMeta && (
                    <div className="rounded-2xl border p-4 bg-white grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs" style={{ borderColor: '#e5e7eb' }}>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">S. No. / Challan</span>
                        <input
                          value={ocrMeta.challan_no || ''}
                          onChange={(e) => setOcrMeta((m: any) => ({ ...m, challan_no: e.target.value }))}
                          className="w-full px-2 py-1 rounded-lg border font-mono font-bold text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Date</span>
                        <input
                          type="date"
                          value={ocrMeta.date || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setOcrMeta((m: any) => ({ ...m, date: v }));
                            setExtractedRows((prev) => prev.map((r) => ({ ...r, date: v })));
                          }}
                          className="w-full px-2 py-1 rounded-lg border text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Brand</span>
                        <input
                          value={ocrMeta.brand || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setOcrMeta((m: any) => ({ ...m, brand: v }));
                            setExtractedRows((prev) => prev.map((r) => ({ ...r, brand: v })));
                          }}
                          className="w-full px-2 py-1 rounded-lg border font-bold text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Style Name / Code</span>
                        <input
                          value={ocrMeta.style_name || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setOcrMeta((m: any) => ({ ...m, style_name: v }));
                            setExtractedRows((prev) => prev.map((r) => ({ ...r, code: v })));
                          }}
                          className="w-full px-2 py-1 rounded-lg border font-mono font-bold text-indigo-600"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Fabric No.</span>
                        <input
                          value={ocrMeta.fabric_no || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setOcrMeta((m: any) => ({ ...m, fabric_no: v }));
                            setExtractedRows((prev) => prev.map((r) => ({ ...r, fabric_no: v })));
                          }}
                          className="w-full px-2 py-1 rounded-lg border text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Fabric Batch</span>
                        <input
                          value={ocrMeta.fabric_batch || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setOcrMeta((m: any) => ({ ...m, fabric_batch: v }));
                            setExtractedRows((prev) => prev.map((r) => ({ ...r, fabric_batch: v })));
                          }}
                          className="w-full px-2 py-1 rounded-lg border text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase mb-0.5">Total Cut Pcs</span>
                        <div className="px-2 py-1 font-black text-emerald-600 text-sm">
                          {extractedRows.reduce((s, r) => s + (Number(r.pieces) || 0), 0)} pcs
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Extracted Table (Editable) */}
                  <div className="flex-1 rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6', background: '#f9fafb' }}>
                      <span className="text-xs font-bold text-slate-700">AI-Extracted Cutting Format Rows (Click any cell to edit)</span>
                      {extractedRows.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const maxNo = extractedRows.reduce((m, r) => Math.max(m, Number(r.lot_no) || 0), 0);
                            const sample = extractedRows[0];
                            setExtractedRows((prev) => [
                              ...prev,
                              {
                                ...sample,
                                temp_id: `tmp-${Date.now()}`,
                                lot_no: maxNo > 0 ? maxNo + 1 : prev.length + 1,
                                colour: '',
                                roll_no: '',
                                pieces: 0,
                                wage_earned: 0,
                                size_ratio: sample.size_ratio
                                  ? Object.fromEntries(Object.keys(sample.size_ratio).map((k) => [k, 0]))
                                  : undefined,
                              },
                            ]);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold hover:bg-indigo-100"
                        >
                          + Add Row
                        </button>
                      )}
                    </div>
                    <div className="overflow-auto max-h-[calc(100vh-420px)]">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Lot #', 'Style / Code', 'Colour', 'Width', 'Roll No', 'Size Ratio', 'Cut Qty', 'Avg', 'Rate (₹)', 'Worker', ''].map(h => (
                              <th key={h} className="px-2.5 py-2.5 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {extractedRows.length === 0 && !isScanning && (
                            <tr><td colSpan={11} className="text-center py-12 text-slate-400 text-xs">Upload a Cutting Format sheet photo to extract rows &amp; size ratios</td></tr>
                          )}
                          {extractedRows.map((row, i) => {
                            const ratioEntries = row.size_ratio ? Object.entries(row.size_ratio) : [];
                            return (
                              <tr key={i} className="border-t hover:bg-indigo-50/30 transition" style={{ borderColor: '#f3f4f6' }}>
                                <td className="px-2 py-2">
                                  <input
                                    type="number"
                                    value={row.lot_no || ''}
                                    onChange={(e) => {
                                      const v = Number(e.target.value) || 0;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, lot_no: v, challan_no: v } : r));
                                    }}
                                    className="w-16 px-2 py-1 rounded-lg border font-mono font-black text-slate-900"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    value={row.code || ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, code: v } : r));
                                    }}
                                    className="w-24 px-2 py-1 rounded-lg border font-mono font-bold text-indigo-700"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    value={row.colour || ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, colour: v } : r));
                                    }}
                                    className="w-24 px-2 py-1 rounded-lg border font-bold text-slate-900"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    value={row.width || ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, width: v } : r));
                                    }}
                                    className="w-14 px-2 py-1 rounded-lg border text-slate-600"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    value={row.roll_no || ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, roll_no: v } : r));
                                    }}
                                    className="w-14 px-2 py-1 rounded-lg border text-slate-600"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  {ratioEntries.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {ratioEntries.map(([sz, q]) => (
                                        <label key={sz} className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-mono text-[10px] font-bold">
                                          <span>{sz}:</span>
                                          <input
                                            type="number"
                                            min={0}
                                            value={q}
                                            onChange={(e) => {
                                              const nextVal = Math.max(0, Number(e.target.value) || 0);
                                              setExtractedRows(prev => prev.map((r, idx) => {
                                                if (idx !== i) return r;
                                                const nextRatio = { ...(r.size_ratio || {}), [sz]: nextVal };
                                                const nextPieces = Object.values(nextRatio).reduce((s, n) => s + (Number(n) || 0), 0);
                                                return {
                                                  ...r,
                                                  size_ratio: nextRatio,
                                                  pieces: nextPieces,
                                                  given_qty: nextPieces,
                                                  wage_earned: nextPieces * (Number(r.stitching_rate) || 0),
                                                };
                                              }));
                                            }}
                                            className="w-10 bg-white rounded px-1 text-center font-bold border border-indigo-200"
                                          />
                                        </label>
                                      ))}
                                    </div>
                                  ) : (
                                    <input
                                      value={row.size || ''}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, size: v } : r));
                                      }}
                                      className="w-24 px-2 py-1 rounded-lg border"
                                    />
                                  )}
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    type="number"
                                    min={0}
                                    value={row.pieces}
                                    onChange={(e) => {
                                      const val = Math.max(0, Number(e.target.value) || 0);
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, pieces: val, given_qty: val, wage_earned: val * (Number(r.stitching_rate) || 0) } : r));
                                    }}
                                    className="w-16 px-2 py-1 rounded-lg border font-black text-emerald-700"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    value={row.avg || ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, avg: v } : r));
                                    }}
                                    className="w-14 px-2 py-1 rounded-lg border text-slate-600"
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <input
                                    type="number"
                                    value={row.stitching_rate}
                                    onChange={(e) => {
                                      const val = Number(e.target.value) || 0;
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? { ...r, stitching_rate: val, wage_earned: val * (Number(r.pieces) || 0) } : r));
                                    }}
                                    className="w-16 px-2 py-1 rounded-lg border text-xs font-bold"
                                    style={{ borderColor: '#e5e7eb' }}
                                  />
                                </td>
                                <td className="px-2 py-2">
                                  <select
                                    value={row.worker_id || ''}
                                    onChange={(e) => {
                                      const w = workers.find((x) => x.id === e.target.value);
                                      setExtractedRows(prev => prev.map((r, idx) => idx === i ? {
                                        ...r,
                                        worker_id: e.target.value,
                                        worker_name: w ? w.name : '',
                                        worker_hindi: w ? w.hindi_name : '',
                                        status: e.target.value ? 'cutting' : 'cut_only',
                                      } : r));
                                    }}
                                    className="w-28 px-2 py-1 rounded-lg border bg-white text-xs font-medium"
                                    style={{ borderColor: '#e5e7eb' }}
                                  >
                                    <option value="">{row.worker_name ? `OCR: ${row.worker_name}` : '— Unassigned —'}</option>
                                    {workers.map((w) => (
                                      <option key={w.id} value={w.id}>{w.name}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-2 py-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setExtractedRows(prev => prev.filter((_, idx) => idx !== i))}
                                    title="Remove Row"
                                    className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg font-black"
                                  >
                                    ×
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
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

              {/* Bulk Action Bar (Workers / Tailors) */}
              {workers.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border bg-white" style={{ borderColor: selectedWorkerIds.size > 0 ? '#c7d2fe' : '#e5e7eb', background: selectedWorkerIds.size > 0 ? '#eef2ff' : '#fff' }}>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workers.length > 0 && workers.every((w) => selectedWorkerIds.has(w.id))}
                      onChange={(e) => {
                        setSelectedWorkerIds((prev) => {
                          const next = new Set(prev);
                          workers.forEach((w) => {
                            if (e.target.checked) next.add(w.id);
                            else next.delete(w.id);
                          });
                          return next;
                        });
                      }}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    {selectedWorkerIds.size > 0 ? `${selectedWorkerIds.size} employee(s) selected` : 'Select All Employees'}
                  </label>
                  {selectedWorkerIds.size > 0 && (
                    <div className="flex items-center gap-2">
                      {canDelete && (
                        <button
                          disabled={isBulkWorking}
                          onClick={handleBulkDeleteWorkers}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> {isBulkWorking ? 'Deleting…' : 'Delete Selected'}
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedWorkerIds(new Set())}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Workers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {workers.map((worker, i) => {
                  const isPending = worker.pending_balance > 0;
                  const isWSelected = selectedWorkerIds.has(worker.id);
                  return (
                    <div
                      key={i}
                      className={`rounded-2xl border p-4 flex flex-col gap-3 hover:shadow-md transition ${isWSelected ? 'ring-2 ring-indigo-400' : ''}`}
                      style={{
                        background: isWSelected ? '#eef2ff' : '#fff',
                        borderColor: '#e5e7eb',
                        borderLeft: `4px solid ${isPending ? '#f59e0b' : '#10b981'}`
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${worker.name}`}
                          checked={isWSelected}
                          onChange={() => toggleSetValue(setSelectedWorkerIds, worker.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer flex-shrink-0"
                        />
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
                        <button
                          onClick={() =>
                            setEditWorkerTarget({
                              id: worker.id,
                              name: worker.name || '',
                              role: worker.role || 'Job-Work Contractor',
                              phone: worker.phone || '',
                              hindi_name: worker.hindi_name || '',
                              tailor_count: String(worker.tailor_count ?? 1),
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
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
              VIEW: DAY BOOK & PARCHI
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'daybook' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              <div className="rounded-2xl border p-4 bg-white flex flex-wrap items-center gap-3" style={{ borderColor: '#e5e7eb' }}>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-700">Filter Date:</span>
                  <input
                    type="date"
                    value={dayBookDate}
                    onChange={(e) => setDayBookDate(e.target.value)}
                    className="px-3 py-1.5 text-xs rounded-xl border outline-none"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                  {dayBookDate && (
                    <button onClick={() => setDayBookDate('')} className="text-xs text-indigo-600 font-semibold">
                      All Dates
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5 ml-auto">
                  {(['ALL', 'PAYMENTS', 'LOTS'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setDayBookType(t)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold transition"
                      style={{
                        background: dayBookType === t ? '#6366f1' : '#f8fafc',
                        color: dayBookType === t ? '#fff' : '#64748b',
                        border: `1px solid ${dayBookType === t ? '#6366f1' : '#e5e7eb'}`,
                      }}
                    >
                      {t === 'ALL' ? 'All Entries' : t === 'PAYMENTS' ? 'Payments Only' : 'Lots Issued Only'}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const custRecd = salesLedger.filter((t: any) => Number(t.credit) > 0 && (!dayBookDate || t.date === dayBookDate));
                const totalIn = custRecd.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);
                const contOut = payments.filter((p) => !dayBookDate || p.date === dayBookDate).reduce((s, p) => s + (Number(p.amount) || 0), 0);
                const fabOut = fabricPayments.filter((p) => !dayBookDate || p.date === dayBookDate).reduce((s, p) => s + (Number(p.amount) || 0), 0);
                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-2xl border p-4 bg-white" style={{ borderColor: '#e5e7eb' }}>
                        <div className="text-xs text-slate-500">Customer Payment Received (In)</div>
                        <div className="text-xl font-black text-emerald-600 mt-1">₹{totalIn.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="rounded-2xl border p-4 bg-white" style={{ borderColor: '#e5e7eb' }}>
                        <div className="text-xs text-slate-500">Paid Out (Wages + Fabric)</div>
                        <div className="text-xl font-black text-rose-600 mt-1">₹{(contOut + fabOut).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="rounded-2xl border p-4 bg-white" style={{ borderColor: '#e5e7eb' }}>
                        <div className="text-xs text-slate-500">Net Cash Flow</div>
                        <div className="text-xl font-black text-indigo-700 mt-1">₹{(totalIn - contOut - fabOut).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                    {(dayBookType === 'ALL' || dayBookType === 'PAYMENTS') && custRecd.length > 0 && (
                      <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                        <div className="px-5 py-3 border-b flex items-center justify-between bg-emerald-50/60" style={{ borderColor: '#a7f3d0' }}>
                          <span className="text-sm font-bold text-emerald-950">Payment Received Register ({custRecd.length})</span>
                          <span className="text-xs font-black text-emerald-700">Total In: ₹{totalIn.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr style={{ background: '#f9fafb' }}>
                                {['Date', 'Party', 'Mode', 'Description', 'Amount Received'].map((h) => (
                                  <th key={h} className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {custRecd.map((t: any) => (
                                <tr key={t.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{t.date}</td>
                                  <td className="px-4 py-2.5 font-bold text-slate-900">{t.party_name}</td>
                                  <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">{t.payment_mode}</span></td>
                                  <td className="px-4 py-2.5 text-slate-600">{t.description}</td>
                                  <td className="px-4 py-2.5 font-black text-emerald-600">₹{Number(t.credit).toLocaleString('en-IN')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {(dayBookType === 'ALL' || dayBookType === 'PAYMENTS') && (
                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#f3f4f6' }}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Payment History &amp; Parchi</div>
                      <div className="text-xs text-slate-400">Click &ldquo;Print Parchi&rdquo; on any entry to print, download PDF, or send on WhatsApp</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-emerald-600">
                        Total Paid: ₹{payments
                          .filter((p) => !dayBookDate || p.date === dayBookDate)
                          .reduce((s, p) => s + (Number(p.amount) || 0), 0)
                          .toLocaleString('en-IN')}
                      </span>
                      <button
                        onClick={() =>
                          downloadCsv(
                            `payments-daybook-${new Date().toISOString().slice(0, 10)}.csv`,
                            ['Parchi #', 'Date', 'Worker / Tailor', 'Mode', 'Notes', 'Amount (₹)'],
                            payments
                              .filter((p) => !dayBookDate || p.date === dayBookDate)
                              .map((p) => [p.id, p.date, p.worker_name, p.mode, p.notes || '', p.amount])
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-50"
                        style={{ borderColor: '#e5e7eb' }}
                      >
                        <Download className="w-3 h-3" /> Export CSV
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Parchi #', 'Date', 'Paid To', 'Mode', 'Notes', 'Amount', 'Action'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments.filter((p) => !dayBookDate || p.date === dayBookDate).length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-400">No payment parchis recorded yet</td>
                          </tr>
                        ) : (
                          payments
                            .filter((p) => !dayBookDate || p.date === dayBookDate)
                            .map((p) => (
                              <tr key={p.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-mono font-bold text-slate-800">{p.id}</td>
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{p.date}</td>
                                <td className="px-4 py-3 font-bold text-slate-900">{p.worker_name}</td>
                                <td className="px-4 py-3">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">{p.mode}</span>
                                </td>
                                <td className="px-4 py-3 text-slate-600">{p.notes}</td>
                                <td className="px-4 py-3 font-black text-emerald-600">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => setPrintParchi(p)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold text-white"
                                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                                    >
                                      <Printer className="w-3 h-3" /> Print Parchi
                                    </button>
                                    {canEdit && (
                                      <button
                                        onClick={() => setEditPaymentTarget({ id: p.id, date: p.date, worker_name: p.worker_name, amount: String(p.amount), mode: p.mode || 'Cash', notes: p.notes || '' })}
                                        title="Edit Payment"
                                        className="p-1.5 rounded-xl border text-indigo-600 hover:bg-indigo-50"
                                        style={{ borderColor: '#c7d2fe' }}
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    {canDelete && (
                                      <button
                                        onClick={() => handleDeletePayment(p.id)}
                                        title="Delete Payment"
                                        className="p-1.5 rounded-xl border text-rose-500 hover:bg-rose-50"
                                        style={{ borderColor: '#fecdd3' }}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(dayBookType === 'ALL' || dayBookType === 'LOTS') && (
                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Daily Production Register (Day Book)</div>
                      <div className="text-xs text-slate-400">Chronological log of all lots cut &amp; received</div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Date', 'Lot #', 'Tailor / Worker', 'Design', 'Given', 'Received', 'Pending', 'Wage'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lots.filter((l) => !dayBookDate || l.date === dayBookDate).length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-8 text-center text-slate-400">No lots recorded for this filter</td>
                          </tr>
                        ) : (
                          lots
                            .filter((l) => !dayBookDate || l.date === dayBookDate)
                            .map((l, idx) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{l.date}</td>
                                <td className="px-4 py-2.5 font-mono font-bold">#{l.lot_no}</td>
                                <td className="px-4 py-2.5 font-bold text-slate-800">{l.worker_name}</td>
                                <td className="px-4 py-2.5 font-mono text-indigo-600">{l.code}</td>
                                <td className="px-4 py-2.5 font-bold">{getGiven(l)}</td>
                                <td className="px-4 py-2.5 font-bold text-emerald-600">{getReceived(l)}</td>
                                <td className="px-4 py-2.5 font-bold text-amber-600">{getPending(l)}</td>
                                <td className="px-4 py-2.5 font-bold text-emerald-600">₹{l.wage_earned.toLocaleString('en-IN')}</td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: FABRIC STOCK & PURCHASE REGISTER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'fabric' && (() => {
            const getFabBalance = (f: FabricBatch) =>
              Number(f.balance_due ?? ((Number(f.total_cost) || 0) - (Number(f.paid_amount) || 0)));
            const pendingPaymentFabrics = fabrics
              .filter((f) => getFabBalance(f) > 0)
              .sort((a, b) => (b.days_overdue ?? 0) - (a.days_overdue ?? 0));
            const inTransitFabrics = fabrics
              .filter((f) => f.stock_status === 'in_transit')
              .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
            const inStockFabrics = fabrics
              .filter((f) => (Number(f.remaining_mtr) || 0) > 0 && f.stock_status !== 'in_transit')
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
            const registerVendorOptions = Array.from(
              new Set([
                ...fabricVendors.map((v) => v.name.trim()),
                ...fabrics.map((f) => (f.supplier || '').trim()).filter(Boolean),
              ])
            ).sort((a, b) => a.localeCompare(b));
            const registerRows = fabrics
              .filter((f) =>
                fabRegVendorFilter === 'ALL'
                  ? true
                  : (f.supplier || '').trim().toLowerCase() === fabRegVendorFilter.trim().toLowerCase()
              )
              .sort((a, b) =>
                fabRegDateSort === 'desc'
                  ? (b.date || '').localeCompare(a.date || '')
                  : (a.date || '').localeCompare(b.date || '')
              );
            const grRows = [...fabricGrs]
              .filter((g) =>
                fabRegVendorFilter === 'ALL'
                  ? true
                  : (g.supplier || '').trim().toLowerCase() === fabRegVendorFilter.trim().toLowerCase()
              )
              .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

            return (
              <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {[
                    { label: 'Total Purchase Value', value: `₹${fabrics.reduce((s, f) => s + (Number(f.total_cost) || 0), 0).toLocaleString('en-IN')}`, color: '#6366f1' },
                    { label: 'Paid to Suppliers', value: `₹${fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0).toLocaleString('en-IN')}`, color: '#10b981' },
                    { label: 'Fabric Balance Due', value: `₹${Math.max(0, fabrics.reduce((s, f) => s + (Number(f.total_cost) || 0), 0) - fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0)).toLocaleString('en-IN')}`, color: '#f59e0b' },
                    { label: 'Active Fabric Batches', value: `${fabrics.length}`, color: '#8b5cf6' },
                  ].map((s, i) => (
                    <div key={i} className="rounded-2xl p-4 border bg-white" style={{ borderColor: '#e5e7eb' }}>
                      <div className="text-xs text-slate-500 font-medium">{s.label}</div>
                      <div className="text-xl font-black mt-1" style={{ color: s.color }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-b pb-3" style={{ borderColor: '#e5e7eb' }}>
                  {[
                    { id: 'all' as const, label: `All Batches (${fabrics.length})` },
                    { id: 'register' as const, label: 'Purchase Register' },
                    { id: 'pending_payment' as const, label: `Pending Payment (${pendingPaymentFabrics.length})` },
                    { id: 'in_stock' as const, label: `Fabric In Stock (${inStockFabrics.length})` },
                    { id: 'in_transit' as const, label: `In Transit / Pending Delivery (${inTransitFabrics.length})` },
                    { id: 'gr_register' as const, label: `GR Register (${fabricGrs.length})` },
                  ].map((tab) => {
                    const active = fabricSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setFabricSubTab(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          active ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border text-slate-600 hover:bg-slate-50'
                        }`}
                        style={!active ? { borderColor: '#e5e7eb' } : undefined}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-500">Purchase fabric rolls, track vendor bills, GR returns &amp; in-transit orders</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() =>
                        downloadCsv(
                          `fabric-stock-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['Date', 'Fabric Name', 'Supplier', 'Purchased', 'Consumed', 'Remaining', 'Rate', 'Total Cost (₹)', 'Notes'],
                          fabrics.map((f) => [f.date, f.fabric_name, f.supplier || '', f.purchased_mtr, f.consumed_mtr, f.remaining_mtr, f.rate_per_mtr, f.total_cost, f.notes || ''])
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                    <button
                      onClick={() => setShowAddFabVendorModal(true)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100"
                    >
                      <Plus className="w-4 h-4" /> Add Fabric Vendor
                    </button>
                    <button
                      onClick={() => {
                        setFabScanError(null);
                        setShowFabScanModal(true);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                      style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
                    >
                      <Sparkles className="w-4 h-4" /> Scan Bill (AI)
                    </button>
                    <button
                      onClick={() => {
                        if (!fabSupplier && fabricVendors.length > 0) setFabSupplier(fabricVendors[0].name);
                        setShowFabricModal(true);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                    >
                      <Plus className="w-4 h-4" /> Purchase Fabric
                    </button>
                  </div>
                </div>

                {fabricSubTab === 'in_transit' && (
                  <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-4 border-b bg-sky-50/70" style={{ borderColor: '#bae6fd' }}>
                      <div className="text-sm font-bold text-slate-900">Ordered / In-Transit Fabric ({inTransitFabrics.length})</div>
                      <div className="text-[11px] text-sky-800">Fabric ordered or paid for, not yet received in godown — click &ldquo;Mark Received&rdquo; when stock arrives</div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Order Date', 'Days Waiting', 'Vendor', 'Fabric Name', 'Ordered Qty', 'Bill', 'Paid', 'Balance', 'Action'].map((h) => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inTransitFabrics.length === 0 ? (
                            <tr><td colSpan={9} className="px-4 py-8 text-center text-emerald-600 font-semibold">No in-transit fabric orders pending delivery!</td></tr>
                          ) : (
                            inTransitFabrics.map((f) => {
                              const due = getFabBalance(f);
                              const daysWait = f.days_since_purchase ?? 0;
                              return (
                                <tr key={f.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{f.date}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${daysWait >= 5 ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'}`}>
                                      {daysWait} days waiting
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 font-bold text-slate-800">{f.supplier || '—'}</td>
                                  <td className="px-4 py-3 font-semibold text-slate-900">{f.fabric_name}</td>
                                  <td className="px-4 py-3 font-black text-indigo-700">{f.purchased_mtr} {f.unit || 'mtr'}</td>
                                  <td className="px-4 py-3 font-semibold">₹{(Number(f.total_cost) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3 font-semibold text-emerald-600">₹{(Number(f.paid_amount) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3 font-bold text-amber-600">₹{Math.max(0, due).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3">
                                    <button onClick={() => handleMarkFabricReceived(f)} className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700">
                                      ✓ Mark Received
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {fabricSubTab === 'register' && (
                  <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-4 border-b bg-slate-50 flex flex-wrap items-center justify-between gap-3" style={{ borderColor: '#f3f4f6' }}>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          Fabric Purchase Register {fabRegVendorFilter !== 'ALL' ? `— ${fabRegVendorFilter}` : '(All Vendors · Date-wise)'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {fabRegVendorFilter === 'ALL' ? 'Showing all vendors sorted by purchase date' : `Showing only ${fabRegVendorFilter} purchases`}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={fabRegVendorFilter}
                          onChange={(e) => setFabRegVendorFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-white text-slate-700"
                          style={{ borderColor: '#e5e7eb' }}
                        >
                          <option value="ALL">All Vendors (Date-wise)</option>
                          {registerVendorOptions.map((vName) => (
                            <option key={vName} value={vName}>{vName}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => setFabRegDateSort((s) => (s === 'desc' ? 'asc' : 'desc'))}
                          className="px-3 py-1.5 rounded-xl border text-xs font-semibold bg-white text-slate-700 hover:bg-slate-50"
                          style={{ borderColor: '#e5e7eb' }}
                        >
                          Date: {fabRegDateSort === 'desc' ? 'Newest First' : 'Oldest First'}
                        </button>
                      </div>
                    </div>
                    {selectedFabricIds.size > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-indigo-200 bg-indigo-50">
                        <span className="text-xs font-bold text-indigo-900">{selectedFabricIds.size} fabric batch(es) selected</span>
                        <div className="flex items-center gap-2">
                          {canDelete && (
                            <button
                              disabled={isBulkWorking}
                              onClick={handleBulkDeleteFabrics}
                              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> {isBulkWorking ? 'Deleting…' : 'Delete Selected'}
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedFabricIds(new Set())}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            <th className="px-3 py-2.5 w-9">
                              <input
                                type="checkbox"
                                aria-label="Select all fabric batches"
                                checked={registerRows.length > 0 && registerRows.every((f) => selectedFabricIds.has(f.id))}
                                onChange={(e) => {
                                  setSelectedFabricIds((prev) => {
                                    const next = new Set(prev);
                                    registerRows.forEach((f) => {
                                      if (e.target.checked) next.add(f.id);
                                      else next.delete(f.id);
                                    });
                                    return next;
                                  });
                                }}
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                            </th>
                            {['Date', 'Batch', 'Vendor', 'Fabric', 'Purchased', 'GR', 'Net Qty', 'Rate', 'Net Bill', 'Paid', 'Balance', 'Due Date', 'Action'].map((h) => (
                              <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {registerRows.length === 0 ? (
                            <tr><td colSpan={14} className="px-4 py-8 text-center text-slate-400">No fabric purchases found</td></tr>
                          ) : (
                            registerRows.map((f) => {
                              const due = getFabBalance(f);
                              const isFSelected = selectedFabricIds.has(f.id);
                              return (
                                <tr key={f.id} className={`hover:bg-slate-50 ${isFSelected ? 'bg-indigo-50/50' : ''}`}>
                                  <td className="px-3 py-2.5">
                                    <input
                                      type="checkbox"
                                      aria-label={`Select fabric ${f.fabric_name}`}
                                      checked={isFSelected}
                                      onChange={() => toggleSetValue(setSelectedFabricIds, f.id)}
                                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{f.date}</td>
                                  <td className="px-3 py-2.5 font-mono font-bold text-slate-800">{f.id}</td>
                                  <td className="px-3 py-2.5">
                                    <button onClick={() => setFabRegVendorFilter(f.supplier || 'Unassigned')} className="font-bold text-indigo-700 hover:underline text-left">
                                      {f.supplier || '—'}
                                    </button>
                                  </td>
                                  <td className="px-3 py-2.5 font-semibold text-slate-900">{f.fabric_name}</td>
                                  <td className="px-3 py-2.5">{f.purchased_mtr} {f.unit || 'mtr'}</td>
                                  <td className="px-3 py-2.5 text-rose-600 font-semibold">{(f.gr_qty || 0) > 0 ? `-${f.gr_qty}` : '0'}</td>
                                  <td className="px-3 py-2.5 font-bold text-slate-800">{f.net_purchased_mtr ?? f.purchased_mtr}</td>
                                  <td className="px-3 py-2.5">₹{f.rate_per_mtr}</td>
                                  <td className="px-3 py-2.5 font-bold text-slate-900">₹{(Number(f.total_cost) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-3 py-2.5 font-bold text-emerald-600">₹{(Number(f.paid_amount) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-3 py-2.5 font-black" style={{ color: due > 0 ? '#f59e0b' : '#10b981' }}>₹{Math.max(0, due).toLocaleString('en-IN')}</td>
                                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-500">{f.due_date || '—'}</td>
                                  <td className="px-3 py-2.5">
                                    <div className="flex items-center gap-1.5">
                                      {canPay && (
                                        <button
                                          onClick={() => {
                                            setPayFabricTarget(f);
                                            setFabPayModalTab('pay');
                                            setPayFabricAmount(due > 0 ? String(due) : '');
                                            setPayFabricNotes('');
                                          }}
                                          className="px-2 py-1 rounded-lg text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-700"
                                        >
                                          Pay / GR
                                        </button>
                                      )}
                                      {canEdit && (
                                        <button
                                          onClick={() =>
                                            setEditFabricTarget({
                                              id: f.id,
                                              date: f.date || '',
                                              supplier: f.supplier || '',
                                              fabric_name: f.fabric_name || '',
                                              color: (f as any).color || '',
                                              gsm: (f as any).gsm || '',
                                              purchased_mtr: String(f.purchased_mtr || 0),
                                              rate_per_mtr: String(f.rate_per_mtr || 0),
                                              notes: f.notes || '',
                                            })
                                          }
                                          title="Edit Fabric"
                                          className="p-1 rounded-lg text-indigo-600 hover:bg-indigo-50"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {canDelete && (
                                        <button onClick={() => handleDeleteFabric(f.id, f.fabric_name)} className="p-1 rounded-lg text-rose-500 hover:bg-rose-50">
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {fabricSubTab === 'pending_payment' && (
                  <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-4 border-b bg-amber-50/70 flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#fde68a' }}>
                      <div>
                        <div className="text-sm font-bold text-slate-900">Pending Fabric Payments ({pendingPaymentFabrics.length})</div>
                        <div className="text-[11px] text-amber-800">Unpaid / partially paid bills with due date &amp; overdue days</div>
                      </div>
                      <div className="text-xs font-black text-amber-700">
                        Total Pending: ₹{pendingPaymentFabrics.reduce((s, f) => s + getFabBalance(f), 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Purchase Date', 'Due Date', 'Age / Overdue', 'Vendor', 'Fabric', 'Net Bill', 'Paid', 'Pending Balance', 'Action'].map((h) => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pendingPaymentFabrics.length === 0 ? (
                            <tr><td colSpan={9} className="px-4 py-8 text-center text-emerald-600 font-semibold">All fabric vendor payments are cleared!</td></tr>
                          ) : (
                            pendingPaymentFabrics.map((f) => {
                              const due = getFabBalance(f);
                              const overdue = f.days_overdue ?? 0;
                              const age = f.days_since_purchase ?? 0;
                              return (
                                <tr key={f.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{f.date}</td>
                                  <td className="px-4 py-3 whitespace-nowrap font-bold text-slate-900">{f.due_date || '—'}</td>
                                  <td className="px-4 py-3 whitespace-nowrap">
                                    {overdue > 0 ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-700">{overdue} days overdue ({age} days)</span>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">{age} days · {Math.abs(overdue)} days left</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 font-bold text-slate-800">{f.supplier || '—'}</td>
                                  <td className="px-4 py-3 font-semibold text-slate-900">{f.fabric_name}</td>
                                  <td className="px-4 py-3 font-semibold">₹{(Number(f.total_cost) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3 font-semibold text-emerald-600">₹{(Number(f.paid_amount) || 0).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3 font-black text-amber-600">₹{due.toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3">
                                    {canPay && (
                                      <button
                                        onClick={() => {
                                          setPayFabricTarget(f);
                                          setFabPayModalTab('pay');
                                          setPayFabricAmount(String(due));
                                          setPayFabricNotes('');
                                        }}
                                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white"
                                        style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
                                      >
                                        Pay Now
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {fabricSubTab === 'in_stock' && (
                  <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-4 border-b bg-emerald-50/60 flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#a7f3d0' }}>
                      <div>
                        <div className="text-sm font-bold text-slate-900">Fabric In Stock — Unused Purchased Fabric ({inStockFabrics.length})</div>
                        <div className="text-[11px] text-emerald-800">Shows only purchased fabric received in godown with unused stock remaining</div>
                      </div>
                      <div className="text-xs font-black text-emerald-700">
                        Total Unused Qty: {inStockFabrics.reduce((s, f) => s + (Number(f.remaining_mtr) || 0), 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Date', 'Batch', 'Fabric Name', 'Vendor', 'Purchased', 'GR', 'Consumed', 'Unused In Stock', 'Rate', 'Stock Value', 'Payment Status'].map((h) => (
                              <th key={h} className="px-3 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {inStockFabrics.length === 0 ? (
                            <tr><td colSpan={11} className="px-4 py-8 text-center text-slate-400">No unused fabric currently in stock</td></tr>
                          ) : (
                            inStockFabrics.map((f) => {
                              const due = getFabBalance(f);
                              const isPaid = due <= 0;
                              const u = f.unit || 'mtr';
                              const stockVal = Math.round((Number(f.remaining_mtr) || 0) * (Number(f.rate_per_mtr) || 0));
                              return (
                                <tr key={f.id} className="hover:bg-slate-50">
                                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{f.date}</td>
                                  <td className="px-3 py-2.5 font-mono font-bold text-slate-800">{f.id}</td>
                                  <td className="px-3 py-2.5 font-bold text-slate-900">{f.fabric_name}</td>
                                  <td className="px-3 py-2.5 text-slate-700">{f.supplier || '—'}</td>
                                  <td className="px-3 py-2.5">{f.purchased_mtr} {u}</td>
                                  <td className="px-3 py-2.5 text-rose-600">{(f.gr_qty || 0) > 0 ? `-${f.gr_qty}` : '0'}</td>
                                  <td className="px-3 py-2.5 text-amber-600 font-semibold">{f.consumed_mtr} {u}</td>
                                  <td className="px-3 py-2.5 font-black text-emerald-700">{f.remaining_mtr} {u}</td>
                                  <td className="px-3 py-2.5">₹{f.rate_per_mtr}/{u}</td>
                                  <td className="px-3 py-2.5 font-bold text-slate-900">₹{stockVal.toLocaleString('en-IN')}</td>
                                  <td className="px-3 py-2.5">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                      {isPaid ? 'Paid' : `Unpaid (₹${due.toLocaleString('en-IN')})`}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {fabricSubTab === 'gr_register' && (
                  <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="px-5 py-4 border-b bg-rose-50/60 flex flex-wrap items-center justify-between gap-3" style={{ borderColor: '#fecdd3' }}>
                      <div>
                        <div className="text-sm font-bold text-slate-900">Fabric GR Register — Goods Return ({grRows.length})</div>
                        <div className="text-[11px] text-rose-700">Only fabric returned (GR) to suppliers</div>
                      </div>
                      <span className="text-xs font-black text-rose-700">
                        Total GR: {grRows.reduce((s, g) => s + (Number(g.gr_qty) || 0), 0).toLocaleString('en-IN')} · ₹{grRows.reduce((s, g) => s + (Number(g.gr_amount) || 0), 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['GR #', 'Date', 'Vendor', 'Fabric Name', 'Batch ID', 'GR Qty', 'GR Amount', 'Notes', 'Action'].map((h) => (
                              <th key={h} className="px-4 py-2.5 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {grRows.length === 0 ? (
                            <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">No GR (Goods Return) entries recorded yet</td></tr>
                          ) : (
                            grRows.map((g) => (
                              <tr key={g.id} className="hover:bg-slate-50">
                                <td className="px-4 py-3 font-mono font-bold text-slate-800">{g.id}</td>
                                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{g.date}</td>
                                <td className="px-4 py-3 font-bold text-slate-800">{g.supplier || '—'}</td>
                                <td className="px-4 py-3 font-semibold text-slate-900">{g.fabric_name}</td>
                                <td className="px-4 py-3 font-mono text-slate-500">{g.fabric_id}</td>
                                <td className="px-4 py-3 font-black text-rose-600">-{g.gr_qty} {g.unit || 'mtr'}</td>
                                <td className="px-4 py-3 font-bold text-rose-700">₹{(Number(g.gr_amount) || 0).toLocaleString('en-IN')}</td>
                                <td className="px-4 py-3 text-slate-600">{g.notes}</td>
                                <td className="px-4 py-3">
                                  {canDelete && (
                                    <button onClick={() => handleDeleteFabricGr(g.id, `${g.fabric_name} (${g.gr_qty})`)} className="p-1.5 rounded-xl border text-rose-500 hover:bg-rose-50" style={{ borderColor: '#fecdd3' }}>
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {fabricSubTab === 'all' && (
                  <>
                    {fabrics.length === 0 ? (
                      <div className="rounded-2xl border p-12 bg-white text-center space-y-3" style={{ borderColor: '#e5e7eb' }}>
                        <Layers className="w-10 h-10 text-indigo-400 mx-auto" />
                        <div className="text-sm font-bold text-slate-900">No Fabric Stock Added Yet</div>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">Add a fabric purchase (received in godown or ordered/in-transit) to track bills, vendor payments, GR returns, and remaining stock.</p>
                        <button onClick={() => setShowFabricModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                          <Plus className="w-4 h-4" /> Add First Fabric Purchase
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {fabrics.map((f) => {
                          const u = f.unit || 'mtr';
                          const pctLeft = f.purchased_mtr > 0 ? Math.round((f.remaining_mtr / f.purchased_mtr) * 100) : 0;
                          const paid = Number(f.paid_amount) || 0;
                          const due = (Number(f.total_cost) || 0) - paid;
                          return (
                            <div key={f.id} className="rounded-2xl border p-5 bg-white space-y-3" style={{ borderColor: '#e5e7eb', borderLeft: `4px solid ${f.remaining_mtr > 0 ? '#10b981' : '#f59e0b'}` }}>
                              <div className="flex items-start justify-between">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">{f.id}</span>
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">{u}</span>
                                    <span className="text-xs text-slate-400">{f.date}</span>
                                  </div>
                                  <div className="text-base font-black text-slate-900 mt-1">{f.fabric_name}</div>
                                  {f.supplier && <div className="text-xs text-slate-500">Supplier: {f.supplier}</div>}
                                </div>
                                <div className="text-right">
                                  <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {f.remaining_mtr.toLocaleString('en-IN')} {u} in stock
                                  </span>
                                  {f.rate_per_mtr > 0 && <div className="text-[11px] text-slate-400 mt-1">₹{f.rate_per_mtr}/{u}</div>}
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between text-xs text-slate-600 mb-1">
                                  <span>Purchased: <b>{f.purchased_mtr.toLocaleString('en-IN')} {u}</b> · Consumed: <b className="text-amber-600">{f.consumed_mtr.toLocaleString('en-IN')} {u}</b></span>
                                  <span className="font-bold text-emerald-600">{pctLeft}% left</span>
                                </div>
                                <div className="h-2 rounded-full overflow-hidden bg-slate-100">
                                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pctLeft}%` }} />
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-xl py-1.5 bg-slate-50">
                                  <div className="text-xs font-black text-indigo-600">₹{(Number(f.total_cost) || 0).toLocaleString('en-IN')}</div>
                                  <div className="text-[10px] text-slate-400">Bill</div>
                                </div>
                                <div className="rounded-xl py-1.5 bg-slate-50">
                                  <div className="text-xs font-black text-emerald-600">₹{paid.toLocaleString('en-IN')}</div>
                                  <div className="text-[10px] text-slate-400">Paid</div>
                                </div>
                                <div className="rounded-xl py-1.5 bg-slate-50">
                                  <div className="text-xs font-black" style={{ color: due > 0 ? '#f59e0b' : '#10b981' }}>₹{Math.abs(due).toLocaleString('en-IN')}</div>
                                  <div className="text-[10px] text-slate-400">{due < 0 ? 'Advance' : 'Due'}</div>
                                </div>
                              </div>
                              <div className="flex items-center justify-between pt-1 gap-2">
                                {canPay && (
                                  <button
                                    onClick={() => {
                                      setPayFabricTarget(f);
                                      setFabPayModalTab('pay');
                                      setPayFabricAmount(due > 0 ? String(due) : '');
                                      setPayFabricNotes('');
                                    }}
                                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white"
                                    style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
                                  >
                                    <CreditCard className="w-3 h-3 inline mr-1" /> Pay / GR
                                  </button>
                                )}
                                {canDelete && (
                                  <button onClick={() => handleDeleteFabric(f.id, f.fabric_name)} className="ml-auto text-[11px] font-semibold text-rose-500 hover:text-rose-700 flex items-center gap-1">
                                    <Trash2 className="w-3 h-3" /> Delete Batch
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                      <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#f3f4f6' }}>
                        <div>
                          <div className="text-sm font-bold text-slate-900">Fabric Supplier Payment History</div>
                          <div className="text-xs text-slate-400">All payments made to fabric mills / suppliers</div>
                        </div>
                        <span className="text-xs font-bold text-emerald-600">
                          Total Paid: ₹{fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr style={{ background: '#f9fafb' }}>
                              {['Payment #', 'Date', 'Fabric', 'Supplier', 'Mode', 'Notes', 'Amount', 'Action'].map((h) => (
                                <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {fabricPayments.length === 0 ? (
                              <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No fabric payments recorded yet</td></tr>
                            ) : (
                              fabricPayments.map((p) => (
                                <tr key={p.id} className="hover:bg-slate-50">
                                  <td className="px-4 py-3 font-mono font-bold text-slate-800">{p.id}</td>
                                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{p.date}</td>
                                  <td className="px-4 py-3 font-bold text-slate-900">{p.fabric_name}</td>
                                  <td className="px-4 py-3 text-slate-700">{p.supplier || '—'}</td>
                                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700">{p.mode}</span></td>
                                  <td className="px-4 py-3 text-slate-600">{p.notes}</td>
                                  <td className="px-4 py-3 font-black text-emerald-600">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                                  <td className="px-4 py-3">
                                    {canDelete && (
                                      <button onClick={() => handleDeleteFabricPayment(p.id)} className="p-1.5 rounded-xl border text-rose-500 hover:bg-rose-50" style={{ borderColor: '#fecdd3' }}>
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: WAREHOUSE READY STOCK
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'warehouse' && (() => {
            const readyLots = lots.filter((l) => getReceived(l) > 0);
            const packedPcs = readyLots.filter((l) => l.status === 'bagged').reduce((s, l) => s + getReceived(l), 0);
            const checkingPcs = Math.max(0, totalReceivedPcs - packedPcs);
            const styleMap: Record<string, { code: string; sizes: Set<string>; received: number; packed: number; checking: number; rejection: number; lotsCount: number; lastRecDate: string }> = {};
            readyLots.forEach((l) => {
              const k = (l.code || 'GENERAL').toUpperCase();
              if (!styleMap[k]) {
                styleMap[k] = { code: k, sizes: new Set(), received: 0, packed: 0, checking: 0, rejection: 0, lotsCount: 0, lastRecDate: '' };
              }
              const recd = getReceived(l);
              styleMap[k].sizes.add(l.size || 'MIX');
              styleMap[k].received += recd;
              if (l.status === 'bagged') styleMap[k].packed += recd;
              else styleMap[k].checking += recd;
              styleMap[k].rejection += getRejection(l);
              styleMap[k].lotsCount += 1;
              const d = l.received_date || l.date || '';
              if (d && d > styleMap[k].lastRecDate) styleMap[k].lastRecDate = d;
            });
            const styleRows = Object.values(styleMap).sort((a, b) => b.received - a.received);

            return (
              <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Ready in Warehouse', value: `${totalReceivedPcs.toLocaleString('en-IN')} pcs`, color: '#10b981' },
                    { label: 'Packed / Dispatch Ready', value: `${packedPcs.toLocaleString('en-IN')} pcs`, color: '#6366f1' },
                    { label: 'In Checking / Finishing', value: `${checkingPcs.toLocaleString('en-IN')} pcs`, color: '#f59e0b' },
                    { label: 'Active Design Styles', value: `${styleRows.length}`, color: '#8b5cf6' },
                  ].map((k, idx) => (
                    <div key={idx} className="rounded-2xl bg-white border p-4" style={{ borderColor: '#e5e7eb' }}>
                      <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                      <div className="text-xl font-black mt-1" style={{ color: k.color }}>{k.value}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2 bg-slate-50" style={{ borderColor: '#f3f4f6' }}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Warehouse Stock by Design Style</div>
                      <div className="text-xs text-slate-400">Ready garments verified / bagged and stored in warehouse</div>
                    </div>
                    <button
                      onClick={() =>
                        downloadCsv(
                          `warehouse-stock-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['Design Code', 'Sizes', 'Lots', 'Total Ready Pcs', 'Packed Pcs', 'In Checking Pcs', 'Rejection Pcs', 'Last Received'],
                          styleRows.map((r) => [r.code, Array.from(r.sizes).join(' / '), r.lotsCount, r.received, r.packed, r.checking, r.rejection, r.lastRecDate || '-'])
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Design Code', 'Sizes', 'Lots', 'Total Ready', 'Packed', 'In Checking', 'Rejection', 'Last Recd Date'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {styleRows.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                              No garments in warehouse yet. Verify or mark lots as Bagged to see warehouse stock here.
                            </td>
                          </tr>
                        ) : (
                          styleRows.map((r) => (
                            <tr key={r.code} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-mono font-bold text-indigo-600">{r.code}</td>
                              <td className="px-4 py-3 text-slate-600">{Array.from(r.sizes).join(', ')}</td>
                              <td className="px-4 py-3 font-semibold text-slate-700">{r.lotsCount}</td>
                              <td className="px-4 py-3 font-black text-emerald-600">{r.received.toLocaleString('en-IN')} pcs</td>
                              <td className="px-4 py-3 font-bold text-indigo-600">{r.packed.toLocaleString('en-IN')} pcs</td>
                              <td className="px-4 py-3 font-bold text-amber-600">{r.checking.toLocaleString('en-IN')} pcs</td>
                              <td className="px-4 py-3 text-rose-500 font-semibold">{r.rejection}</td>
                              <td className="px-4 py-3 text-slate-500">{r.lastRecDate || '—'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b bg-slate-50" style={{ borderColor: '#f3f4f6' }}>
                    <div className="text-sm font-bold text-slate-900">Lot-Wise Ready Stock Register</div>
                    <div className="text-xs text-slate-400">Mark verified lots as Packed / Bagged when ready for dispatch</div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Lot #', 'Date', 'Design Code', 'Size', 'Tailor', 'Ready Pcs', 'Stage', 'Action'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {readyLots.length === 0 ? (
                          <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No ready lots yet</td></tr>
                        ) : (
                          readyLots.map((lot) => {
                            const st = STATUS_CONFIG[lot.status || 'stitching'];
                            return (
                              <tr key={lot.lot_no} className="hover:bg-slate-50">
                                <td className="px-4 py-2.5 font-mono font-bold text-slate-900">#{lot.lot_no}</td>
                                <td className="px-4 py-2.5 text-slate-500">{lot.received_date || lot.date}</td>
                                <td className="px-4 py-2.5 font-mono font-bold text-indigo-600">{lot.code}</td>
                                <td className="px-4 py-2.5 text-slate-600">{lot.size}</td>
                                <td className="px-4 py-2.5 font-semibold text-slate-800">{lot.worker_name}</td>
                                <td className="px-4 py-2.5 font-black text-emerald-600">{getReceived(lot).toLocaleString('en-IN')} pcs</td>
                                <td className="px-4 py-2.5">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.color}`}>
                                    {st.label}
                                  </span>
                                </td>
                                <td className="px-4 py-2.5">
                                  {lot.status !== 'bagged' ? (
                                    <button
                                      onClick={async () => {
                                        const res = await fetch('/api/production/lots', {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ original_lot_no: lot.lot_no, status: 'bagged' }),
                                        });
                                        if ((await res.json()).success) {
                                          showToast(`Lot #${lot.lot_no} marked as Packed in Warehouse!`);
                                          await fetchData();
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                                    >
                                      Mark Packed
                                    </button>
                                  ) : (
                                    <span className="text-[10px] font-bold text-emerald-600">Packed ✓</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: PRODUCT MASTER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'products' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 w-full sm:w-auto sm:min-w-60 sm:max-w-md">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search design code, product name, category…"
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border outline-none bg-white"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `product-master-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Design Code', 'Product Name', 'Category', 'Fabric/GSM', 'Sizes', 'Job-Work Rate (₹)', 'Wholesale Rate (₹)', 'Notes'],
                        customProducts.map((p) => [p.code, p.name, p.category, p.gsm, p.sizes, p.job_work_rate, p.wholesale_rate, p.notes || ''])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <button
                    onClick={() => setShowFabricModal(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                  >
                    <Layers className="w-4 h-4" /> Create Fabric
                  </button>
                  <button
                    onClick={openAddProduct}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    <Plus className="w-4 h-4" /> Add New Product
                  </button>
                </div>
              </div>

              {customProducts.length === 0 ? (
                <div className="rounded-2xl border p-12 bg-white text-center space-y-3" style={{ borderColor: '#e5e7eb' }}>
                  <Shirt className="w-10 h-10 text-indigo-400 mx-auto" />
                  <div className="text-sm font-bold text-slate-900">No Products Added Yet</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Add your own garment styles, job-work rates, wholesale rates, and photos.</p>
                  <button onClick={openAddProduct} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Plus className="w-4 h-4" /> Add Your First Product
                  </button>
                </div>
              ) : (
                <>
                  {/* Bulk Action Bar (Products) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border" style={{ borderColor: selectedProductIds.size > 0 ? '#c7d2fe' : '#e5e7eb', background: selectedProductIds.size > 0 ? '#eef2ff' : '#fff' }}>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customProducts.length > 0 && customProducts.every((p) => selectedProductIds.has(p.id))}
                        onChange={(e) => {
                          setSelectedProductIds(e.target.checked ? new Set(customProducts.map((p) => p.id)) : new Set());
                        }}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      {selectedProductIds.size > 0 ? `${selectedProductIds.size} product(s) selected` : 'Select All Products'}
                    </label>
                    {selectedProductIds.size > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => {
                            const rows = customProducts.filter((p) => selectedProductIds.has(p.id));
                            downloadCsv(
                              `selected-products-${new Date().toISOString().slice(0, 10)}.csv`,
                              ['Design Code', 'Product Name', 'Category', 'Fabric/GSM', 'Sizes', 'Job-Work Rate (₹)', 'Wholesale Rate (₹)', 'Notes'],
                              rows.map((p) => [p.code, p.name, p.category, p.gsm, p.sizes, p.job_work_rate, p.wholesale_rate, p.notes || ''])
                            );
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> Export Selected
                        </button>
                        {canDelete && (
                          <button
                            disabled={isBulkWorking}
                            onClick={handleBulkDeleteProducts}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> {isBulkWorking ? 'Deleting…' : 'Delete Selected'}
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedProductIds(new Set())}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {customProducts
                    .filter(
                      (p) =>
                        !prodSearch ||
                        p.code.toLowerCase().includes(prodSearch.toLowerCase()) ||
                        p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
                        p.category.toLowerCase().includes(prodSearch.toLowerCase())
                    )
                    .map((p) => {
                      const isPSelected = selectedProductIds.has(p.id);
                      return (
                      <div key={p.id} className={`rounded-2xl border overflow-hidden bg-white flex flex-col hover:shadow-lg transition ${isPSelected ? 'ring-2 ring-indigo-500' : ''}`} style={{ borderColor: '#e5e7eb' }}>
                        <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden flex items-center justify-center">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover object-top" />
                          ) : (
                            <Shirt className="w-12 h-12 text-slate-300" />
                          )}
                          <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 text-white">
                            {p.category} · {p.gsm}
                          </span>
                          <input
                            type="checkbox"
                            aria-label={`Select ${p.name}`}
                            checked={isPSelected}
                            onChange={() => toggleSetValue(setSelectedProductIds, p.id)}
                            className="absolute top-2.5 right-2.5 w-4 h-4 rounded border-white text-indigo-600 focus:ring-indigo-500 cursor-pointer shadow"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col gap-2">
                          <div>
                            <div className="font-mono text-xs font-bold text-indigo-600">{p.code}</div>
                            <div className="font-bold text-sm text-slate-900 mt-0.5">{p.name}</div>
                            <div className="text-[11px] text-slate-400">Sizes: {p.sizes}</div>
                          </div>
                          {p.notes && <p className="text-[11px] text-slate-500 line-clamp-2">{p.notes}</p>}
                          <div className="grid grid-cols-2 gap-2 mt-auto pt-2">
                            <div className="rounded-xl p-2 bg-amber-50 text-center">
                              <div className="text-xs font-black text-amber-700">₹{p.job_work_rate}/pc</div>
                              <div className="text-[10px] text-amber-600">Job-Work Rate</div>
                            </div>
                            <div className="rounded-xl p-2 bg-emerald-50 text-center">
                              <div className="text-xs font-black text-emerald-700">₹{p.wholesale_rate}/pc</div>
                              <div className="text-[10px] text-emerald-600">Wholesale Rate</div>
                            </div>
                          </div>
                          {(canEdit || canDelete) && (
                            <div className="flex gap-2 pt-2">
                              {canEdit && (
                                <button
                                  onClick={() => openEditProduct(p)}
                                  className="flex-1 py-1.5 rounded-xl border text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1"
                                  style={{ borderColor: '#e5e7eb' }}
                                >
                                  <Edit3 className="w-3 h-3" /> Edit
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteProduct(p.id, p.code)}
                                  className="px-3 py-1.5 rounded-xl border text-xs font-semibold text-rose-600 hover:bg-rose-50"
                                  style={{ borderColor: '#fecdd3' }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </>
              )}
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
            <div className="px-3 sm:px-6 pb-24 lg:pb-6 pt-4 flex flex-col lg:flex-row gap-4 lg:gap-5 lg:h-[calc(100vh-200px)]">
              {/* Chat Panel */}
              <div className="flex-1 min-h-[420px] flex flex-col rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-3.5 border-b flex items-center gap-3" style={{ borderColor: '#f3f4f6', background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Factory AI Assistant</div>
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
                      placeholder="Ask: Show pending lots or total wages"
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
              <div className="w-full lg:w-64 flex-shrink-0 flex flex-col gap-4">
                <div className="rounded-2xl border p-4" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold text-slate-900 mb-3">Quick Queries</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                    {[
                      'Show pending lots',
                      'Show all verified lots',
                      'Who are the top 5 tailors?',
                      'Total pending wages',
                      'Show today\'s production output',
                      'Which lots are stitching stage?',
                      'Split lot details',
                      'Show fabric stock summary',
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
              VIEW: BACKUP, AUDIT LOG & TRASH RESTORE
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'audit' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border bg-white p-5 flex items-center justify-between gap-3" style={{ borderColor: '#e5e7eb' }}>
                  <div>
                    <div className="text-sm font-black text-slate-900">Download Full JSON Backup</div>
                    <div className="text-xs text-slate-500 mt-0.5">Export all Lots, Fabric, Workers, Payments, Products &amp; Sales.</div>
                  </div>
                  <button
                    onClick={async () => {
                      const res = await fetch('/api/production/backup');
                      const json = await res.json();
                      if (json.success) {
                        const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `hosycl2-backup-${new Date().toISOString().slice(0, 10)}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                        showToast('Backup downloaded!');
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                </div>

                <div className="rounded-2xl border bg-white p-5 flex items-center justify-between gap-3" style={{ borderColor: '#e5e7eb' }}>
                  <div>
                    <div className="text-sm font-black text-slate-900">Restore from Backup JSON</div>
                    <div className="text-xs text-slate-500 mt-0.5">Upload a previously downloaded backup file to restore data.</div>
                  </div>
                  <label className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" /> Restore
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (!window.confirm('Restore data from this backup file?')) return;
                        const text = await file.text();
                        const parsed = JSON.parse(text);
                        const res = await fetch('/api/production/backup', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(parsed),
                        });
                        const json = await res.json();
                        if (json.success) {
                          showToast(`Restored ${json.restoredCount} tables from backup!`);
                          window.location.reload();
                        } else {
                          showToast(json.error || 'Restore failed');
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-4 py-3 border-b bg-slate-50 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">Trash &amp; Soft-Deleted Items ({trashItems.length})</span>
                  <button
                    onClick={async () => {
                      setAuditLoading(true);
                      try {
                        const res = await fetch('/api/production/audit');
                        const json = await res.json();
                        if (json.success) {
                          setAuditLogs(json.logs || []);
                          setTrashItems(json.trash || []);
                        }
                      } finally {
                        setAuditLoading(false);
                      }
                    }}
                    className="px-3 py-1 rounded-lg border bg-white text-xs font-bold text-slate-700 flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${auditLoading ? 'animate-spin' : ''}`} /> Refresh
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                        <th className="px-4 py-2.5 text-left">Deleted At</th>
                        <th className="px-4 py-2.5 text-left">Type</th>
                        <th className="px-4 py-2.5 text-left">Item</th>
                        <th className="px-4 py-2.5 text-left">Deleted By</th>
                        <th className="px-4 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trashItems.map((t) => (
                        <tr key={t.trash_id}>
                          <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{String(t.deleted_at || '').slice(0, 16).replace('T', ' ')}</td>
                          <td className="px-4 py-2.5 font-bold uppercase text-[10px] text-indigo-700">{t.entity_type}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{t.label}</td>
                          <td className="px-4 py-2.5 text-slate-600">{t.deleted_by}</td>
                          <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              onClick={async () => {
                                const res = await fetch('/api/production/audit', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ action: 'restore', trash_id: t.trash_id }),
                                });
                                const json = await res.json();
                                if (json.success) {
                                  showToast(`Restored ${t.label}`);
                                  setTrashItems((p) => p.filter((x) => x.trash_id !== t.trash_id));
                                  window.location.reload();
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                            >
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))}
                      {trashItems.length === 0 && (
                        <tr><td colSpan={5} className="p-6 text-center text-slate-400">Trash is empty — click Refresh to load latest deleted items.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-4 py-3 border-b bg-slate-50 text-xs font-black text-slate-900">
                  Activity / Audit Log ({auditLogs.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                        <th className="px-4 py-2.5 text-left">Time</th>
                        <th className="px-4 py-2.5 text-left">User</th>
                        <th className="px-4 py-2.5 text-left">Action</th>
                        <th className="px-4 py-2.5 text-left">Record</th>
                        <th className="px-4 py-2.5 text-left">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{String(a.ts || '').slice(0, 16).replace('T', ' ')}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-800">{a.user_name}</td>
                          <td className="px-4 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              a.action === 'DELETE' ? 'bg-rose-100 text-rose-700' : a.action === 'RESTORE' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                            }`}>{a.action}</span>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{a.label}</td>
                          <td className="px-4 py-2.5 text-slate-500">{a.details || '—'}</td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr><td colSpan={5} className="p-6 text-center text-slate-400">No activity logs loaded yet — click Refresh above.</td></tr>
                      )}
                    </tbody>
                  </table>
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

        {/* Toast Banner */}
        {toast && (
          <div className="fixed bottom-16 md:bottom-5 right-5 z-[300] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl border border-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Print Parchi Modal */}
        {printParchi && (
          <div className="fixed inset-0 z-[220] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 print:hidden" style={{ background: '#0a0e1a' }}>
                <div className="text-xs sm:text-sm font-bold text-white">Parchi — {printParchi.id}</div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => sendParchiWhatsApp(printParchi)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700">
                    <Send className="w-3 h-3" /> WhatsApp
                  </button>
                  <button onClick={() => downloadParchiPdf(printParchi)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700">
                    <Download className="w-3 h-3" /> PDF
                  </button>
                  <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-900 bg-white hover:bg-slate-100">
                    <Printer className="w-3 h-3" /> Print
                  </button>
                  <button onClick={() => setPrintParchi(null)} className="text-slate-400 hover:text-white ml-1"><X className="w-4 h-4" /></button>
                </div>
              </div>
              <div id="print-parchi-sheet" className="p-6 space-y-5 text-slate-900 bg-white">
                <div className="text-center border-b pb-3" style={{ borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold uppercase tracking-widest text-indigo-600">Factory Payment Voucher</div>
                  <div className="text-lg font-black mt-0.5">PAYMENT PARCHI</div>
                  <div className="text-[11px] text-slate-500">Parchi No: <b className="font-mono">{printParchi.id}</b> · Date: <b>{printParchi.date}</b></div>
                </div>
                <div className="rounded-xl p-4 bg-slate-50 border space-y-2 text-xs" style={{ borderColor: '#e5e7eb' }}>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid To:</span>
                    <span className="font-black text-slate-900">{printParchi.worker_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Mode:</span>
                    <span className="font-bold text-indigo-600">{printParchi.mode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Particulars / Notes:</span>
                    <span className="font-semibold text-slate-700">{printParchi.notes || 'Wage Payment'}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t" style={{ borderColor: '#e2e8f0' }}>
                    <span className="font-bold text-slate-700">Amount Paid:</span>
                    <span className="text-xl font-black text-emerald-600">₹{Number(printParchi.amount).toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="flex justify-between pt-8 text-[11px] text-slate-500">
                  <div className="border-t pt-1 px-4" style={{ borderColor: '#cbd5e1' }}>Receiver Signature</div>
                  <div className="border-t pt-1 px-4" style={{ borderColor: '#cbd5e1' }}>Authorized Signatory</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit Product Master Modal */}
        {showProductModal && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-lg rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">{editingProduct ? `Edit ${editingProduct.code}` : 'Add New Product'}</div>
                  <div className="text-[11px] text-indigo-300">Manage design styles, job-work &amp; wholesale rates</div>
                </div>
                <button onClick={() => setShowProductModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-slate-100 border overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ borderColor: '#e5e7eb' }}>
                    {prodImage ? <img src={prodImage} alt="Preview" className="w-full h-full object-cover" /> : <Shirt className="w-8 h-8 text-slate-300" />}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input type="file" ref={prodImageInputRef} onChange={handleProdImageUpload} accept="image/*" className="hidden" />
                    <button type="button" onClick={() => prodImageInputRef.current?.click()} className="text-xs font-bold px-3 py-1.5 rounded-xl border text-indigo-600 hover:bg-indigo-50" style={{ borderColor: '#c7d2fe' }}>
                      <Upload className="w-3 h-3 inline mr-1" /> Upload Photo
                    </button>
                    <input value={prodImage} onChange={(e) => setProdImage(e.target.value)} placeholder="Or paste image URL…" className="w-full px-3 py-1.5 text-[11px] rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Design Code</label>
                    <input value={prodCode} onChange={(e) => setProdCode(e.target.value)} placeholder="e.g. 34 AOBF HOODIE" className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Product Name</label>
                    <input value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="Gents Heavy Hoodie" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Category</label>
                    <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                      <option value="Gents">Gents</option>
                      <option value="Ladies">Ladies</option>
                      <option value="Kids">Kids</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Fabric / GSM</label>
                    <input value={prodGsm} onChange={(e) => setProdGsm(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Sizes</label>
                    <input value={prodSizes} onChange={(e) => setProdSizes(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Job-Work Rate (₹/pc)</label>
                    <input type="number" value={prodJobRate} onChange={(e) => setProdJobRate(e.target.value)} className="w-full px-3 py-2 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Wholesale Rate (₹/pc)</label>
                    <input type="number" value={prodWholesaleRate} onChange={(e) => setProdWholesaleRate(e.target.value)} className="w-full px-3 py-2 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes / Description</label>
                  <input value={prodNotes} onChange={(e) => setProdNotes(e.target.value)} placeholder="Fabric details, packing notes…" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowProductModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button type="button" onClick={handleSaveProduct} disabled={isSavingProduct} className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold active:scale-95 transition disabled:opacity-60" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    {isSavingProduct ? 'Saving…' : editingProduct ? 'Save Changes' : 'Add Product'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Purchase Fabric Modal */}
        {showFabricModal && (
          <div className="fixed inset-0 z-[220] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">Purchase Fabric Stock</div>
                  <div className="text-[11px] text-emerald-300">Track godown stock, bills &amp; in-transit orders</div>
                </div>
                <button onClick={() => setShowFabricModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-3.5 max-h-[85vh] overflow-y-auto">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Fabric Name / Quality</label>
                  <input value={fabName} onChange={(e) => setFabName(e.target.value)} placeholder="e.g. 270 GSM Cotton Fleece Black" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Unit</label>
                    <select value={fabUnit} onChange={(e) => setFabUnit(e.target.value as any)} className="w-full px-2.5 py-2 text-xs font-bold rounded-xl border bg-white" style={{ borderColor: '#e5e7eb' }}>
                      <option value="mtr">Meters (mtr)</option>
                      <option value="kg">Kilograms (kg)</option>
                      <option value="yards">Yards (yd)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Qty ({fabUnit})</label>
                    <input type="number" min="0.1" step="any" value={fabPurchasedMtr} onChange={(e) => setFabPurchasedMtr(e.target.value)} placeholder="e.g. 5000" className="w-full px-2.5 py-2 text-sm font-black rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Rate (₹/{fabUnit})</label>
                    <input type="number" min="0" step="any" value={fabRatePerMtr} onChange={(e) => setFabRatePerMtr(e.target.value)} placeholder="e.g. 145" className="w-full px-2.5 py-2 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Saved Fabric Vendor / Mill</label>
                    <button type="button" onClick={() => setInlineNewVendor((v) => !v)} className="text-[11px] font-bold text-indigo-600 hover:underline">
                      {inlineNewVendor ? 'Select Saved Vendor' : '+ New Vendor'}
                    </button>
                  </div>
                  {inlineNewVendor || fabricVendors.length === 0 ? (
                    <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <input
                        value={newFabVendorName}
                        onChange={(e) => {
                          setNewFabVendorName(e.target.value);
                          setFabSupplier(e.target.value);
                        }}
                        placeholder="New Vendor / Mill Name (will be saved)…"
                        className="w-full px-3 py-2 text-xs rounded-xl border bg-white"
                        style={{ borderColor: '#e5e7eb' }}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input value={newFabVendorPhone} onChange={(e) => setNewFabVendorPhone(e.target.value)} placeholder="Phone (optional)" className="px-3 py-1.5 text-xs rounded-xl border bg-white" style={{ borderColor: '#e5e7eb' }} />
                        <input value={newFabVendorLocation} onChange={(e) => setNewFabVendorLocation(e.target.value)} placeholder="Market / City (optional)" className="px-3 py-1.5 text-xs rounded-xl border bg-white" style={{ borderColor: '#e5e7eb' }} />
                      </div>
                    </div>
                  ) : (
                    <select value={fabSupplier} onChange={(e) => setFabSupplier(e.target.value)} className="w-full px-3 py-2 text-xs font-semibold rounded-xl border bg-white" style={{ borderColor: '#e5e7eb' }}>
                      <option value="">— Select Saved Vendor —</option>
                      {fabricVendors.map((v) => (
                        <option key={v.id} value={v.name}>{v.name}{v.location ? ` (${v.location})` : ''}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Purchase Date</label>
                    <input type="date" value={fabDate} onChange={(e) => setFabDate(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Credit Period (Days)</label>
                    <input type="number" min={0} value={fabCreditDays} onChange={(e) => setFabCreditDays(e.target.value)} placeholder="30" className="w-full px-3 py-2 text-xs font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Delivery / Stock Status</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFabStockStatus('received')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition ${fabStockStatus === 'received' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                      style={fabStockStatus !== 'received' ? { borderColor: '#e5e7eb' } : undefined}
                    >
                      ✓ Received in Godown
                    </button>
                    <button
                      type="button"
                      onClick={() => setFabStockStatus('in_transit')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition ${fabStockStatus === 'in_transit' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                      style={fabStockStatus !== 'in_transit' ? { borderColor: '#e5e7eb' } : undefined}
                    >
                      🚚 Ordered / In Transit
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes</label>
                  <input value={fabNotes} onChange={(e) => setFabNotes(e.target.value)} placeholder="Bill #, roll count, etc." className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowFabricModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button type="button" onClick={handleSaveFabric} disabled={isSavingFabric} className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold active:scale-95 transition disabled:opacity-60" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                    {isSavingFabric ? 'Saving…' : 'Add to Stock'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pay Fabric Supplier & GR (Goods Return) Modal */}
        {payFabricTarget && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Vendor Payment / GR (Return)</div>
                <button onClick={() => setPayFabricTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-3.5">
                <div className="p-3 rounded-xl bg-sky-50 text-xs">
                  <div className="font-bold text-slate-900">{payFabricTarget.fabric_name}</div>
                  <div className="text-sky-700 font-semibold mt-0.5">
                    Vendor: {payFabricTarget.supplier || 'N/A'} · Purchased: {payFabricTarget.purchased_mtr} {payFabricTarget.unit || 'mtr'}
                  </div>
                  <div className="text-indigo-700 font-bold mt-0.5">
                    Net Bill: ₹{(Number(payFabricTarget.total_cost) || 0).toLocaleString('en-IN')} · Due: ₹{Math.max(0, Number(payFabricTarget.balance_due) || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 text-xs font-bold">
                  <button type="button" onClick={() => setFabPayModalTab('pay')} className={`py-1.5 rounded-lg transition ${fabPayModalTab === 'pay' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'}`}>Record Payment (₹)</button>
                  <button type="button" onClick={() => setFabPayModalTab('gr')} className={`py-1.5 rounded-lg transition ${fabPayModalTab === 'gr' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500'}`}>GR (Goods Return)</button>
                </div>
                {fabPayModalTab === 'pay' ? (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1 block">Amount (₹)</label>
                      <input type="number" min="1" value={payFabricAmount} onChange={(e) => setPayFabricAmount(e.target.value)} placeholder="Enter payment amount" className="w-full px-3 py-2.5 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1 block">Payment Date</label>
                        <input type="date" value={payFabricDate} onChange={(e) => setPayFabricDate(e.target.value)} className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-700 mb-1 block">Payment Mode</label>
                        <select value={payFabricMode} onChange={(e) => setPayFabricMode(e.target.value)} className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                          <option value="Cash">Cash</option>
                          <option value="Account">Account</option>
                          <option value="Transfer">Transfer</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes</label>
                      <input value={payFabricNotes} onChange={(e) => setPayFabricNotes(e.target.value)} placeholder="Bill / UTR ref…" className="w-full px-3 py-2.5 text-sm rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                    </div>
                    <div className="flex gap-3 pt-1">
                      <button onClick={() => setPayFabricTarget(null)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                      <button
                        type="button"
                        disabled={isSavingFabricPay}
                        onClick={async () => {
                          if (!payFabricAmount || Number(payFabricAmount) <= 0) {
                            showToast('Enter payment amount');
                            return;
                          }
                          setIsSavingFabricPay(true);
                          try {
                            const res = await fetch('/api/production/fabric', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'pay_fabric',
                                fabric_id: payFabricTarget.id,
                                fabric_name: payFabricTarget.fabric_name,
                                supplier: payFabricTarget.supplier || 'Supplier',
                                date: payFabricDate,
                                amount: Number(payFabricAmount),
                                mode: payFabricMode,
                                notes: payFabricNotes,
                              }),
                            });
                            const json = await res.json();
                            if (json.success) {
                              setPayFabricTarget(null);
                              showToast(`Paid ₹${Number(payFabricAmount).toLocaleString('en-IN')} for ${payFabricTarget.fabric_name}`);
                              await fetchData();
                            } else {
                              showToast(json.error || 'Payment failed');
                            }
                          } finally {
                            setIsSavingFabricPay(false);
                          }
                        }}
                        className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-60"
                        style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
                      >
                        {isSavingFabricPay ? 'Saving…' : 'Save Payment'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1 block">GR / Returned Qty ({payFabricTarget.unit || 'mtr'}) — Max {payFabricTarget.remaining_mtr}</label>
                      <input type="number" min="0.1" step="any" max={payFabricTarget.remaining_mtr} value={grQtyInput} onChange={(e) => setGrQtyInput(e.target.value)} placeholder="e.g. 18" className="w-full px-3 py-2.5 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1 block">GR Date</label>
                      <input type="date" value={grDateInput} onChange={(e) => setGrDateInput(e.target.value)} className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1 block">GR Reason / Challan</label>
                      <input value={grNotesInput} onChange={(e) => setGrNotesInput(e.target.value)} placeholder="e.g. returned to mill" className="w-full px-3 py-2.5 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                    </div>
                    <div className="flex gap-3 pt-1">
                      <button onClick={() => setPayFabricTarget(null)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                      <button type="button" disabled={isSavingGr} onClick={handleSaveGr} className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-60">
                        {isSavingGr ? 'Saving…' : 'Save GR Return'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Add Fabric Vendor Modal */}
        {showAddFabVendorModal && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Add Regular Fabric Vendor</div>
                <button onClick={() => setShowAddFabVendorModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form onSubmit={handleAddFabVendor} className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Vendor / Mill Name</label>
                  <input required value={newFabVendorName} onChange={(e) => setNewFabVendorName(e.target.value)} placeholder="e.g. Oswal Textiles" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Phone (Optional)</label>
                  <input value={newFabVendorPhone} onChange={(e) => setNewFabVendorPhone(e.target.value)} placeholder="e.g. 9876543210" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 mb-1 block">Market / City (Optional)</label>
                  <input value={newFabVendorLocation} onChange={(e) => setNewFabVendorLocation(e.target.value)} placeholder="e.g. Ludhiana" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowAddFabVendorModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600">Cancel</button>
                  <button type="submit" disabled={isSavingFabVendor} className="flex-1 py-2.5 rounded-xl text-white font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60">
                    {isSavingFabVendor ? 'Saving…' : 'Save Vendor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Manual Cutting Lot Entry Modal */}
        {showManualLotModal && (
          <div className="fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-lg rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">Add Cutting Lot Manually</div>
                  <div className="text-[11px] text-emerald-300">Cutting Format: S.No, Brand, Style, Fabric, Colour &amp; Size Ratio</div>
                </div>
                <button onClick={() => setShowManualLotModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <form onSubmit={handleSaveManualLot} className="p-4 sm:p-5 space-y-3 max-h-[82vh] overflow-y-auto text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">S. No. / Lot # *</label>
                    <input type="number" required value={manLotNo} onChange={(e) => setManLotNo(e.target.value)} placeholder="1096" className="w-full px-3 py-2 rounded-xl border font-mono font-bold" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Date</label>
                    <input type="date" value={manDate} onChange={(e) => setManDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="font-semibold text-slate-700 mb-1 block">Brand</label>
                    <input value={manBrand} onChange={(e) => setManBrand(e.target.value)} placeholder="e.g. Weekdays" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Style Name / Code *</label>
                    <input
                      required
                      list="prod-master-codes"
                      value={manCode}
                      onChange={(e) => {
                        const v = e.target.value;
                        setManCode(v);
                        const match = customProducts.find((p) => p.code.toUpperCase() === v.trim().toUpperCase());
                        if (match && match.job_work_rate) setManRate(String(match.job_work_rate));
                      }}
                      placeholder="e.g. W.D.M. P#006"
                      className="w-full px-3 py-2 rounded-xl border font-mono font-bold"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                    <datalist id="prod-master-codes">
                      {customProducts.map((p) => (
                        <option key={p.id} value={p.code}>{p.name}</option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Style Description</label>
                    <input value={manStyleDesc} onChange={(e) => setManStyleDesc(e.target.value)} placeholder="e.g. Bottom Rib" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Fabric No.</label>
                    <input value={manFabricNo} onChange={(e) => setManFabricNo(e.target.value)} placeholder="e.g. 4way" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Fabric Batch</label>
                    <input value={manFabricBatch} onChange={(e) => setManFabricBatch(e.target.value)} placeholder="#006" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Colour *</label>
                    <input required value={manColour} onChange={(e) => setManColour(e.target.value)} placeholder="e.g. Black" className="w-full px-3 py-2 rounded-xl border font-semibold" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Width / Roll</label>
                    <input value={manRollNo} onChange={(e) => setManRollNo(e.target.value)} placeholder="Roll #" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>

                <div className="rounded-xl p-3 bg-slate-50 border" style={{ borderColor: '#e5e7eb' }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700">Size Ratio (18–48)</span>
                    <span className="text-[11px] font-black text-emerald-700">
                      Sum: {Object.values(manSizeRatio).reduce((s, v) => s + (Number(v) || 0), 0)} pcs
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {Object.keys(manSizeRatio).map((sz) => (
                      <div key={sz}>
                        <label className="text-[10px] font-bold text-slate-500 block text-center mb-0.5">{sz}</label>
                        <input
                          type="number"
                          min="0"
                          value={manSizeRatio[sz]}
                          onChange={(e) => setManSizeRatio((prev) => ({ ...prev, [sz]: e.target.value }))}
                          placeholder="0"
                          className="w-full px-2 py-1.5 rounded-lg border text-center font-bold bg-white"
                          style={{ borderColor: '#e5e7eb' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Or Total Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={manPieces}
                      onChange={(e) => setManPieces(e.target.value)}
                      placeholder="Auto from ratio"
                      className="w-full px-3 py-2 rounded-xl border font-bold"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Tailor / Employee (Dashboard)</label>
                    <select
                      value={manWorker}
                      onChange={(e) => setManWorker(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border bg-white font-medium"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      <option value="">-- Assign Later via Tailor Sheet --</option>
                      {workers.map((w: any) => (
                        <option key={w.id} value={w.name}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Rate (₹/pc)</label>
                    <input type="number" step="0.5" min="0" value={manRate} onChange={(e) => setManRate(e.target.value)} placeholder="0" className="w-full px-3 py-2 rounded-xl border font-bold" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Avg.</label>
                    <input value={manAvg} onChange={(e) => setManAvg(e.target.value)} placeholder="Optional" className="w-full px-3 py-2 rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 mb-1 block">Stage</label>
                    <select value={manStatus} onChange={(e) => setManStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl border bg-white font-semibold" style={{ borderColor: '#e5e7eb' }}>
                      <option value="cutting">Cutting</option>
                      <option value="stitching">Stitching</option>
                      <option value="verified">Verified</option>
                      <option value="bagged">Bagged</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowManualLotModal(false)} className="flex-1 py-2.5 rounded-xl border font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button type="submit" disabled={isSavingManualLot} className="flex-1 py-2.5 rounded-xl text-white font-bold disabled:opacity-60" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                    {isSavingManualLot ? 'Saving…' : 'Save Lot'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Fabric Purchase Bill AI Scanner Modal */}
        {showFabScanModal && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center p-3 sm:p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-2xl rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    Scan Purchase Bill / Tax Invoice (AI)
                  </div>
                  <div className="text-[11px] text-sky-300">Review extracted supplier &amp; items before approving into Fabric Stock</div>
                </div>
                <button onClick={() => setShowFabScanModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <input type="file" ref={fabBillInputRef} onChange={handleFabricBillUpload} accept="image/*" className="hidden" />
                  <button
                    type="button"
                    onClick={() => setCameraTarget('fabric_bill')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-white"
                    style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                  >
                    <Camera className="w-3.5 h-3.5" /> {fabScanImage ? 'Rescan with Camera' : 'Scan Bill with Camera'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fabBillInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold border border-sky-200 text-sky-700 bg-sky-50 hover:bg-sky-100"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Photo
                  </button>
                  {isScanningFabBill && (
                    <span className="inline-flex items-center gap-1.5 font-bold text-indigo-600">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" /> AI reading invoice…
                    </span>
                  )}
                  {fabScanError && (
                    <span className="text-rose-600 font-semibold">{fabScanError}</span>
                  )}
                </div>

                {fabScanImage && !scannedInvoice && !isScanningFabBill && (
                  <img src={fabScanImage} alt="Uploaded Bill" className="max-h-56 rounded-xl border mx-auto object-contain" />
                )}

                {scannedInvoice && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border" style={{ borderColor: '#e5e7eb' }}>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Supplier / Mill</label>
                        <input
                          value={scannedInvoice.supplier_name}
                          onChange={(e) => setScannedInvoice({ ...scannedInvoice, supplier_name: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold"
                          style={{ borderColor: '#e5e7eb' }}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Invoice No.</label>
                        <input
                          value={scannedInvoice.invoice_no}
                          onChange={(e) => setScannedInvoice({ ...scannedInvoice, invoice_no: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border bg-white font-mono font-bold"
                          style={{ borderColor: '#e5e7eb' }}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Bill Date</label>
                        <input
                          type="date"
                          value={scannedInvoice.date}
                          onChange={(e) => setScannedInvoice({ ...scannedInvoice, date: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border bg-white"
                          style={{ borderColor: '#e5e7eb' }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 mb-1 block">Delivery / Stock Status</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setFabScanStatus('received')}
                            className={`py-2 px-2.5 rounded-xl border font-bold ${fabScanStatus === 'received' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700'}`}
                          >
                            ✓ Received in Godown
                          </button>
                          <button
                            type="button"
                            onClick={() => setFabScanStatus('in_transit')}
                            className={`py-2 px-2.5 rounded-xl border font-bold ${fabScanStatus === 'in_transit' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700'}`}
                          >
                            🚚 In Transit
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-700 mb-1 block">Credit Days</label>
                        <input type="number" min="0" value={fabScanCreditDays} onChange={(e) => setFabScanCreditDays(e.target.value)} className="w-full px-3 py-2 rounded-xl border font-bold" style={{ borderColor: '#e5e7eb' }} />
                      </div>
                    </div>

                    <div className="rounded-xl border overflow-x-auto" style={{ borderColor: '#e5e7eb' }}>
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Item / Fabric Name', 'Qty', 'Unit', 'Rate (₹)', 'Remove'].map((h) => (
                              <th key={h} className="px-3 py-2 text-left text-[10px] font-semibold text-slate-500 uppercase">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {scannedInvoice.items.map((item, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2">
                                <input
                                  value={item.fabric_name}
                                  onChange={(e) => {
                                    const next = [...scannedInvoice.items];
                                    next[idx] = { ...next[idx], fabric_name: e.target.value };
                                    setScannedInvoice({ ...scannedInvoice, items: next });
                                  }}
                                  className="w-full min-w-[160px] px-2 py-1 rounded border font-semibold"
                                  style={{ borderColor: '#e5e7eb' }}
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="any"
                                  value={item.qty}
                                  onChange={(e) => {
                                    const next = [...scannedInvoice.items];
                                    next[idx] = { ...next[idx], qty: Number(e.target.value) || 0 };
                                    setScannedInvoice({ ...scannedInvoice, items: next });
                                  }}
                                  className="w-16 px-2 py-1 rounded border font-bold"
                                  style={{ borderColor: '#e5e7eb' }}
                                />
                              </td>
                              <td className="px-3 py-2">
                                <select
                                  value={item.unit}
                                  onChange={(e) => {
                                    const next = [...scannedInvoice.items];
                                    next[idx] = { ...next[idx], unit: e.target.value };
                                    setScannedInvoice({ ...scannedInvoice, items: next });
                                  }}
                                  className="px-2 py-1 rounded border bg-white"
                                  style={{ borderColor: '#e5e7eb' }}
                                >
                                  <option value="mtr">mtr</option>
                                  <option value="kg">kg</option>
                                  <option value="yards">yards</option>
                                  <option value="pcs">pcs</option>
                                </select>
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="any"
                                  value={item.rate_per_unit}
                                  onChange={(e) => {
                                    const next = [...scannedInvoice.items];
                                    next[idx] = { ...next[idx], rate_per_unit: Number(e.target.value) || 0 };
                                    setScannedInvoice({ ...scannedInvoice, items: next });
                                  }}
                                  className="w-20 px-2 py-1 rounded border font-bold"
                                  style={{ borderColor: '#e5e7eb' }}
                                />
                              </td>
                              <td className="px-3 py-2">
                                <button
                                  type="button"
                                  onClick={() => setScannedInvoice({ ...scannedInvoice, items: scannedInvoice.items.filter((_, i) => i !== idx) })}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-slate-600">
                        Bill Total (incl. GST): <b className="text-emerald-700">₹{Number(scannedInvoice.grand_total || 0).toLocaleString('en-IN')}</b>
                      </span>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setShowFabScanModal(false)} className="px-4 py-2 rounded-xl border font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                        <button
                          type="button"
                          disabled={isApprovingFabBill || scannedInvoice.items.length === 0}
                          onClick={handleApproveFabricBill}
                          className="px-4 py-2 rounded-xl text-white font-bold disabled:opacity-60"
                          style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                        >
                          {isApprovingFabBill ? 'Saving…' : '✓ Approve & Add to Fabric Stock'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around py-1.5 px-1 pb-safe shadow-lg">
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

        {editFabricTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
                <span className="text-sm font-bold">Edit Fabric Purchase</span>
                <button type="button" onClick={() => setEditFabricTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/production/fabric', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      id: editFabricTarget.id,
                      date: editFabricTarget.date,
                      supplier: editFabricTarget.supplier,
                      fabric_name: editFabricTarget.fabric_name,
                      color: editFabricTarget.color,
                      gsm: editFabricTarget.gsm,
                      purchased_mtr: Number(editFabricTarget.purchased_mtr) || 0,
                      rate_per_mtr: Number(editFabricTarget.rate_per_mtr) || 0,
                      notes: editFabricTarget.notes,
                    }),
                  });
                  const json = await res.json();
                  if (json.success) {
                    showToast('Updated fabric purchase!');
                    setEditFabricTarget(null);
                    fetchData();
                  } else {
                    showToast(json.error || 'Failed to update fabric');
                  }
                }}
                className="p-5 space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={editFabricTarget.date} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, date: e.target.value })} className="px-3 py-2 rounded-xl border" />
                  <input value={editFabricTarget.supplier} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, supplier: e.target.value })} placeholder="Vendor" className="px-3 py-2 rounded-xl border" />
                </div>
                <input required value={editFabricTarget.fabric_name} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, fabric_name: e.target.value })} placeholder="Fabric Name *" className="w-full px-3 py-2 rounded-xl border font-bold" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={editFabricTarget.color} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, color: e.target.value })} placeholder="Color" className="px-3 py-2 rounded-xl border" />
                  <input value={editFabricTarget.gsm} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, gsm: e.target.value })} placeholder="GSM" className="px-3 py-2 rounded-xl border" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" step="any" required value={editFabricTarget.purchased_mtr} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, purchased_mtr: e.target.value })} placeholder="Qty (mtr)" className="px-3 py-2 rounded-xl border font-bold" />
                  <input type="number" step="any" required value={editFabricTarget.rate_per_mtr} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, rate_per_mtr: e.target.value })} placeholder="Rate ₹/mtr" className="px-3 py-2 rounded-xl border font-bold" />
                </div>
                <input value={editFabricTarget.notes} onChange={(e) => setEditFabricTarget({ ...editFabricTarget, notes: e.target.value })} placeholder="Notes" className="w-full px-3 py-2 rounded-xl border" />
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setEditFabricTarget(null)} className="flex-1 py-2 rounded-xl border font-semibold">Cancel</button>
                  <button type="submit" className="flex-1 py-2 rounded-xl bg-indigo-600 text-white font-bold">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {editPaymentTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
                <span className="text-sm font-bold">Edit Worker Payment — {editPaymentTarget.worker_name}</span>
                <button type="button" onClick={() => setEditPaymentTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/production/workers', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      payment_id: editPaymentTarget.id,
                      date: editPaymentTarget.date,
                      amount: Number(editPaymentTarget.amount) || 0,
                      mode: editPaymentTarget.mode,
                      notes: editPaymentTarget.notes,
                    }),
                  });
                  const json = await res.json();
                  if (json.success) {
                    showToast('Updated worker payment!');
                    setEditPaymentTarget(null);
                    fetchData();
                  } else {
                    showToast(json.error || 'Failed to update payment');
                  }
                }}
                className="p-5 space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-3">
                  <input type="date" value={editPaymentTarget.date} onChange={(e) => setEditPaymentTarget({ ...editPaymentTarget, date: e.target.value })} className="px-3 py-2 rounded-xl border" />
                  <select value={editPaymentTarget.mode} onChange={(e) => setEditPaymentTarget({ ...editPaymentTarget, mode: e.target.value })} className="px-3 py-2 rounded-xl border bg-white font-semibold">
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <input type="number" required min={1} value={editPaymentTarget.amount} onChange={(e) => setEditPaymentTarget({ ...editPaymentTarget, amount: e.target.value })} placeholder="Amount ₹" className="w-full px-3 py-2 rounded-xl border font-black text-base" />
                <input value={editPaymentTarget.notes} onChange={(e) => setEditPaymentTarget({ ...editPaymentTarget, notes: e.target.value })} placeholder="Notes" className="w-full px-3 py-2 rounded-xl border" />
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setEditPaymentTarget(null)} className="flex-1 py-2 rounded-xl border font-semibold">Cancel</button>
                  <button type="submit" className="flex-1 py-2 rounded-xl bg-indigo-600 text-white font-bold">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {editLotTarget && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
              <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between shrink-0">
                <span className="text-sm font-bold">Edit Lot #{editLotTarget.original_lot_no} / Assign Worker</span>
                <button type="button" onClick={() => setEditLotTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/production/lots', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      original_lot_no: editLotTarget.original_lot_no,
                      lot_no: Number(editLotTarget.lot_no) || editLotTarget.original_lot_no,
                      date: editLotTarget.date,
                      code: editLotTarget.code,
                      brand: editLotTarget.brand,
                      style_description: editLotTarget.style_description,
                      colour: editLotTarget.colour,
                      fabric_no: editLotTarget.fabric_no,
                      fabric_batch: editLotTarget.fabric_batch,
                      roll_no: editLotTarget.roll_no,
                      avg: editLotTarget.avg,
                      size: editLotTarget.size,
                      worker_id: editLotTarget.worker_id,
                      worker_name: editLotTarget.worker_name,
                      worker_hindi: editLotTarget.worker_hindi,
                      given_qty: Number(editLotTarget.given_qty) || 1,
                      received_qty: Number(editLotTarget.received_qty) || 0,
                      rejection_qty: Number(editLotTarget.rejection_qty) || 0,
                      shortage_qty: Number(editLotTarget.shortage_qty) || 0,
                      stitching_rate: Number(editLotTarget.stitching_rate) || 0,
                      status: editLotTarget.status,
                      closure_note: editLotTarget.closure_note,
                    }),
                  });
                  const json = await res.json();
                  if (json.success) {
                    showToast(`Updated Lot #${json.lot.lot_no}!`);
                    setEditLotTarget(null);
                    fetchData();
                  } else {
                    showToast(json.error || 'Could not update lot');
                  }
                }}
                className="p-5 space-y-3 text-xs overflow-y-auto"
              >
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Lot #</label>
                    <input type="number" required value={editLotTarget.lot_no} onChange={(e) => setEditLotTarget({ ...editLotTarget, lot_no: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Date</label>
                    <input type="date" value={editLotTarget.date} onChange={(e) => setEditLotTarget({ ...editLotTarget, date: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Style / Code</label>
                    <input required value={editLotTarget.code} onChange={(e) => setEditLotTarget({ ...editLotTarget, code: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Brand</label>
                    <input value={editLotTarget.brand || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, brand: e.target.value })} placeholder="e.g. Weekdays" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Style Desc.</label>
                    <input value={editLotTarget.style_description || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, style_description: e.target.value })} placeholder="e.g. Bottom Rib" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="text-[11px] font-bold text-slate-600">Colour(s)</label>
                    <input value={editLotTarget.colour || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, colour: e.target.value })} placeholder="e.g. Black, Olive" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Fabric No.</label>
                    <input value={editLotTarget.fabric_no || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, fabric_no: e.target.value })} placeholder="e.g. 4way" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Fabric Batch</label>
                    <input value={editLotTarget.fabric_batch || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, fabric_batch: e.target.value })} placeholder="#006" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Roll No.</label>
                    <input value={editLotTarget.roll_no || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, roll_no: e.target.value })} placeholder="Roll #" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Avg.</label>
                    <input value={editLotTarget.avg || ''} onChange={(e) => setEditLotTarget({ ...editLotTarget, avg: e.target.value })} placeholder="Avg" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Assign Tailor / Worker</label>
                    <select
                      value={editLotTarget.worker_id}
                      onChange={(e) => {
                        const w = workers.find((x) => x.id === e.target.value);
                        setEditLotTarget({
                          ...editLotTarget,
                          worker_id: e.target.value,
                          worker_name: w ? w.name : '',
                          worker_hindi: w ? w.hindi_name : '',
                          status: e.target.value ? (editLotTarget.status === 'cut_only' ? 'cutting' : editLotTarget.status) : 'cut_only',
                        });
                      }}
                      className="mt-1 w-full px-3 py-2 rounded-xl border bg-white font-bold"
                    >
                      <option value="">— Unassigned (Cut Only) —</option>
                      {workers.map((w) => (
                        <option key={w.id} value={w.id}>{w.name} ({w.role})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Size</label>
                    <input value={editLotTarget.size} onChange={(e) => setEditLotTarget({ ...editLotTarget, size: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Given Qty</label>
                    <input type="number" min={1} required value={editLotTarget.given_qty} onChange={(e) => setEditLotTarget({ ...editLotTarget, given_qty: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Received Qty</label>
                    <input type="number" min={0} value={editLotTarget.received_qty} onChange={(e) => setEditLotTarget({ ...editLotTarget, received_qty: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold text-emerald-700" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Rejection</label>
                    <input type="number" min={0} value={editLotTarget.rejection_qty} onChange={(e) => setEditLotTarget({ ...editLotTarget, rejection_qty: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Shortage</label>
                    <input type="number" min={0} value={editLotTarget.shortage_qty} onChange={(e) => setEditLotTarget({ ...editLotTarget, shortage_qty: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold text-rose-600" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Stitching Rate (₹/pc)</label>
                    <input type="number" step="any" min={0} value={editLotTarget.stitching_rate} onChange={(e) => setEditLotTarget({ ...editLotTarget, stitching_rate: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Status</label>
                    <select value={editLotTarget.status} onChange={(e) => setEditLotTarget({ ...editLotTarget, status: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border bg-white font-bold">
                      <option value="cut_only">Unassigned (Cut Only)</option>
                      <option value="cutting">Cutting</option>
                      <option value="stitching">Stitching</option>
                      <option value="verified">Verified</option>
                      <option value="bagged">Bagged / Packed</option>
                    </select>
                  </div>
                </div>
                <input value={editLotTarget.closure_note} onChange={(e) => setEditLotTarget({ ...editLotTarget, closure_note: e.target.value })} placeholder="Notes (optional)" className="w-full px-3 py-2 rounded-xl border" />
                <div className="flex flex-wrap gap-2 pt-1">
                  {editLotTarget._fullLot && (
                    <button
                      type="button"
                      onClick={() => {
                        const lotObj = editLotTarget._fullLot;
                        setEditLotTarget(null);
                        openTailorScanModal(lotObj);
                      }}
                      className="px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100 inline-flex items-center gap-1"
                    >
                      <Users className="w-3.5 h-3.5" /> Edit Tailors / Ops
                    </button>
                  )}
                  <button type="button" onClick={() => setEditLotTarget(null)} className="flex-1 py-2.5 rounded-xl border font-semibold">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Edit Employee / Tailor Profile Modal ──────────────────── */}
        {editWorkerTarget && (
          <div className="fixed inset-0 z-[240] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
                <span className="text-sm font-bold">Edit Employee / Tailor</span>
                <button type="button" onClick={() => setEditWorkerTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/production/workers', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'edit_contractor',
                      contractor_id: editWorkerTarget.id,
                      name: editWorkerTarget.name,
                      role: editWorkerTarget.role,
                      phone: editWorkerTarget.phone,
                      hindi_name: editWorkerTarget.hindi_name,
                      tailor_count: Number(editWorkerTarget.tailor_count) || 1,
                    }),
                  });
                  const json = await res.json();
                  if (json.success) {
                    showToast(`Updated "${json.contractor.name}"!`);
                    setEditWorkerTarget(null);
                    fetchData();
                  } else {
                    showToast(json.error || 'Could not update employee');
                  }
                }}
                className="p-5 space-y-3 text-xs"
              >
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Name *</label>
                  <input required value={editWorkerTarget.name} onChange={(e) => setEditWorkerTarget({ ...editWorkerTarget, name: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Role</label>
                    <input value={editWorkerTarget.role} onChange={(e) => setEditWorkerTarget({ ...editWorkerTarget, role: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Phone</label>
                    <input value={editWorkerTarget.phone} onChange={(e) => setEditWorkerTarget({ ...editWorkerTarget, phone: e.target.value })} placeholder="Optional" className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Notes / Line</label>
                    <input value={editWorkerTarget.hindi_name} onChange={(e) => setEditWorkerTarget({ ...editWorkerTarget, hindi_name: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Tailor Count</label>
                    <input type="number" min={1} value={editWorkerTarget.tailor_count} onChange={(e) => setEditWorkerTarget({ ...editWorkerTarget, tailor_count: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl border font-bold" />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setEditWorkerTarget(null)} className="flex-1 py-2.5 rounded-xl border font-semibold">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white font-bold">Save Employee</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Scan Tailors / Operation Challan Modal ─────────────────── */}
        {tailorScanLot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-600" />
                    Scan Tailors — Lot #{tailorScanLot.lot_no}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {tailorScanLot.code} · {tailorScanLot.pieces} pcs · Operations &amp; Tailors are matched strictly from your dashboard
                  </p>
                </div>
                <button
                  onClick={() => {
                    setTailorScanLot(null);
                    setShowMissingEmpPopup(false);
                    setMissingEmpNames([]);
                  }}
                  className="p-2 rounded-xl hover:bg-slate-200 text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Upload / Camera bar */}
                <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <input
                    type="file"
                    ref={tailorFileInputRef}
                    accept="image/*"
                    onChange={handleTailorFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setCameraTarget('tailor')}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                    style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                  >
                    <Camera className="w-3.5 h-3.5" /> Scan with Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => tailorFileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Tailor Sheet
                  </button>
                  {tailorScanImage && (
                    <button
                      type="button"
                      disabled={isScanningTailors}
                      onClick={() => runTailorScan(tailorScanImage)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                      {isScanningTailors ? 'Scanning…' : 'Re-scan'}
                    </button>
                  )}
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTailorRows(
                          DASHBOARD_OPERATIONS.map((op, idx) => ({
                            id: `tr-sheet-${idx}-${Date.now()}`,
                            raw_op_name: op.op_name,
                            op_name: op.op_name,
                            rate: String(op.default_rate),
                            allocations: [
                              {
                                id: `ta-sheet-${idx}-${Date.now()}`,
                                raw_name: '',
                                worker_id: '',
                                worker_name: '',
                                qty: String(tailorScanLot.pieces || 0),
                              },
                            ],
                          }))
                        )
                      }
                      className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 flex items-center gap-1"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Load All 33 Ops
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTailorRows((prev) => [
                          ...prev,
                          {
                            id: `tr-m-${Date.now()}`,
                            raw_op_name: '',
                            op_name: '',
                            rate: '0',
                            allocations: [
                              { id: `ta-m-${Date.now()}`, raw_name: '', worker_id: '', worker_name: '', qty: String(tailorScanLot.pieces || 0) },
                            ],
                          },
                        ])
                      }
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Operation
                    </button>
                  </div>
                </div>

                {/* Sheet Header Strip matching the uploaded Challan */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-xl bg-slate-900 text-white text-xs">
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Challan No</span>
                    <span className="font-mono font-black text-emerald-400">#{tailorScanLot.lot_no}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Style No</span>
                    <span className="font-mono font-bold truncate block">{tailorScanLot.code || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Total Qty</span>
                    <span className="font-black">{tailorScanLot.pieces} pcs</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Date</span>
                    <span className="font-semibold">{tailorScanLot.date || '—'}</span>
                  </div>
                </div>

                {tailorScanError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {tailorScanError}
                  </div>
                )}

                {isScanningTailors && (
                  <div className="p-10 rounded-2xl bg-slate-900 text-center">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-2xl flex items-center justify-center animate-pulse" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                      <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-sm font-bold text-white">Gemini AI Scanning Tailor Sheet…</div>
                    <div className="text-xs text-emerald-300 mt-1">Matching operations &amp; tailors strictly against your dashboard</div>
                  </div>
                )}

                {!isScanningTailors && tailorRows.length === 0 && (
                  <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-slate-500 text-xs">
                    Upload or scan the Operation-Wise Tailor Challan for Lot #{tailorScanLot.lot_no} to extract all entries.
                  </div>
                )}

                {!isScanningTailors && tailorRows.length > 0 && (
                  <div className="space-y-3">
                    {tailorRows.map((row, rIdx) => (
                      <div key={row.id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-black text-slate-400 w-6">#{rIdx + 1}</span>
                          <div className="flex-1 min-w-[200px]">
                            {editingOpRowId === row.id ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={row.op_name || row.raw_op_name}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase();
                                    const matched = DASHBOARD_OPERATIONS.find((o) => norm(o.op_name) === norm(v));
                                    setTailorRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              op_name: v,
                                              raw_op_name: v,
                                              rate: matched ? String(matched.default_rate) : r.rate,
                                            }
                                          : r
                                      )
                                    );
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === 'Escape') {
                                      e.preventDefault();
                                      setEditingOpRowId(null);
                                    }
                                  }}
                                  placeholder="Enter operation name"
                                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-400 bg-indigo-50/40 text-xs font-semibold text-slate-900 outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => setEditingOpRowId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[10px] font-bold hover:bg-indigo-700"
                                >
                                  Done
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={row.op_name}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const opDef = DASHBOARD_OPERATIONS.find((o) => o.op_name === val);
                                    setTailorRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? { ...r, op_name: val, raw_op_name: val || r.raw_op_name, rate: opDef ? String(opDef.default_rate) : r.rate }
                                          : r
                                      )
                                    );
                                  }}
                                  className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${row.op_name ? 'border-slate-200 bg-slate-50 text-slate-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}
                                >
                                  <option value="">-- Select Operation from Dashboard --</option>
                                  {row.op_name && !DASHBOARD_OPERATIONS.some((o) => o.op_name === row.op_name) && (
                                    <option value={row.op_name}>{row.op_name} (Custom)</option>
                                  )}
                                  {DASHBOARD_OPERATIONS.map((op) => (
                                    <option key={op.id} value={op.op_name}>
                                      {op.op_name} (₹{op.default_rate})
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setEditingOpRowId(row.id)}
                                  title="Edit operation name"
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-indigo-600 hover:bg-indigo-50 flex-shrink-0"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                            {editingOpRowId !== row.id && !row.op_name && row.raw_op_name && (
                              <div className="text-[10px] text-amber-700 font-semibold mt-1 inline-flex flex-wrap items-center gap-1">
                                <span>Sheet read:</span>
                                <input
                                  type="text"
                                  value={row.raw_op_name}
                                  aria-label="Edit scanned operation name"
                                  onChange={(e) => {
                                    const newRaw = e.target.value;
                                    const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase();
                                    const matched = newRaw.trim()
                                      ? DASHBOARD_OPERATIONS.find((o) => norm(o.op_name) === norm(newRaw))
                                      : null;
                                    setTailorRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              raw_op_name: newRaw,
                                              op_name: matched ? matched.op_name : '',
                                              rate: matched ? String(matched.default_rate) : r.rate,
                                            }
                                          : r
                                      )
                                    );
                                  }}
                                  className="px-1.5 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-900 outline-none focus:ring-1 focus:ring-amber-500 w-36 sm:w-44"
                                />
                                <span className="opacity-75">(not matched)</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] text-slate-400 font-semibold">₹</span>
                            <input
                              type="number"
                              step="0.05"
                              value={row.rate}
                              onChange={(e) =>
                                setTailorRows((prev) =>
                                  prev.map((r) => (r.id === row.id ? { ...r, rate: e.target.value } : r))
                                )
                              }
                              className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                              placeholder="Rate"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setTailorRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id
                                    ? {
                                        ...r,
                                        allocations: [
                                          ...r.allocations,
                                          { id: `ta-${Date.now()}-${Math.random()}`, raw_name: '', worker_id: '', worker_name: '', qty: '0' },
                                        ],
                                      }
                                    : r
                                )
                              )
                            }
                            className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Tailor
                          </button>
                          <button
                            type="button"
                            onClick={() => setTailorRows((prev) => prev.filter((r) => r.id !== row.id))}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Remove Operation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Allocations */}
                        <div className="pl-7 space-y-1.5">
                          {row.allocations.map((alloc) => {
                            const isUnmatched = !alloc.worker_id && !!alloc.raw_name.trim();
                            return (
                              <div key={alloc.id} className="flex flex-wrap items-center gap-2">
                                <select
                                  value={alloc.worker_id}
                                  onChange={(e) => {
                                    const wId = e.target.value;
                                    const wObj = workers.find((w: any) => w.id === wId);
                                    setTailorRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              allocations: r.allocations.map((a) =>
                                                a.id === alloc.id
                                                  ? { ...a, worker_id: wId, worker_name: wObj?.name || '' }
                                                  : a
                                              ),
                                            }
                                          : r
                                      )
                                    );
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium min-w-[200px] ${
                                    isUnmatched
                                      ? 'border-amber-400 bg-amber-50 text-amber-900'
                                      : 'border-slate-200 bg-white text-slate-800'
                                  }`}
                                >
                                  <option value="">-- Select Employee from Dashboard --</option>
                                  {workers.map((w: any) => (
                                    <option key={w.id} value={w.id}>
                                      {w.name}
                                    </option>
                                  ))}
                                </select>
                                {isUnmatched && (
                                  <div className="inline-flex flex-wrap items-center gap-1.5">
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                      New:
                                      <input
                                        type="text"
                                        value={alloc.raw_name}
                                        aria-label="Edit scanned employee name"
                                        onChange={(e) => {
                                          const newRaw = e.target.value;
                                          const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase();
                                          const matched = newRaw.trim()
                                            ? workers.find((w: any) => norm(String(w.name || '')) === norm(newRaw))
                                            : null;
                                          setTailorRows((prev) =>
                                            prev.map((r) =>
                                              r.id === row.id
                                                ? {
                                                    ...r,
                                                    allocations: r.allocations.map((a) =>
                                                      a.id === alloc.id
                                                        ? {
                                                            ...a,
                                                            raw_name: newRaw,
                                                            worker_id: matched ? matched.id : '',
                                                            worker_name: matched ? matched.name : '',
                                                          }
                                                        : a
                                                    ),
                                                  }
                                                : r
                                            )
                                          );
                                        }}
                                        className="px-1.5 py-0.5 rounded bg-white border border-amber-300 text-[10px] font-bold text-amber-900 outline-none focus:ring-1 focus:ring-amber-500 w-24 sm:w-28"
                                      />
                                      <span className="opacity-75">(not in dashboard)</span>
                                    </span>
                                    <button
                                      type="button"
                                      disabled={creatingEmpName !== null || !alloc.raw_name.trim()}
                                      onClick={() => handleQuickCreateTailor(alloc.raw_name)}
                                      className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition active:scale-95 disabled:opacity-50 inline-flex items-center gap-1"
                                    >
                                      <Plus className="w-3 h-3" />
                                      {creatingEmpName === alloc.raw_name.trim().toUpperCase()
                                        ? `Creating ${alloc.raw_name.trim()}…`
                                        : `Create Emp ${alloc.raw_name.trim()}`}
                                    </button>
                                  </div>
                                )}
                                <input
                                  type="number"
                                  value={alloc.qty}
                                  onChange={(e) =>
                                    setTailorRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              allocations: r.allocations.map((a) =>
                                                a.id === alloc.id ? { ...a, qty: e.target.value } : a
                                              ),
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                                  placeholder="Qty"
                                />
                                <span className="text-[11px] text-slate-400">pcs</span>
                                <span className="text-[11px] font-bold text-emerald-700 ml-1">
                                  ₹{((Number(alloc.qty) || 0) * (Number(row.rate) || 0)).toFixed(2)}
                                </span>
                                {row.allocations.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTailorRows((prev) =>
                                        prev.map((r) =>
                                          r.id === row.id
                                            ? { ...r, allocations: r.allocations.filter((a) => a.id !== alloc.id) }
                                            : r
                                        )
                                      )
                                    }
                                    className="p-1 text-slate-400 hover:text-rose-500"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                  <span>
                    <strong className="text-slate-900">{tailorRows.length}</strong> ops
                  </span>
                  <span>
                    Total Wages:{' '}
                    <strong className="text-emerald-700">
                      ₹
                      {tailorRows
                        .reduce(
                          (sum, r) =>
                            sum +
                            r.allocations.reduce(
                              (s, a) => s + (Number(a.qty) || 0) * (Number(r.rate) || 0),
                              0
                            ),
                          0
                        )
                        .toFixed(2)}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTailorScanLot(null);
                      setShowMissingEmpPopup(false);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isAssigningTailors || tailorRows.length === 0}
                    onClick={() => handleAssignTailors(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50"
                    style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isAssigningTailors ? 'Saving…' : 'Assign Tailors to Lot'}
                  </button>
                </div>
              </div>
            </div>

            {/* Missing Employees Confirmation Popup */}
            {showMissingEmpPopup && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60">
                <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 max-w-md w-full p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900">No employee found in dashboard</h4>
                      <p className="text-xs text-slate-600 mt-1">
                        The following employee(s) were scanned from the challan but are not in your dashboard yet. Do you want to create these employees and assign them to Lot #{tailorScanLot.lot_no}?
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-amber-50 border border-amber-200">
                    {missingEmpNames.map((n) => (
                      <span key={n} className="px-2.5 py-1 rounded-full bg-white border border-amber-300 text-xs font-bold text-amber-900">
                        {n}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMissingEmpPopup(false)}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      No, Select Manually
                    </button>
                    <button
                      type="button"
                      disabled={isAssigningTailors}
                      onClick={() => handleAssignTailors(true)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                    >
                      {isAssigningTailors ? 'Creating & Assigning…' : 'Yes, Create & Assign'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <CameraScannerModal
          isOpen={cameraTarget !== null}
          title={
            cameraTarget === 'fabric_bill'
              ? 'Scan Fabric Purchase Bill'
              : cameraTarget === 'tailor'
                ? `Scan Tailor Sheet (Lot #${tailorScanLot?.lot_no ?? ''})`
                : 'Scan Cutting Format Sheet'
          }
          subtitle="Hold steady over the sheet or bill and tap Capture & Scan"
          onClose={() => setCameraTarget(null)}
          onCapture={(dataUrl) => {
            if (cameraTarget === 'fabric_bill') {
              setFabScanImage(dataUrl);
              runFabricBillScan(dataUrl);
            } else if (cameraTarget === 'tailor') {
              setTailorScanImage(dataUrl);
              runTailorScan(dataUrl);
            } else {
              setRegisterImage(dataUrl);
              setRotation(0);
              setZoomLevel(1);
              runOCR(dataUrl);
            }
          }}
        />
      </div>
    </ErpGate>
  );
}
