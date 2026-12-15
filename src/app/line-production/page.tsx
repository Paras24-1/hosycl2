'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import CameraScannerModal from '@/components/CameraScannerModal';
import {
  Scissors,
  Layers,
  Users,
  Wallet,
  Sparkles,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Menu,
  X,
  Upload,
  Camera,
  RotateCcw,
  FileSpreadsheet,
  IndianRupee,
  ClipboardCheck,
  Edit3,
  MapPin,
  Clock,
  Navigation,
  Download,
} from 'lucide-react';

// ── Exact Sizes from Cutting Format Sheet ──────────────────────────────────
const ALL_SIZES = ['18', '20', '22', '24', '26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48'];
const DEFAULT_ACTIVE_SIZES = ['38', '40', '42', '44'];

// ── Exact 32 Operations + Bartek from Style Rate Sheet (Total = ₹35.25/pc) ─
interface OperationRate {
  id: string;
  op_name: string;
  rates: Record<string, number>;
}

const DEFAULT_STYLES = ['W.D.P 006', 'W.D.P 007', 'W.D.P 005'];

const DEFAULT_OPERATIONS: OperationRate[] = [
  { id: 'op-1', op_name: 'OVERLOCK FRONT POCKET', rates: { 'W.D.P 006': 1.2, 'W.D.P 007': 1.2, 'W.D.P 005': 1.2 } },
  { id: 'op-2', op_name: 'POCKET FRONT DOUBLE ZIPPER', rates: { 'W.D.P 006': 5.0, 'W.D.P 007': 5.0, 'W.D.P 005': 5.0 } },
  { id: 'op-3', op_name: 'SIDE POCKET BRAND LABEL TAKING', rates: { 'W.D.P 006': 1.5, 'W.D.P 007': 1.5, 'W.D.P 005': 1.5 } },
  { id: 'op-4', op_name: 'FRONT RISE COVER SEAM', rates: { 'W.D.P 006': 0.55, 'W.D.P 007': 0.55, 'W.D.P 005': 0.55 } },
  { id: 'op-5', op_name: 'OVERLOCK BACK YOKE', rates: { 'W.D.P 006': 1.0, 'W.D.P 007': 1.0, 'W.D.P 005': 1.0 } },
  { id: 'op-6', op_name: 'BACK YOKE TOP STITCH', rates: { 'W.D.P 006': 1.0, 'W.D.P 007': 1.0, 'W.D.P 005': 1.0 } },
  { id: 'op-7', op_name: 'OVERLOCK BACK RISE', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-8', op_name: 'SIZE LABEL ATTACH', rates: { 'W.D.P 006': 0.5, 'W.D.P 007': 0.5, 'W.D.P 005': 0.5 } },
  { id: 'op-9', op_name: 'BACK RISE COVER SEAM', rates: { 'W.D.P 006': 0.55, 'W.D.P 007': 0.55, 'W.D.P 005': 0.55 } },
  { id: 'op-10', op_name: 'SIDE JOINT', rates: { 'W.D.P 006': 2.5, 'W.D.P 007': 2.5, 'W.D.P 005': 2.5 } },
  { id: 'op-11', op_name: 'OVERLOCK SIDE', rates: { 'W.D.P 006': 1.3, 'W.D.P 007': 1.3, 'W.D.P 005': 1.3 } },
  { id: 'op-12', op_name: 'OVERLOCK SIDE SHORT', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-13', op_name: 'SIDE COVER SEAM', rates: { 'W.D.P 006': 1.3, 'W.D.P 007': 1.3, 'W.D.P 005': 1.3 } },
  { id: 'op-14', op_name: 'SIDE COVER SEAM SHORT', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-15', op_name: 'ELASTIC CUTTING', rates: { 'W.D.P 006': 0.25, 'W.D.P 007': 0.25, 'W.D.P 005': 0.25 } },
  { id: 'op-16', op_name: 'ELASTIC JOINT', rates: { 'W.D.P 006': 0.5, 'W.D.P 007': 0.5, 'W.D.P 005': 0.5 } },
  { id: 'op-17', op_name: 'BUTTON HOLE MARKING', rates: { 'W.D.P 006': 0.2, 'W.D.P 007': 0.2, 'W.D.P 005': 0.2 } },
  { id: 'op-18', op_name: 'BUTTON HOLE', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-19', op_name: 'BELT JOINT', rates: { 'W.D.P 006': 0.6, 'W.D.P 007': 0.6, 'W.D.P 005': 0.6 } },
  { id: 'op-20', op_name: 'RIB JOINT', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-21', op_name: 'RIB TURN', rates: { 'W.D.P 006': 0.3, 'W.D.P 007': 0.3, 'W.D.P 005': 0.3 } },
  { id: 'op-22', op_name: 'WAIST BAND MAKING', rates: { 'W.D.P 006': 1.5, 'W.D.P 007': 1.5, 'W.D.P 005': 1.5 } },
  { id: 'op-23', op_name: 'BELT ATTACH', rates: { 'W.D.P 006': 2.5, 'W.D.P 007': 2.5, 'W.D.P 005': 2.5 } },
  { id: 'op-24', op_name: 'OVERLOCK INSEAM', rates: { 'W.D.P 006': 1.2, 'W.D.P 007': 1.2, 'W.D.P 005': 1.2 } },
  { id: 'op-25', op_name: 'OVERLOCK INSEAM SHORT', rates: { 'W.D.P 006': 0.8, 'W.D.P 007': 0.8, 'W.D.P 005': 0.8 } },
  { id: 'op-26', op_name: 'OVERLOCK WAIST BAND', rates: { 'W.D.P 006': 1.0, 'W.D.P 007': 1.0, 'W.D.P 005': 1.0 } },
  { id: 'op-27', op_name: 'RIB ATTACH', rates: { 'W.D.P 006': 1.3, 'W.D.P 007': 1.3, 'W.D.P 005': 1.3 } },
  { id: 'op-28', op_name: 'WAIST BELT KANSAI', rates: { 'W.D.P 006': 1.25, 'W.D.P 007': 1.25, 'W.D.P 005': 1.25 } },
  { id: 'op-29', op_name: 'WAIST BAND COVER SEAM TOP STITCH', rates: { 'W.D.P 006': 1.25, 'W.D.P 007': 1.25, 'W.D.P 005': 1.25 } },
  { id: 'op-30', op_name: 'BOTTOM HEM', rates: { 'W.D.P 006': 1.5, 'W.D.P 007': 1.5, 'W.D.P 005': 1.5 } },
  { id: 'op-31', op_name: 'PICS PALTI', rates: { 'W.D.P 006': 0.2, 'W.D.P 007': 0.2, 'W.D.P 005': 0.2 } },
  { id: 'op-32', op_name: 'DORIE FIDING', rates: { 'W.D.P 006': 0.5, 'W.D.P 007': 0.5, 'W.D.P 005': 0.5 } },
  { id: 'op-33', op_name: 'BARTEK (EXTRA)', rates: { 'W.D.P 006': 0.15, 'W.D.P 007': 0.15, 'W.D.P 005': 0.15 } },
];

interface CuttingRow {
  id: string;
  colour: string;
  width: string;
  roll_no: string;
  sizes: Record<string, number>;
  avg: string;
}

interface OperatorSplit {
  id: string;
  operator_name: string;
  qty: number;
  verified?: boolean;
}

interface ChallanRecord {
  id: string;
  challan_no: string;
  date: string;
  brand: string;
  style_name: string;
  style_code: string;
  style_description: string;
  fabric_no: string;
  fabric_batch: string;
  fabric_shrinkage: string;
  balance_fabric_qty: string;
  cutting_master: string;
  line_incharge: string;
  hod: string;
  rows: CuttingRow[];
  // Map of operation_id -> list of operator allocations
  allocations: Record<string, OperatorSplit[]>;
}

interface OperatorPayment {
  id: string;
  date: string;
  operator_name: string;
  amount: number;
  mode: string;
  notes: string;
}

const SAMPLE_CHALLAN_1096: ChallanRecord = {
  id: 'CH-1096',
  challan_no: '1096',
  date: '2026-11-21',
  brand: 'Weekday',
  style_name: 'W.D.M. P#006',
  style_code: 'W.D.P 006',
  style_description: 'Bottom Rib',
  fabric_no: '4 way',
  fabric_batch: 'Fabric Bath #006 + #007',
  fabric_shrinkage: '',
  balance_fabric_qty: '',
  cutting_master: 'Surjan',
  line_incharge: 'Rahman',
  hod: 'Verified',
  rows: [
    { id: 'r1', colour: 'Black', width: '', roll_no: '', sizes: { '38': 22, '40': 22, '44': 22 }, avg: '' },
    { id: 'r2', colour: 'M. Gray', width: '', roll_no: '', sizes: { '38': 20, '40': 20, '44': 20 }, avg: '' },
    { id: 'r3', colour: 'L. Gray', width: '', roll_no: '', sizes: { '38': 22, '40': 22, '44': 22 }, avg: '' },
    { id: 'r4', colour: 'N. Blue', width: '', roll_no: '', sizes: { '38': 20, '40': 20, '44': 20 }, avg: '' },
    { id: 'r5', colour: 'D. Gray', width: '', roll_no: '', sizes: { '38': 20, '40': 20, '44': 20 }, avg: '' },
    { id: 'r6', colour: 'Olive', width: '', roll_no: '', sizes: { '38': 18, '40': 18, '44': 18 }, avg: '' },
  ],
  allocations: {
    'op-1': [
      { id: 'a1', operator_name: 'Supriya', qty: 166, verified: true },
      { id: 'a2', operator_name: 'Urmila', qty: 116, verified: true },
      { id: 'a3', operator_name: 'Urmila (R)', qty: 84, verified: true },
    ],
    'op-2': [
      { id: 'a4', operator_name: 'Laxmi', qty: 66, verified: true },
      { id: 'a5', operator_name: 'Depali', qty: 94, verified: true },
      { id: 'a6', operator_name: 'Urmila', qty: 96, verified: true },
      { id: 'a7', operator_name: 'Khushboo', qty: 110, verified: true },
    ],
    'op-3': [
      { id: 'a8', operator_name: 'Khushboo', qty: 192, verified: true },
      { id: 'a9', operator_name: 'Vaishakhi', qty: 174, verified: true },
    ],
    'op-5': [{ id: 'a10', operator_name: 'Suman', qty: 366, verified: true }],
    'op-7': [{ id: 'a11', operator_name: 'Suman', qty: 366, verified: true }],
    'op-8': [{ id: 'a12', operator_name: 'Amrita', qty: 366, verified: true }],
    'op-10': [
      { id: 'a13', operator_name: 'Madhuri', qty: 102, verified: true },
      { id: 'a14', operator_name: 'Khushboo', qty: 132, verified: true },
      { id: 'a15', operator_name: 'Lalita', qty: 132, verified: true },
    ],
    'op-11': [{ id: 'a16', operator_name: 'Anjali', qty: 366, verified: true }],
    'op-13': [{ id: 'a17', operator_name: 'Suman', qty: 366, verified: true }],
    'op-15': [{ id: 'a18', operator_name: 'Poonam', qty: 366, verified: true }],
    'op-16': [{ id: 'a19', operator_name: 'Poonam', qty: 366, verified: true }],
    'op-17': [{ id: 'a20', operator_name: 'Supriya', qty: 366, verified: true }],
    'op-18': [{ id: 'a21', operator_name: 'Supriya', qty: 366, verified: true }],
    'op-19': [{ id: 'a22', operator_name: 'Amrita', qty: 366, verified: true }],
    'op-20': [
      { id: 'a23', operator_name: 'Laxmi', qty: 132, verified: true },
      { id: 'a24', operator_name: 'Supriya', qty: 234, verified: true },
    ],
    'op-21': [{ id: 'a25', operator_name: 'Supriya', qty: 366, verified: true }],
    'op-22': [{ id: 'a26', operator_name: 'Khushboo', qty: 366, verified: true }],
    'op-23': [{ id: 'a27', operator_name: 'Nusrat', qty: 366, verified: true }],
    'op-24': [{ id: 'a28', operator_name: 'Lalita', qty: 366, verified: true }],
    'op-26': [{ id: 'a29', operator_name: 'Suman', qty: 366, verified: true }],
    'op-27': [{ id: 'a30', operator_name: 'Suman', qty: 366, verified: true }],
    'op-28': [{ id: 'a31', operator_name: 'Mamta', qty: 366, verified: true }],
    'op-29': [{ id: 'a32', operator_name: 'Mamta', qty: 366, verified: true }],
    'op-30': [{ id: 'a33', operator_name: 'Baby', qty: 366, verified: true }],
    'op-31': [{ id: 'a34', operator_name: 'Rinki', qty: 366, verified: true }],
    'op-32': [{ id: 'a35', operator_name: 'Namita', qty: 366, verified: true }],
  },
};

const STORAGE_KEY = 'linestitch_vercel_demo_v2';

interface AttendanceRecord {
  id: string;
  date: string;
  employee_name: string;
  punch_in: string;
  punch_out?: string;
  hours?: string;
  distance_m: number;
  status: 'Present' | 'Late';
}

interface FactoryGeofence {
  factory_name: string;
  lat: number;
  lng: number;
  radius_m: number;
  shift_start: string;
}

const DEFAULT_GEOFENCE: FactoryGeofence = {
  factory_name: 'Main Stitching Unit (Ludhiana)',
  lat: 30.901,
  lng: 75.8573,
  radius_m: 150,
  shift_start: '09:30',
};

const TODAY_STR = new Date().toISOString().slice(0, 10);
const SAMPLE_ATTENDANCE: AttendanceRecord[] = [
  { id: 'ATT-1', date: TODAY_STR, employee_name: 'Suman', punch_in: '09:18', punch_out: '18:05', hours: '8h 47m', distance_m: 18, status: 'Present' },
  { id: 'ATT-2', date: TODAY_STR, employee_name: 'Khushboo', punch_in: '09:25', punch_out: '18:02', hours: '8h 37m', distance_m: 34, status: 'Present' },
  { id: 'ATT-3', date: TODAY_STR, employee_name: 'Supriya', punch_in: '09:46', distance_m: 42, status: 'Late' },
  { id: 'ATT-4', date: TODAY_STR, employee_name: 'Urmila', punch_in: '09:12', distance_m: 11, status: 'Present' },
];

const SAMPLE_PAYMENTS: OperatorPayment[] = [
  { id: 'OPAY-101', date: '2026-11-22', operator_name: 'Suman', amount: 1500, mode: 'Cash', notes: 'Part payment Challan #1096' },
  { id: 'OPAY-102', date: '2026-11-22', operator_name: 'Khushboo', amount: 1000, mode: 'UPI / NEFT', notes: 'Advance on #1096' },
];

const getRowTotal = (row: CuttingRow) =>
  Object.values(row.sizes || {}).reduce((s, v) => s + (Number(v) || 0), 0);

const getChallanTotal = (ch: ChallanRecord) =>
  (ch.rows || []).reduce((s, r) => s + getRowTotal(r), 0);

export default function LineProductionDemoPage() {
  const [activeTab, setActiveTab] = useState<'cutting' | 'operations' | 'rates' | 'payroll' | 'attendance' | 'scanner'>('cutting');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState('');

  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [operations, setOperations] = useState<OperationRate[]>(DEFAULT_OPERATIONS);
  const [payments, setPayments] = useState<OperatorPayment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [geofence, setGeofence] = useState<FactoryGeofence>(DEFAULT_GEOFENCE);
  const [selectedChallanId, setSelectedChallanId] = useState<string>('');

  // Attendance Punch States (Secret PIN + Real GPS)
  const [attEmployees, setAttEmployees] = useState<{ id: string; name: string; pin: string }[]>([]);
  const [attPinInput, setAttPinInput] = useState('');
  const [newAttEmpName, setNewAttEmpName] = useState('');
  const [newAttEmpPin, setNewAttEmpPin] = useState('');
  const [attDateFilter, setAttDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [isPunching, setIsPunching] = useState(false);
  const [attError, setAttError] = useState('');

  const matchedAttEmployee = useMemo(
    () => attEmployees.find((e) => e.pin === attPinInput.trim()) || null,
    [attEmployees, attPinInput]
  );

  // Create Cutting Sheet Modal
  const [showCuttingModal, setShowCuttingModal] = useState(false);
  const [newChNo, setNewChNo] = useState('');
  const [newChDate, setNewChDate] = useState(new Date().toISOString().slice(0, 10));
  const [newChBrand, setNewChBrand] = useState('');
  const [newChStyleName, setNewChStyleName] = useState('');
  const [newChStyleCode, setNewChStyleCode] = useState('W.D.P 006');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFabric, setNewChFabric] = useState('');
  const [newChBatch, setNewChBatch] = useState('');
  const [newChMaster, setNewChMaster] = useState('');
  const [newChRows, setNewChRows] = useState<CuttingRow[]>([
    { id: 'nr1', colour: '', width: '', roll_no: '', sizes: { '38': 0, '40': 0, '44': 0 }, avg: '' },
  ]);

  // Add Operator Split Modal
  const [allocModalOp, setAllocModalOp] = useState<OperationRate | null>(null);
  const [allocOpName, setAllocOpName] = useState('');
  const [allocQty, setAllocQty] = useState('');

  // Pay Operator Modal
  const [payOperator, setPayOperator] = useState<{ name: string; earned: number; paid: number; due: number } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payNotes, setPayNotes] = useState('');
  const [printParchi, setPrintParchi] = useState<OperatorPayment | null>(null);

  // Add Operation Modal
  const [newOpName, setNewOpName] = useState('');
  const [newOpRate, setNewOpRate] = useState('');

  // AI Scanner
  const [scanType, setScanType] = useState<'cutting' | 'operations'>('cutting');
  const [scanImage, setScanImage] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanError, setScanError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const isHydrated = useRef(false);

  // Load/Save local-only demo state
  useEffect(() => {
    try {
      localStorage.removeItem('line_erp_demo_v1');
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.challans)) setChallans(parsed.challans);
        if (Array.isArray(parsed.operations)) setOperations(parsed.operations);
        if (Array.isArray(parsed.payments)) setPayments(parsed.payments);
        if (Array.isArray(parsed.attendance)) setAttendance(parsed.attendance);
        if (Array.isArray(parsed.attEmployees)) setAttEmployees(parsed.attEmployees);
        if (parsed.geofence) setGeofence(parsed.geofence);
        if (parsed.selectedChallanId) setSelectedChallanId(parsed.selectedChallanId);
      }
    } catch {}
    isHydrated.current = true;
  }, []);

  useEffect(() => {
    if (!isHydrated.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ challans, operations, payments, attendance, attEmployees, geofence, selectedChallanId })
      );
    } catch {}
  }, [challans, operations, payments, attendance, attEmployees, geofence, selectedChallanId]);

  const activeChallan = useMemo(
    () => challans.find((c) => c.id === selectedChallanId) || challans[0] || null,
    [challans, selectedChallanId]
  );

  // Dynamic size columns present on active challan (supports S/M/L/XL, 30/34, 38/40/44, etc.)
  const activeSizes = useMemo(() => {
    if (!activeChallan) return DEFAULT_ACTIVE_SIZES;
    const keys = new Set<string>();
    activeChallan.rows.forEach((r) => {
      Object.entries(r.sizes || {}).forEach(([k, v]) => {
        if (Number(v) > 0 || DEFAULT_ACTIVE_SIZES.includes(k)) keys.add(k);
      });
    });
    return keys.size > 0 ? Array.from(keys) : DEFAULT_ACTIVE_SIZES;
  }, [activeChallan]);

  // Known operator names for quick-pick chips in Assign modal
  const knownOperators = useMemo(() => {
    const names = new Set<string>();
    attEmployees.forEach((e) => names.add(e.name));
    challans.forEach((ch) => {
      Object.values(ch.allocations || {}).forEach((splits) => {
        splits.forEach((sp) => {
          if (sp.operator_name?.trim()) names.add(sp.operator_name.trim());
        });
      });
    });
    return Array.from(names);
  }, [attEmployees, challans]);

  // Style total per piece
  const styleTotalRate = useMemo(() => {
    const code = activeChallan?.style_code || 'W.D.P 006';
    return operations.reduce((s, op) => s + (Number(op.rates[code]) || 0), 0);
  }, [operations, activeChallan]);

  // Aggregate operator wages across all challans
  const operatorLedger = useMemo(() => {
    const map: Record<string, { name: string; totalPcs: number; opsCount: number; earned: number; paid: number }> = {};

    challans.forEach((ch) => {
      Object.entries(ch.allocations || {}).forEach(([opId, splits]) => {
        const op = operations.find((o) => o.id === opId);
        const rate = op ? Number(op.rates[ch.style_code]) || 0 : 0;
        splits.forEach((sp) => {
          const key = sp.operator_name.trim();
          if (!key) return;
          if (!map[key]) {
            map[key] = { name: key, totalPcs: 0, opsCount: 0, earned: 0, paid: 0 };
          }
          map[key].totalPcs += Number(sp.qty) || 0;
          map[key].opsCount += 1;
          map[key].earned += (Number(sp.qty) || 0) * rate;
        });
      });
    });

    payments.forEach((p) => {
      const key = p.operator_name.trim();
      if (!map[key]) {
        map[key] = { name: key, totalPcs: 0, opsCount: 0, earned: 0, paid: 0 };
      }
      map[key].paid += Number(p.amount) || 0;
    });

    return Object.values(map)
      .map((o) => ({
        ...o,
        earned: Math.round(o.earned * 100) / 100,
        paid: Math.round(o.paid * 100) / 100,
        due: Math.round((o.earned - o.paid) * 100) / 100,
      }))
      .sort((a, b) => b.earned - a.earned);
  }, [challans, operations, payments]);

  const handleLoadSample = () => {
    setChallans([SAMPLE_CHALLAN_1096]);
    setOperations(DEFAULT_OPERATIONS);
    setPayments(SAMPLE_PAYMENTS);
    setAttendance(SAMPLE_ATTENDANCE);
    setGeofence(DEFAULT_GEOFENCE);
    setSelectedChallanId('CH-1096');
    showToast('Loaded Sample Challan #1096 + Attendance Demo');
  };

  const handleResetZero = () => {
    setChallans([]);
    setOperations([]);
    setPayments([]);
    setAttendance([]);
    setSelectedChallanId('');
    showToast('Reset all data to zero');
  };

  const handleSetFactoryCurrentLocation = () => {
    if (!navigator.geolocation) {
      showToast('GPS not supported in this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeofence((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        showToast('Factory GPS location updated to your current position!');
      },
      (err) => showToast(`Location error: ${err.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const calcHours = (inTime: string, outTime: string) => {
    const [ih, im] = inTime.split(':').map(Number);
    const [oh, om] = outTime.split(':').map(Number);
    const mins = Math.max(0, oh * 60 + om - (ih * 60 + im));
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  const handlePunch = async (type: 'in' | 'out') => {
    if (!matchedAttEmployee) {
      setAttError('Please enter a valid Employee Secret PIN first.');
      showToast('Enter valid Secret PIN');
      return;
    }
    setIsPunching(true);
    setAttError('');

    const verifyWithCoords = async (empLat: number, empLng: number) => {
      try {
        const res = await fetch('/api/line-production/attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employee_name: matchedAttEmployee.name,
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
          showToast(json.error || 'Punch rejected');
          return;
        }

        const today = json.date;
        const timeNow = json.time;
        if (type === 'in') {
          const isLate = timeNow > geofence.shift_start;
          const rec: AttendanceRecord = {
            id: `ATT-${Date.now().toString().slice(-4)}`,
            date: today,
            employee_name: json.employee_name,
            punch_in: timeNow,
            distance_m: json.distance_m,
            status: isLate ? 'Late' : 'Present',
          };
          setAttendance((prev) => [rec, ...prev]);
          setAttPinInput('');
          showToast(`Punched IN: ${json.employee_name} at ${timeNow} (${json.distance_m}m from factory)`);
        } else {
          const existingIdx = attendance.findIndex(
            (a) => a.date === today && a.employee_name.toLowerCase() === json.employee_name.toLowerCase() && !a.punch_out
          );
          if (existingIdx === -1) {
            setAttError(`No open Punch-In found for ${json.employee_name} today.`);
            return;
          }
          setAttendance((prev) =>
            prev.map((a, idx) =>
              idx === existingIdx
                ? { ...a, punch_out: timeNow, hours: calcHours(a.punch_in, timeNow) }
                : a
            )
          );
          setAttPinInput('');
          showToast(`Punched OUT: ${json.employee_name} at ${timeNow} (${json.distance_m}m from factory)`);
        }
      } finally {
        setIsPunching(false);
      }
    };

    if (!navigator.geolocation) {
      setIsPunching(false);
      setAttError('GPS not supported in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => verifyWithCoords(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        setIsPunching(false);
        setAttError(`GPS Permission Required: ${err.message}. Please enable Location Services in your browser.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCreateChallan = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNo = newChNo.trim();
    if (challans.some((c) => c.challan_no.trim().toLowerCase() === cleanNo.toLowerCase())) {
      showToast(`Challan #${cleanNo} already exists! Duplicate challans are not allowed.`);
      return;
    }
    const id = `CH-${cleanNo}-${Date.now().toString().slice(-3)}`;
    const created: ChallanRecord = {
      id,
      challan_no: newChNo,
      date: newChDate,
      brand: newChBrand,
      style_name: newChStyleName,
      style_code: newChStyleCode,
      style_description: newChDesc,
      fabric_no: newChFabric,
      fabric_batch: newChBatch,
      fabric_shrinkage: '',
      balance_fabric_qty: '',
      cutting_master: newChMaster || 'Master',
      line_incharge: '',
      hod: '',
      rows: newChRows,
      allocations: {},
    };
    setChallans((prev) => [created, ...prev]);
    setSelectedChallanId(id);
    setShowCuttingModal(false);
    showToast(`Cutting Challan #${newChNo} created (${getChallanTotal(created)} pcs)`);
  };

  const handleAddAllocation = () => {
    if (!activeChallan || !allocModalOp || !allocOpName.trim()) return;
    const qty = Number(allocQty) || 0;
    const challanQty = getChallanTotal(activeChallan);
    const existing = activeChallan.allocations[allocModalOp.id] || [];
    const currentSum = existing.reduce((s, a) => s + a.qty, 0);
    const remaining = Math.max(0, challanQty - currentSum);

    if (qty <= 0) {
      showToast('Enter a quantity greater than 0');
      return;
    }
    if (qty > remaining) {
      showToast(`Exceeds Challan Qty! Only ${remaining} pcs left for ${allocModalOp.op_name}`);
      return;
    }

    const updated = challans.map((c) => {
      if (c.id !== activeChallan.id) return c;
      return {
        ...c,
        allocations: {
          ...c.allocations,
          [allocModalOp.id]: [
            ...existing,
            { id: `al-${Date.now()}`, operator_name: allocOpName.trim(), qty, verified: true },
          ],
        },
      };
    });
    setChallans(updated);
    setAllocModalOp(null);
    setAllocOpName('');
    setAllocQty('');
    showToast(`Assigned ${qty} pcs of ${allocModalOp.op_name} to ${allocOpName.trim()}`);
  };

  const handleRemoveAllocation = (opId: string, splitId: string) => {
    if (!activeChallan) return;
    setChallans((prev) =>
      prev.map((c) =>
        c.id !== activeChallan.id
          ? c
          : {
              ...c,
              allocations: {
                ...c.allocations,
                [opId]: (c.allocations[opId] || []).filter((s) => s.id !== splitId),
              },
            }
      )
    );
  };

  const handleUploadScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file always triggers onChange
    e.target.value = '';
    if (!file) return;
    setScanError('');
    setScanResult(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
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
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          setScanImage(canvas.toDataURL('image/jpeg', 0.82));
        } else {
          setScanImage(dataUrl);
        }
      };
      img.onerror = () => setScanImage(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRunScan = async () => {
    if (!scanImage) return;
    setIsScanning(true);
    setScanResult(null);
    setScanError('');
    try {
      const res = await fetch('/api/line-production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: scanImage, sheetType: scanType }),
      });
      const text = await res.text();
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        setScanError(`Server error (${res.status}): ${text.slice(0, 120)}`);
        showToast(`Scan failed (${res.status})`);
        return;
      }
      if (json.success) {
        setScanResult(json.data);
        showToast('AI Sheet Scan complete!');
      } else {
        setScanError(json.error || 'AI scan failed');
        showToast(json.error || 'AI scan failed');
      }
    } catch (err: any) {
      setScanError(err.message || 'Network/scan error');
      showToast(err.message || 'Scan error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleImportScannedCutting = (replaceExisting = false) => {
    if (!scanResult || scanType !== 'cutting') return;
    const chNo = String(scanResult.challan_no || Date.now().toString().slice(-4)).trim();
    const existing = challans.find((c) => c.challan_no.trim().toLowerCase() === chNo.toLowerCase());
    const rows: CuttingRow[] = (scanResult.rows || []).map((r: any, i: number) => ({
      id: `sr-${Date.now()}-${i}`,
      colour: r.colour || 'Assorted',
      width: r.width || '',
      roll_no: r.roll_no || '',
      sizes: r.sizes || {},
      avg: r.avg || '',
    }));

    if (existing && replaceExisting) {
      setChallans((prev) =>
        prev.map((c) =>
          c.id !== existing.id
            ? c
            : {
                ...c,
                date: scanResult.date || c.date,
                brand: scanResult.brand || c.brand,
                style_name: scanResult.style_name || c.style_name,
                style_description: scanResult.style_description || c.style_description,
                fabric_no: scanResult.fabric_no || c.fabric_no,
                fabric_batch: scanResult.fabric_batch || c.fabric_batch,
                fabric_shrinkage: scanResult.fabric_shrinkage || c.fabric_shrinkage,
                balance_fabric_qty: scanResult.balance_fabric_qty || c.balance_fabric_qty,
                rows,
              }
        )
      );
      setSelectedChallanId(existing.id);
      setScanResult(null);
      setScanImage(null);
      setActiveTab('cutting');
      showToast(`Updated Challan #${chNo} (${rows.reduce((s, r) => s + getRowTotal(r), 0)} pcs)!`);
      return;
    }

    const id = `CH-${chNo}-${Date.now().toString().slice(-3)}`;
    const matchedStyle = DEFAULT_STYLES.find((s) =>
      String(scanResult.style_code || '').toUpperCase().includes(s)
    );
    const rec: ChallanRecord = {
      id,
      challan_no: chNo,
      date: scanResult.date || new Date().toISOString().slice(0, 10),
      brand: scanResult.brand || '',
      style_name: scanResult.style_name || '',
      style_code: matchedStyle || 'W.D.P 006',
      style_description: scanResult.style_description || '',
      fabric_no: scanResult.fabric_no || '',
      fabric_batch: scanResult.fabric_batch || '',
      fabric_shrinkage: scanResult.fabric_shrinkage || '',
      balance_fabric_qty: scanResult.balance_fabric_qty || '',
      cutting_master: scanResult.cutting_master || '',
      line_incharge: scanResult.line_incharge || '',
      hod: scanResult.hod || '',
      rows,
      allocations: {},
    };
    setChallans((prev) => [rec, ...prev]);
    setSelectedChallanId(id);
    setScanResult(null);
    setScanImage(null);
    setActiveTab('cutting');
    showToast(`Imported Scanned Challan #${chNo} (${getChallanTotal(rec)} pcs)!`);
  };

  const handleImportScannedOperations = () => {
    if (!scanResult || scanType !== 'operations') return;
    const chNo = String(scanResult.challan_no || '').trim();
    const targetChallan =
      (chNo ? challans.find((c) => c.challan_no.trim().toLowerCase() === chNo.toLowerCase()) : null) ||
      activeChallan;

    if (!targetChallan) {
      showToast('Create or import a Cutting Challan first');
      return;
    }

    const nextOps = [...operations];
    const nextAllocations: Record<string, OperatorSplit[]> = { ...(targetChallan.allocations || {}) };
    let importedCount = 0;

    (scanResult.operations || []).forEach((scannedOp: any, idx: number) => {
      const rawName = String(scannedOp.op_name || '').trim();
      if (!rawName) return;
      let matchedOp = nextOps.find(
        (o) =>
          o.op_name.toUpperCase() === rawName.toUpperCase() ||
          o.op_name.toUpperCase().includes(rawName.toUpperCase()) ||
          rawName.toUpperCase().includes(o.op_name.toUpperCase())
      );
      if (!matchedOp) {
        const r = Number(scannedOp.rate) || 0;
        matchedOp = {
          id: `op-scan-${Date.now()}-${idx}`,
          op_name: rawName.toUpperCase(),
          rates: { 'W.D.P 006': r, 'W.D.P 007': r, 'W.D.P 005': r },
        };
        nextOps.push(matchedOp);
      }

      const splits: OperatorSplit[] = (scannedOp.allocations || [])
        .filter((a: any) => a?.operator_name && Number(a.qty) > 0)
        .map((a: any, aIdx: number) => ({
          id: `al-scan-${Date.now()}-${idx}-${aIdx}`,
          operator_name: String(a.operator_name).trim(),
          qty: Number(a.qty) || 0,
          verified: true,
        }));

      if (splits.length > 0) {
        nextAllocations[matchedOp.id] = splits;
        importedCount += splits.length;
      }
    });

    setOperations(nextOps);
    setChallans((prev) =>
      prev.map((c) => (c.id === targetChallan.id ? { ...c, allocations: nextAllocations } : c))
    );
    setSelectedChallanId(targetChallan.id);
    setScanResult(null);
    setScanImage(null);
    setActiveTab('operations');
    showToast(`Imported ${importedCount} operator splits into Challan #${targetChallan.challan_no}!`);
  };

  const handleDeleteChallan = (challanId: string, challanNo: string) => {
    const remaining = challans.filter((c) => c.id !== challanId);
    setChallans(remaining);
    if (selectedChallanId === challanId) {
      setSelectedChallanId(remaining[0]?.id || '');
    }
    showToast(`Deleted Challan #${challanNo}`);
  };

  const NAV = [
    { id: 'cutting', label: 'Cutting Format', icon: Scissors },
    { id: 'operations', label: 'Operations & Splits', icon: ClipboardCheck },
    { id: 'rates', label: 'Style Rate Master', icon: FileSpreadsheet },
    { id: 'payroll', label: 'Operator Payroll', icon: Wallet },
    { id: 'attendance', label: 'Attendance (GPS)', icon: MapPin },
    { id: 'scanner', label: 'AI Sheet Scanner', icon: Sparkles },
  ] as const;

  return (
    <div className="min-h-screen flex bg-[#F0F2F7] text-slate-900" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      {toast && (
        <div className="fixed top-4 right-4 z-[300] flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold text-white bg-emerald-600">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full z-50 w-64 bg-[#0A0E1A] text-white flex flex-col transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-none">LineStitch ERP</div>
            <div className="text-[11px] text-indigo-300 mt-1">Piece-Rate &amp; Cutting Demo</div>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="md:hidden ml-auto text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Client Format Demo
          </div>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-indigo-500/20 text-indigo-200 border-l-2 border-indigo-400' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            onClick={handleLoadSample}
            className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition"
          >
            Load Sample #1096
          </button>
          <button
            onClick={handleResetZero}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Zero
          </button>
          <div className="text-[10px] text-center text-slate-500 pt-1">
            Isolated Local Demo · JobWork Pro unaffected
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 md:ml-64 flex flex-col min-h-screen pb-20 md:pb-8">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {NAV.find((n) => n.id === activeTab)?.label}
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Local Demo
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                Cutting Format + Operation Piece-Rate + Operator Split Checksum
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {challans.length > 0 && (
              <select
                value={activeChallan?.id || ''}
                onChange={(e) => setSelectedChallanId(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50"
              >
                {challans.map((c) => (
                  <option key={c.id} value={c.id}>
                    Challan #{c.challan_no} ({getChallanTotal(c)} pcs · {c.brand})
                  </option>
                ))}
              </select>
            )}
            <button
              onClick={() => setShowCuttingModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> New Cutting Sheet
            </button>
          </div>
        </header>

        {/* KPI Strip */}
        <div className="px-3 sm:px-6 pt-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Cutting Challans</div>
            <div className="text-xl font-black text-slate-900 mt-1">{challans.length}</div>
            <div className="text-[11px] text-indigo-600 mt-0.5">
              {activeChallan ? `Active: #${activeChallan.challan_no}` : 'Empty'}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Total Cut Qty</div>
            <div className="text-xl font-black text-slate-900 mt-1">
              {activeChallan ? getChallanTotal(activeChallan).toLocaleString('en-IN') : 0} pcs
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {activeChallan ? `${activeChallan.rows.length} colours` : '—'}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Stitching Cost / Pc</div>
            <div className="text-xl font-black text-emerald-600 mt-1">₹{styleTotalRate.toFixed(2)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{operations.length} operations</div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4">
            <div className="text-[11px] font-semibold text-slate-500">Operators Active</div>
            <div className="text-xl font-black text-amber-600 mt-1">{operatorLedger.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Due: ₹{operatorLedger.reduce((s, o) => s + Math.max(0, o.due), 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* ── VIEW 1: CUTTING FORMAT (SHEET 1) ───────────────────────────── */}
        {activeTab === 'cutting' && (
          <div className="px-3 sm:px-6 pt-4 space-y-4">
            {!activeChallan ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-3">
                <Scissors className="w-10 h-10 text-indigo-400 mx-auto" />
                <div className="text-sm font-bold">No Cutting Challans Yet</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Start from zero by clicking &ldquo;New Cutting Sheet&rdquo;, scan a sheet in AI Scanner, or load Sample Challan #1096.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button onClick={handleLoadSample} className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600">
                    Load Sample #1096
                  </button>
                  <button onClick={() => setShowCuttingModal(true)} className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200">
                    + New Cutting Sheet
                  </button>
                  <button
                    onClick={() => {
                      setScanType('cutting');
                      setScanResult(null);
                      setScanError('');
                      setActiveTab('scanner');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Scan Cutting Sheet
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Cutting Challans List */}
                <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 shadow-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">
                      All Cutting Challans ({challans.length})
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCuttingModal(true)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                      >
                        + New Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScanType('cutting');
                          setScanResult(null);
                          setScanError('');
                          setActiveTab('scanner');
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Scan Challan
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {challans.map((ch) => {
                      const isSelected = ch.id === activeChallan.id;
                      const totalPcs = getChallanTotal(ch);
                      const assignedOps = Object.values(ch.allocations || {}).filter((s) => s.length > 0).length;
                      return (
                        <div
                          key={ch.id}
                          onClick={() => setSelectedChallanId(ch.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-2 ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-slate-900">#{ch.challan_no}</span>
                              <span className="text-[10px] font-semibold text-slate-500">{ch.date}</span>
                            </div>
                            <div className="text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                              {ch.brand || '—'} {ch.style_name ? `· ${ch.style_name}` : ''}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-slate-500">
                              <span className="font-bold text-emerald-700">{totalPcs} pcs</span>
                              <span>· Master: <b className="text-slate-700">{ch.cutting_master || '—'}</b></span>
                              <span>· {assignedOps}/{operations.length} ops</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChallan(ch.id, ch.challan_no);
                            }}
                            title="Delete Challan"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 flex-shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                {/* Header matching Shree Balajee Cutting Format */}
                <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                        Cutting Format · S. No. #{activeChallan.challan_no}
                      </div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900">
                        {activeChallan.brand} — {activeChallan.style_name} ({activeChallan.style_description})
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 text-right text-xs">
                      <div>
                        <div className="font-bold text-slate-700">Date: {activeChallan.date}</div>
                        {activeChallan.fabric_batch && (
                          <div className="text-[11px] text-indigo-600 font-semibold">{activeChallan.fabric_batch}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setScanType('cutting');
                          setScanResult(null);
                          setScanError('');
                          setActiveTab('scanner');
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Scan Sheet 1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChallan(activeChallan.id, activeChallan.challan_no)}
                        title="Delete Challan"
                        className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Brand</span>
                      <span className="font-bold text-slate-800">{activeChallan.brand || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Style / Rate Code</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-bold text-slate-800">{activeChallan.style_name || '—'}</span>
                        <select
                          value={activeChallan.style_code}
                          onChange={(e) => {
                            const nextCode = e.target.value;
                            setChallans((prev) =>
                              prev.map((c) => (c.id === activeChallan.id ? { ...c, style_code: nextCode } : c))
                            );
                            showToast(`Updated Rate Code to ${nextCode}`);
                          }}
                          className="px-1.5 py-0.5 text-[11px] font-bold rounded-lg border border-slate-200 bg-white text-indigo-700"
                        >
                          {DEFAULT_STYLES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Fabric No.</span>
                      <span className="font-bold text-slate-800">{activeChallan.fabric_no || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Total Cut Qty</span>
                      <span className="font-black text-emerald-600 text-sm">{getChallanTotal(activeChallan)} pcs</span>
                    </div>
                  </div>
                </div>

                {/* Size Ratio Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-600">
                        <th className="px-3 py-2.5 text-left font-bold">S.No</th>
                        <th className="px-3 py-2.5 text-left font-bold">Colour / Fabric</th>
                        <th className="px-3 py-2.5 text-left font-bold">Width</th>
                        <th className="px-3 py-2.5 text-left font-bold">Roll No</th>
                        {activeSizes.map((sz) => (
                          <th key={sz} className="px-3 py-2.5 text-center font-bold bg-indigo-50/70 text-indigo-700">
                            Size {sz}
                          </th>
                        ))}
                        <th className="px-3 py-2.5 text-right font-bold bg-emerald-50 text-emerald-700">Total Cut Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeChallan.rows.map((r, idx) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 text-slate-400 font-mono">{idx + 1}</td>
                          <td className="px-3 py-2.5 font-bold text-slate-900">{r.colour}</td>
                          <td className="px-3 py-2.5 text-slate-500">{r.width || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-500">{r.roll_no || '—'}</td>
                          {activeSizes.map((sz) => (
                            <td key={sz} className="px-3 py-2.5 text-center font-semibold text-slate-700">
                              {r.sizes[sz] || '—'}
                            </td>
                          ))}
                          <td className="px-3 py-2.5 text-right font-black text-emerald-700">{getRowTotal(r)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white font-bold">
                        <td colSpan={4} className="px-3 py-2.5 text-right uppercase text-[11px] tracking-wider">
                          Grand Total
                        </td>
                        {activeSizes.map((sz) => (
                          <td key={sz} className="px-3 py-2.5 text-center">
                            {activeChallan.rows.reduce((s, r) => s + (Number(r.sizes[sz]) || 0), 0)}
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-right text-emerald-400 text-sm font-black">
                          {getChallanTotal(activeChallan)} pcs
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Signatures Footer (Editable) */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-500">
                  <label className="flex items-center gap-2">
                    <span className="whitespace-nowrap font-semibold">Cutting Master:</span>
                    <input
                      value={activeChallan.cutting_master || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setChallans((prev) =>
                          prev.map((c) => (c.id === activeChallan.id ? { ...c, cutting_master: val } : c))
                        );
                      }}
                      placeholder="Enter Cutting Master name"
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-bold text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="whitespace-nowrap font-semibold">Line Incharge:</span>
                    <input
                      value={activeChallan.line_incharge || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setChallans((prev) =>
                          prev.map((c) => (c.id === activeChallan.id ? { ...c, line_incharge: val } : c))
                        );
                      }}
                      placeholder="Enter Line Incharge"
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-bold text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <span className="whitespace-nowrap font-semibold">HOD:</span>
                    <input
                      value={activeChallan.hod || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setChallans((prev) =>
                          prev.map((c) => (c.id === activeChallan.id ? { ...c, hod: val } : c))
                        );
                      }}
                      placeholder="Enter HOD"
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-bold text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>
              </div>
              </div>
            )}
          </div>
        )}

        {/* ── VIEW 2: OPERATIONS & OPERATOR SPLITS (SHEET 2) ─────────────── */}
        {activeTab === 'operations' && (
          <div className="px-3 sm:px-6 pt-4 space-y-4">
            {!activeChallan ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-xs text-slate-500">
                Select or create a Cutting Challan first.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Challan Selector List */}
                <div className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 shadow-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">
                      Select Challan for Operations ({challans.length})
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScanType('operations');
                        setScanResult(null);
                        setScanError('');
                        setActiveTab('scanner');
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Scan Sheet 2
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {challans.map((ch) => {
                      const isSelected = ch.id === activeChallan.id;
                      const totalPcs = getChallanTotal(ch);
                      const assignedOps = Object.values(ch.allocations || {}).filter((s) => s.length > 0).length;
                      return (
                        <div
                          key={ch.id}
                          onClick={() => setSelectedChallanId(ch.id)}
                          className={`p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-slate-900">#{ch.challan_no}</span>
                            <span className="text-[10px] font-semibold text-slate-500">{ch.date}</span>
                          </div>
                          <div className="text-[11px] font-semibold text-slate-700 truncate mt-0.5">
                            {ch.brand || '—'} {ch.style_name ? `· ${ch.style_name}` : ''}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-slate-500">
                            <span className="font-bold text-emerald-700">{totalPcs} pcs</span>
                            <span>· {assignedOps}/{operations.length} ops assigned</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Challan #{activeChallan.challan_no} — Operation Splits ({getChallanTotal(activeChallan)} pcs Target)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Every operation&apos;s operator splits are checksum-verified against {getChallanTotal(activeChallan)} pcs
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-xs font-bold text-indigo-600">
                      Style {activeChallan.style_code} · Total Rate: ₹{styleTotalRate.toFixed(2)}/pc
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScanType('operations');
                        setScanResult(null);
                        setScanError('');
                        setActiveTab('scanner');
                      }}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Scan Sheet 2
                    </button>
                  </div>
                </div>

                {/* Assigned Operators Summary Bar */}
                {(() => {
                  const opTotals: Record<string, number> = {};
                  Object.values(activeChallan.allocations || {}).forEach((splits) => {
                    splits.forEach((sp) => {
                      const nm = sp.operator_name?.trim();
                      if (!nm) return;
                      opTotals[nm] = (opTotals[nm] || 0) + (Number(sp.qty) || 0);
                    });
                  });
                  const entries = Object.entries(opTotals);
                  return (
                    <div className="px-4 sm:px-5 py-2.5 bg-indigo-50/60 border-b border-slate-200 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-bold text-slate-700">Assigned Operators:</span>
                      {entries.length === 0 ? (
                        <span className="text-slate-400 italic">No operators assigned yet — click &ldquo;+ Assign&rdquo; or &ldquo;Scan Sheet 2&rdquo;.</span>
                      ) : (
                        entries.map(([name, total]) => (
                          <span
                            key={name}
                            className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-800 font-bold"
                          >
                            {name} ({total} pcs)
                          </span>
                        ))
                      )}
                    </div>
                  );
                })()}

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-500 uppercase text-[10px]">
                        <th className="px-3 py-2.5 text-left">Operation</th>
                        <th className="px-3 py-2.5 text-right">Rate</th>
                        <th className="px-3 py-2.5 text-left">Operator Splits (Qty)</th>
                        <th className="px-3 py-2.5 text-center">Checksum</th>
                        <th className="px-3 py-2.5 text-right">Assign</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {operations.map((op) => {
                        const splits = activeChallan.allocations[op.id] || [];
                        const target = getChallanTotal(activeChallan);
                        const sum = splits.reduce((s, a) => s + a.qty, 0);
                        const rate = Number(op.rates[activeChallan.style_code]) || 0;
                        const matched = sum === target && target > 0;
                        const over = sum > target;

                        return (
                          <tr key={op.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5 font-bold text-slate-900">{op.op_name}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">₹{rate.toFixed(2)}</td>
                            <td className="px-3 py-2.5">
                              {splits.length === 0 ? (
                                <span className="text-slate-400 italic">Unassigned</span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {splits.map((sp) => (
                                    <span
                                      key={sp.id}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold"
                                    >
                                      {sp.operator_name}: <b>{sp.qty}</b>
                                      <button
                                        onClick={() => handleRemoveAllocation(op.id, sp.id)}
                                        className="text-rose-500 hover:text-rose-700 ml-0.5"
                                        title="Remove"
                                      >
                                        ×
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  matched
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : over
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {sum} / {target} {matched ? '✓' : over ? 'OVER!' : 'Pending'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                onClick={() => {
                                  setAllocModalOp(op);
                                  setAllocOpName('');
                                  setAllocQty(String(Math.max(0, target - sum)));
                                }}
                                disabled={sum >= target}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-indigo-600 disabled:opacity-40"
                              >
                                + Assign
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
            )}
          </div>
        )}

        {/* ── VIEW 3: STYLE OPERATION RATE MASTER ────────────────────────── */}
        {activeTab === 'rates' && (
          <div className="px-3 sm:px-6 pt-4 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-44">
                <label className="text-[11px] font-bold text-slate-600 block mb-1">New Operation Name</label>
                <input
                  value={newOpName}
                  onChange={(e) => setNewOpName(e.target.value)}
                  placeholder="e.g. POCKET BARTACK"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div className="w-32">
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Rate (₹/pc)</label>
                <input
                  type="number"
                  step="0.05"
                  value={newOpRate}
                  onChange={(e) => setNewOpRate(e.target.value)}
                  placeholder="0.50"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <button
                onClick={() => {
                  if (!newOpName.trim()) return;
                  const r = Number(newOpRate) || 0;
                  setOperations((prev) => [
                    ...prev,
                    {
                      id: `op-${Date.now()}`,
                      op_name: newOpName.trim().toUpperCase(),
                      rates: { 'W.D.P 006': r, 'W.D.P 007': r, 'W.D.P 005': r },
                    },
                  ]);
                  setNewOpName('');
                  setNewOpRate('');
                  showToast('Added operation to Rate Master');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600"
              >
                + Add Operation
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600">
                      <th className="px-4 py-3 text-left font-bold">#</th>
                      <th className="px-4 py-3 text-left font-bold">Operation</th>
                      {DEFAULT_STYLES.map((st) => (
                        <th key={st} className="px-4 py-3 text-right font-bold">{st} (₹)</th>
                      ))}
                      <th className="px-4 py-3 text-right font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {operations.map((op, i) => (
                      <tr key={op.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2 text-slate-400 font-mono">{i + 1}</td>
                        <td className="px-4 py-2 font-bold text-slate-900">{op.op_name}</td>
                        {DEFAULT_STYLES.map((st) => (
                          <td key={st} className="px-4 py-2 text-right font-mono font-semibold text-emerald-700">
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={op.rates[st] ?? 0}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setOperations((prev) =>
                                  prev.map((item) =>
                                    item.id === op.id
                                      ? { ...item, rates: { ...item.rates, [st]: val } }
                                      : item
                                  )
                                );
                              }}
                              className="w-20 px-2 py-1 text-right rounded-lg border border-slate-200 bg-white font-mono text-emerald-700 focus:outline-none focus:border-indigo-500"
                            />
                          </td>
                        ))}
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setOperations((prev) => prev.filter((item) => item.id !== op.id));
                              showToast(`Removed ${op.op_name}`);
                            }}
                            title="Delete Operation"
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white font-bold">
                      <td colSpan={2} className="px-4 py-3 text-right">TOTAL STITCHING COST PER PIECE</td>
                      {DEFAULT_STYLES.map((st) => (
                        <td key={st} className="px-4 py-3 text-right text-emerald-400 font-black">
                          ₹{operations.reduce((s, o) => s + (o.rates[st] || 0), 0).toFixed(2)}
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW 4: OPERATOR PAYROLL & PARCHI ──────────────────────────── */}
        {activeTab === 'payroll' && (
          <div className="px-3 sm:px-6 pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {operatorLedger.map((op) => (
                <div key={op.name} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{op.name}</div>
                      <div className="text-[11px] text-slate-500">{op.totalPcs} pcs · {op.opsCount} operations</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                      Operator
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl py-2 bg-slate-50">
                      <div className="text-xs font-black text-indigo-600">₹{op.earned.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-slate-400">Earned</div>
                    </div>
                    <div className="rounded-xl py-2 bg-slate-50">
                      <div className="text-xs font-black text-emerald-600">₹{op.paid.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-slate-400">Paid</div>
                    </div>
                    <div className="rounded-xl py-2 bg-slate-50">
                      <div className="text-xs font-black text-amber-600">₹{op.due.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-slate-400">Due</div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setPayOperator(op);
                      setPayAmount(op.due > 0 ? String(op.due) : '');
                      setPayNotes('Line piece-rate payment');
                    }}
                    className="w-full py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600"
                  >
                    Pay &amp; Print Parchi
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── VIEW 5: GEOFENCED ATTENDANCE (GPS RADIUS) ──────────────────── */}
        {activeTab === 'attendance' && (
          <div className="px-3 sm:px-6 pt-4 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Employee Punch-In / Out Card */}
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-indigo-600" /> Employee GPS Punch-In / Out
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Only works within <b>{geofence.radius_m}m</b> of {geofence.factory_name}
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
                    maxLength={8}
                    value={attPinInput}
                    onChange={(e) => {
                      setAttPinInput(e.target.value);
                      setAttError('');
                    }}
                    placeholder="Enter 4-digit secret PIN"
                    className="w-full px-3 py-2.5 text-sm font-bold tracking-widest rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  {matchedAttEmployee ? (
                    <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <div className="text-xs font-bold text-emerald-800">
                        Employee: <span className="text-emerald-950">{matchedAttEmployee.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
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

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handlePunch('in')}
                    disabled={isPunching || !matchedAttEmployee}
                    className="py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Clock className="w-3.5 h-3.5" /> {isPunching ? 'Checking GPS…' : 'Punch In'}
                  </button>
                  <button
                    onClick={() => handlePunch('out')}
                    disabled={isPunching || !matchedAttEmployee}
                    className="py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Clock className="w-3.5 h-3.5" /> {isPunching ? 'Checking GPS…' : 'Punch Out'}
                  </button>
                </div>
              </div>

              {/* Factory Geofence Settings Card */}
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Factory Geofence Setup (Owner)</div>
                    <div className="text-[11px] text-slate-500">Set factory coordinates &amp; allowed punch-in radius</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSetFactoryCurrentLocation}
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

                {/* Employee Secret PINs Manager */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-slate-800">Employee Secret PINs (Owner)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {attEmployees.map((emp) => (
                      <div
                        key={emp.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                      >
                        <span className="font-bold text-slate-800">{emp.name}</span>
                        <span className="font-mono text-indigo-600">#{emp.pin}</span>
                        <button
                          type="button"
                          onClick={() => setAttEmployees((prev) => prev.filter((x) => x.id !== emp.id))}
                          className="text-rose-500 hover:text-rose-700 ml-0.5"
                          title="Remove employee"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={newAttEmpName}
                      onChange={(e) => setNewAttEmpName(e.target.value)}
                      placeholder="Employee Name"
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
                    />
                    <input
                      value={newAttEmpPin}
                      onChange={(e) => setNewAttEmpPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="PIN (e.g. 7777)"
                      className="w-28 px-2.5 py-1.5 text-xs font-mono rounded-xl border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nm = newAttEmpName.trim();
                        const pn = newAttEmpPin.trim();
                        if (!nm || pn.length < 4) {
                          showToast('Enter name and at least 4-digit PIN');
                          return;
                        }
                        if (attEmployees.some((e) => e.pin === pn)) {
                          showToast(`PIN ${pn} is already assigned`);
                          return;
                        }
                        setAttEmployees((prev) => [...prev, { id: `emp-${Date.now()}`, name: nm, pin: pn }]);
                        setNewAttEmpName('');
                        setNewAttEmpPin('');
                        showToast(`Added ${nm} (PIN: ${pn})`);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Daily Attendance Register */}
            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                <div>
                  <div className="text-sm font-bold text-slate-900">Daily Attendance Register</div>
                  <div className="text-[11px] text-slate-500">GPS-verified punch-in/out logs with distance &amp; hours</div>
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
                      const rows = attendance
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
                    <tr className="bg-slate-100 text-slate-500 uppercase text-[10px]">
                      <th className="px-4 py-3 text-left">Date</th>
                      <th className="px-4 py-3 text-left">Employee</th>
                      <th className="px-4 py-3 text-left">Punch In</th>
                      <th className="px-4 py-3 text-left">Punch Out</th>
                      <th className="px-4 py-3 text-left">Hours</th>
                      <th className="px-4 py-3 text-left">GPS Distance</th>
                      <th className="px-4 py-3 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendance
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
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── VIEW 6: AI SHEET SCANNER ───────────────────────────────────── */}
        {activeTab === 'scanner' && (
          <div className="px-3 sm:px-6 pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">Upload Client Sheet Photo</div>
                <select
                  value={scanType}
                  onChange={(e) => {
                    setScanType(e.target.value as any);
                    setScanResult(null);
                    setScanError('');
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="cutting">Sheet 1: Cutting Format</option>
                  <option value="operations">Sheet 2: Operation &amp; Operator Splits</option>
                </select>
              </div>

              <input type="file" ref={fileRef} onChange={handleUploadScan} accept="image/*" className="hidden" />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCameraModal(true)}
                  className="flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
                  style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                >
                  <Camera className="w-4 h-4" /> Scan with Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Photo
                </button>
              </div>
              <div
                onClick={() => (scanImage ? fileRef.current?.click() : setShowCameraModal(true))}
                className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center cursor-pointer hover:border-indigo-400 bg-slate-50"
              >
                {scanImage ? (
                  <img src={scanImage} alt="Sheet preview" className="max-h-72 mx-auto rounded-xl object-contain" />
                ) : (
                  <div className="space-y-2">
                    <Camera className="w-8 h-8 text-emerald-500 mx-auto" />
                    <div className="text-xs font-bold text-slate-700">Tap to Scan Cutting or Operation Sheet with Camera</div>
                    <div className="text-[11px] text-slate-400">Supports rotated photos &amp; handwritten splits</div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {scanImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setScanImage(null);
                      setScanResult(null);
                      setScanError('');
                    }}
                    className="px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
                  >
                    Clear
                  </button>
                )}
                <button
                  onClick={handleRunScan}
                  disabled={!scanImage || isScanning}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {isScanning ? 'Gemini AI Reading Sheet…' : 'Scan Sheet with Gemini AI'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-900">Extracted Data &amp; Checksum</div>
                {scanResult && scanType === 'cutting' && (() => {
                  const chNo = String(scanResult.challan_no || '').trim();
                  const exists = chNo && challans.some((c) => c.challan_no.trim().toLowerCase() === chNo.toLowerCase());
                  return exists ? (
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        Already Imported (#{chNo})
                      </span>
                      <button
                        onClick={() => handleImportScannedCutting(true)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700"
                      >
                        Overwrite #{chNo}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleImportScannedCutting(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                    >
                      + Import into Challans
                    </button>
                  );
                })()}
                {scanResult && scanType === 'operations' && (
                  <button
                    onClick={handleImportScannedOperations}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
                  >
                    + Import Splits into Challan
                  </button>
                )}
              </div>

              {scanError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{scanError}</span>
                </div>
              )}

              {!scanResult ? (
                <div className="text-xs text-slate-400 py-12 text-center">
                  Upload a sheet and click &ldquo;Scan Sheet with Gemini AI&rdquo; to inspect extracted rows and math checksums.
                </div>
              ) : scanType === 'cutting' ? (
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-indigo-50 text-indigo-900 font-semibold">
                    Challan #{scanResult.challan_no} · {scanResult.brand} · {scanResult.style_name} · Total: {scanResult.grand_total} pcs
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border rounded-xl">
                    {(scanResult.rows || []).map((r: any, i: number) => (
                      <div key={i} className="px-3 py-2 flex justify-between">
                        <span className="font-bold">{r.colour}</span>
                        <span className="text-slate-500">{JSON.stringify(r.sizes)}</span>
                        <span className="font-black text-emerald-700">{r.total_cut_qty} pcs</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-indigo-50 text-indigo-900 font-semibold">
                    Challan #{scanResult.challan_no} · Target Qty: {scanResult.qty} pcs · {(scanResult.operations || []).length} ops detected
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border rounded-xl">
                    {(scanResult.operations || []).map((op: any, i: number) => {
                      const sum = (op.allocations || []).reduce((s: number, a: any) => s + (Number(a.qty) || 0), 0);
                      const ok = sum === Number(scanResult.qty);
                      return (
                        <div key={i} className="px-3 py-2 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold truncate">{op.op_name}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {sum}/{scanResult.qty} {ok ? '✓' : 'Check'}
                            </span>
                          </div>
                          {(op.allocations || []).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {(op.allocations || []).map((a: any, aIdx: number) => (
                                <span
                                  key={aIdx}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 text-[10px] font-semibold"
                                >
                                  {a.operator_name}: <b>{a.qty}</b>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around py-1.5 px-2">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center px-2 py-1 rounded-xl text-[10px] font-semibold ${
                active ? 'text-indigo-600 bg-indigo-50' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* New Cutting Sheet Modal */}
      {showCuttingModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 bg-[#0A0E1A] text-white flex items-center justify-between">
              <div className="text-sm font-bold">New Cutting Format Sheet</div>
              <button onClick={() => setShowCuttingModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleCreateChallan} className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">S. No / Challan</label>
                  <input required value={newChNo} onChange={(e) => setNewChNo(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Date</label>
                  <input type="date" value={newChDate} onChange={(e) => setNewChDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Brand</label>
                  <input value={newChBrand} onChange={(e) => setNewChBrand(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabric No.</label>
                  <input value={newChFabric} onChange={(e) => setNewChFabric(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Style Name</label>
                  <input value={newChStyleName} onChange={(e) => setNewChStyleName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Rate Code</label>
                  <select value={newChStyleCode} onChange={(e) => setNewChStyleCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                    {DEFAULT_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Style Description</label>
                  <input value={newChDesc} onChange={(e) => setNewChDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Colour &amp; Size Ratio Rows</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewChRows((prev) => [
                        ...prev,
                        { id: `nr-${Date.now()}`, colour: '', width: '', roll_no: '', sizes: { '38': 0, '40': 0, '44': 0 }, avg: '' },
                      ])
                    }
                    className="text-indigo-600 font-bold"
                  >
                    + Add Colour Row
                  </button>
                </div>
                {newChRows.map((r, idx) => (
                  <div key={r.id} className="grid grid-cols-6 gap-2 items-center bg-slate-50 p-2 rounded-xl">
                    <input
                      placeholder="Colour"
                      value={r.colour}
                      onChange={(e) =>
                        setNewChRows((prev) => prev.map((x, i) => (i === idx ? { ...x, colour: e.target.value } : x)))
                      }
                      className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
                    />
                    {['38', '40', '44'].map((sz) => (
                      <input
                        key={sz}
                        type="number"
                        placeholder={sz}
                        value={r.sizes[sz] ?? ''}
                        onChange={(e) =>
                          setNewChRows((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, sizes: { ...x.sizes, [sz]: Number(e.target.value) || 0 } } : x
                            )
                          )
                        }
                        className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-center"
                      />
                    ))}
                    <div className="text-right font-black text-emerald-700">{getRowTotal(r)}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCuttingModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl text-white font-bold bg-indigo-600">
                  Save Cutting Sheet ({newChRows.reduce((s, r) => s + getRowTotal(r), 0)} pcs)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Operator Split Modal */}
      {allocModalOp && activeChallan && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#0A0E1A] text-white flex items-center justify-between">
              <div className="text-sm font-bold truncate">Assign: {allocModalOp.op_name}</div>
              <button onClick={() => setAllocModalOp(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Operator Name</label>
                <input
                  value={allocOpName}
                  onChange={(e) => setAllocOpName(e.target.value)}
                  placeholder="e.g. Supriya / Urmila / Khushboo"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
                {knownOperators.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {knownOperators.slice(0, 10).map((opName) => (
                      <button
                        key={opName}
                        type="button"
                        onClick={() => setAllocOpName(opName)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                          allocOpName === opName
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {opName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Pieces Completed</label>
                <input
                  type="number"
                  min={1}
                  value={allocQty}
                  onChange={(e) => setAllocQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setAllocModalOp(null)} className="flex-1 py-2 rounded-xl border border-slate-200 font-semibold">Cancel</button>
                <button onClick={handleAddAllocation} className="flex-1 py-2 rounded-xl text-white font-bold bg-indigo-600">Assign Pcs</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pay Operator Modal */}
      {payOperator && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-[#0A0E1A] text-white flex items-center justify-between">
              <div className="text-sm font-bold">Pay Operator — {payOperator.name}</div>
              <button onClick={() => setPayOperator(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-indigo-50 text-indigo-800 font-semibold">
                Earned: ₹{payOperator.earned} · Due: ₹{payOperator.due}
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Amount (₹)</label>
                <input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Mode</label>
                <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option>Cash</option>
                  <option>UPI / NEFT</option>
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setPayOperator(null)} className="flex-1 py-2 rounded-xl border border-slate-200 font-semibold">Cancel</button>
                <button
                  onClick={() => {
                    const amt = Number(payAmount) || 0;
                    if (amt <= 0) return;
                    const p: OperatorPayment = {
                      id: `OPAY-${Date.now().toString().slice(-4)}`,
                      date: new Date().toISOString().slice(0, 10),
                      operator_name: payOperator.name,
                      amount: amt,
                      mode: payMode,
                      notes: payNotes,
                    };
                    setPayments((prev) => [p, ...prev]);
                    setPayOperator(null);
                    setPrintParchi(p);
                    showToast(`Paid ₹${amt} to ${payOperator.name}`);
                  }}
                  className="flex-1 py-2 rounded-xl text-white font-bold bg-emerald-600"
                >
                  Save &amp; Print Parchi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Parchi Modal */}
      {printParchi && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl">
            <div className="px-5 py-3 bg-[#0A0E1A] text-white flex items-center justify-between print:hidden">
              <span className="text-sm font-bold">Operator Payment Parchi</span>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="px-3 py-1 rounded-lg bg-emerald-500 text-xs font-bold flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button onClick={() => setPrintParchi(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="text-center border-b pb-3">
                <div className="font-black text-base">OPERATOR WAGE PARCHI</div>
                <div className="text-slate-500">{printParchi.id} · {printParchi.date}</div>
              </div>
              <div className="flex justify-between"><span>Operator:</span><b>{printParchi.operator_name}</b></div>
              <div className="flex justify-between"><span>Mode:</span><b>{printParchi.mode}</b></div>
              <div className="flex justify-between text-base border-t pt-2">
                <span className="font-bold">Amount Paid:</span>
                <span className="font-black text-emerald-600">₹{printParchi.amount.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <CameraScannerModal
        isOpen={showCameraModal}
        title={scanType === 'operations' ? 'Scan Operation & Operator Split Sheet' : 'Scan Cutting Format Sheet'}
        subtitle="Point your tablet camera at the sheet and tap Capture & Scan"
        onClose={() => setShowCameraModal(false)}
        onCapture={(dataUrl) => {
          setScanError('');
          setScanResult(null);
          setScanImage(dataUrl);
        }}
      />
    </div>
  );
}
