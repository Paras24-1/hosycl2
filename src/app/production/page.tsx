'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import ErpGate from '@/components/ErpGate';
import { useAuth } from '@/context/AuthContext';
import {
  Factory, Camera, Upload, CheckCircle2, Search, CreditCard, Send,
  RotateCw, ZoomIn, ZoomOut, RefreshCw, Scale, Scissors, Layers,
  LayoutGrid, List, BarChart3, Sparkles, Check, X, Bot, Package,
  Store, Menu, IndianRupee, Hash, Gauge, Truck, BookOpen, Wallet,
  ArrowRight, Plus, Users, Calendar, Printer, Shirt, Trash2, Edit3,
  ShieldCheck, Eye, EyeOff, Download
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
  given_qty?: number;
  received_qty?: number;
  rejection_qty?: number;
  shortage_qty?: number;
  closure_note?: string;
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
  fabric_id?: string;
  fabric_name?: string;
  fabric_consumed_mtr?: number;
}

interface FabricBatch {
  id: string;
  date: string;
  fabric_name: string;
  supplier: string;
  unit?: 'mtr' | 'kg' | 'yards';
  purchased_mtr: number;
  consumed_mtr: number;
  remaining_mtr: number;
  rate_per_mtr: number;
  total_cost: number;
  paid_amount?: number;
  balance_due?: number;
  notes: string;
  lots_used?: Array<{ lot_no: number; contractor: string; mtr: number; date: string }>;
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

interface ContractorStat {
  id: string;
  name: string;
  hindi_name: string;
  role: string;
  tailor_count?: number;
  phone?: string;
  total_pieces: number;
  total_given: number;
  total_received: number;
  total_pending_pcs: number;
  gross_earned: number;
  total_paid: number;
  pending_balance: number;
  lots_count: number;
}

interface PaymentItem {
  id: string;
  date: string;
  worker_id: string;
  worker_name: string;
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

interface ErpUser {
  id: string;
  name: string;
  role: 'owner' | 'manager' | 'staff';
  pin: string;
  canEdit: boolean;
  canDelete: boolean;
  canPay: boolean;
  active: boolean;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'list', label: 'Job-Work Lots', icon: List },
  { id: 'kanban', label: 'Stage Board', icon: LayoutGrid },
  { id: 'wages', label: 'Contractors', icon: Wallet },
  { id: 'daybook', label: 'Day Book & Parchi', icon: Calendar },
  { id: 'fabric', label: 'Fabric Stock', icon: Layers },
  { id: 'products', label: 'Product Master', icon: Shirt },
  { id: 'scanner', label: 'AI Scanner', icon: Sparkles },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
  { id: 'users', label: 'Users & Access', icon: ShieldCheck, ownerOnly: true },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  cutting: { label: 'Issued', color: 'text-amber-600', bg: 'bg-amber-50 border border-amber-200', dot: 'bg-amber-400' },
  stitching: { label: 'Partial Recd', color: 'text-violet-600', bg: 'bg-violet-50 border border-violet-200', dot: 'bg-violet-400' },
  verified: { label: 'Full Recd', color: 'text-indigo-600', bg: 'bg-indigo-50 border border-indigo-200', dot: 'bg-indigo-400' },
  bagged: { label: 'Packed', color: 'text-emerald-600', bg: 'bg-emerald-50 border border-emerald-200', dot: 'bg-emerald-400' },
};

export default function ProductionPage() {
  const { role, user, canEdit, canDelete, canPay } = useAuth();
  const [activeView, setActiveView] = useState<
    'overview' | 'list' | 'kanban' | 'scanner' | 'wages' | 'daybook' | 'fabric' | 'products' | 'analytics' | 'assistant' | 'users'
  >('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Edit & Delete Password Gate ('1234')
  const EDIT_DELETE_PASS = '1234';
  const [actionAuthModal, setActionAuthModal] = useState<{
    title: string;
    onSuccess: () => Promise<void> | void;
  } | null>(null);
  const [actionAuthPin, setActionAuthPin] = useState('');
  const [actionAuthError, setActionAuthError] = useState('');
  const [isVerifyingAction, setIsVerifyingAction] = useState(false);

  const requireActionPassword = (title: string, onSuccess: () => Promise<void> | void) => {
    setActionAuthPin('');
    setActionAuthError('');
    setActionAuthModal({ title, onSuccess });
  };

  // Export Helpers (CSV & Full Backup JSON)
  const downloadCsv = (filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) => {
    const esc = (v: any) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
  };

  const handleExportAllBackup = () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      exported_at: new Date().toISOString(),
      lots,
      contractors,
      payments,
      fabrics,
      products: customProducts,
      users: erpUsers.map(({ pin, ...rest }) => rest),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobwork-pro-full-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported full ERP backup (${today})`);
  };

  const handleExportFullPdf = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();

    // Title Banner
    doc.setFillColor(10, 14, 26);
    doc.rect(0, 0, pageW, 56, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text('JobWork Pro ERP — Full Dashboard Report', 28, 28);
    doc.setFontSize(9);
    doc.setTextColor(165, 180, 252);
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')} | Lots: ${lots.length} | Contractors: ${contractors.length} | Fabrics: ${fabrics.length}`, 28, 44);

    let y = 74;

    const addSection = (title: string, head: string[][], body: (string | number)[][]) => {
      if (y > doc.internal.pageSize.getHeight() - 80) {
        doc.addPage();
        y = 32;
      }
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(title, 28, y);
      autoTable(doc, {
        startY: y + 6,
        head,
        body: body.length > 0 ? body : [['No records']],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 4 },
        headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
        margin: { left: 28, right: 28 },
      });
      y = ((doc as any).lastAutoTable?.finalY || y + 30) + 20;
    };

    // 1. Overview KPIs
    addSection(
      '1. Overview Summary',
      [['Total Lots', 'Given Pcs', 'Received Pcs', 'Pending Pcs', 'Payable Earned', 'Total Paid', 'Balance Due', 'Contractors']],
      [[
        lots.length,
        totalGivenPcs.toLocaleString('en-IN'),
        totalReceivedPcs.toLocaleString('en-IN'),
        totalPendingPcs.toLocaleString('en-IN'),
        `Rs. ${totalWagesEarned.toLocaleString('en-IN')}`,
        `Rs. ${totalWagesPaid.toLocaleString('en-IN')}`,
        `Rs. ${totalWagesPending.toLocaleString('en-IN')}`,
        contractors.length,
      ]]
    );

    // 2. Contractors
    addSection(
      '2. Contractors & Balances',
      [['Contractor', 'Details', 'Phone', 'Lots', 'Given', 'Recd', 'Pending', 'Earned', 'Paid', 'Due / Adv']],
      contractors.map((c) => [
        c.name,
        c.hindi_name || '',
        c.phone || '-',
        c.lots_count,
        c.total_given,
        c.total_received,
        c.total_pending_pcs,
        `Rs. ${c.gross_earned.toLocaleString('en-IN')}`,
        `Rs. ${c.total_paid.toLocaleString('en-IN')}`,
        c.pending_balance < 0 ? `Adv Rs. ${Math.abs(c.pending_balance).toLocaleString('en-IN')}` : `Rs. ${c.pending_balance.toLocaleString('en-IN')}`,
      ])
    );

    // 3. Job-Work Lots
    addSection(
      '3. Job-Work Lots',
      [['Lot #', 'Date', 'Days Pending', 'Code', 'Contractor', 'Given', 'Recd', 'Rej', 'Short', 'Pending', 'Rate', 'Payable', 'Stage']],
      lots.map((l) => [
        `#${l.lot_no}`,
        l.date,
        getPending(l) > 0 ? `${getDaysPending(l)}d` : 'Closed',
        l.code,
        l.worker_name,
        getGiven(l),
        getReceived(l),
        getRejection(l),
        getShortage(l),
        getPending(l),
        `Rs. ${l.stitching_rate}`,
        `Rs. ${l.wage_earned.toLocaleString('en-IN')}`,
        STATUS_CONFIG[l.status || 'verified']?.label || l.status || '',
      ])
    );

    // 4. Fabric Stock
    addSection(
      '4. Fabric Stock',
      [['Date', 'Fabric Name', 'Supplier', 'Purchased (mtr)', 'Consumed (mtr)', 'Remaining (mtr)', 'Rate/Mtr', 'Total Cost']],
      fabrics.map((f) => [
        f.date,
        f.fabric_name,
        f.supplier || '-',
        f.purchased_mtr,
        f.consumed_mtr,
        f.remaining_mtr,
        `Rs. ${f.rate_per_mtr}`,
        `Rs. ${(Number(f.total_cost) || 0).toLocaleString('en-IN')}`,
      ])
    );

    // 5. Payments
    addSection(
      '5. Contractor Payment History',
      [['Parchi #', 'Date', 'Contractor', 'Mode', 'Notes', 'Amount']],
      payments.map((p) => [
        p.id,
        p.date,
        p.worker_name,
        p.mode,
        p.notes || '-',
        `Rs. ${Number(p.amount).toLocaleString('en-IN')}`,
      ])
    );

    // 6. Product Master
    addSection(
      '6. Product Master',
      [['Code', 'Product Name', 'Category', 'Fabric/GSM', 'Sizes', 'Job-Work Rate', 'Wholesale Rate']],
      customProducts.map((p) => [
        p.code,
        p.name,
        p.category,
        p.gsm,
        p.sizes,
        `Rs. ${p.job_work_rate}`,
        `Rs. ${p.wholesale_rate}`,
      ])
    );

    doc.save(`jobwork-pro-report-${today}.pdf`);
    showToast(`Exported PDF report (${today})`);
  };

  // Data
  const [lots, setLots] = useState<LotRow[]>([]);
  const [contractors, setContractors] = useState<ContractorStat[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [customProducts, setCustomProducts] = useState<CustomProduct[]>([]);
  const [fabrics, setFabrics] = useState<FabricBatch[]>([]);
  const [fabricPayments, setFabricPayments] = useState<FabricPaymentItem[]>([]);
  const [erpUsers, setErpUsers] = useState<ErpUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Fabric Stock Modal & Fabric Supplier Payment Modal
  const [showFabricModal, setShowFabricModal] = useState(false);
  const [fabName, setFabName] = useState('');
  const [fabSupplier, setFabSupplier] = useState('');
  const [fabUnit, setFabUnit] = useState<'mtr' | 'kg' | 'yards'>('mtr');
  const [fabPurchasedMtr, setFabPurchasedMtr] = useState('');
  const [fabRatePerMtr, setFabRatePerMtr] = useState('');
  const [fabNotes, setFabNotes] = useState('');
  const [payFabricTarget, setPayFabricTarget] = useState<FabricBatch | null>(null);
  const [payFabricAmount, setPayFabricAmount] = useState('');
  const [payFabricMode, setPayFabricMode] = useState('NEFT/UPI');
  const [payFabricNotes, setPayFabricNotes] = useState('');
  const [isSavingFabricPay, setIsSavingFabricPay] = useState(false);

  // Users Management Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ErpUser | null>(null);
  const [usrName, setUsrName] = useState('');
  const [usrRole, setUsrRole] = useState<'owner' | 'manager' | 'staff'>('manager');
  const [usrPin, setUsrPin] = useState('');
  const [usrCanEdit, setUsrCanEdit] = useState(true);
  const [usrCanDelete, setUsrCanDelete] = useState(false);
  const [usrCanPay, setUsrCanPay] = useState(true);
  const [showPins, setShowPins] = useState(false);

  // Day Book Filters & Payment Parchi
  const [dayBookDate, setDayBookDate] = useState<string>('');
  const [dayBookType, setDayBookType] = useState<'ALL' | 'PAYMENTS' | 'LOTS'>('ALL');
  const [printParchi, setPrintParchi] = useState<PaymentItem | null>(null);

  // Product Master Modal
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
  const prodImageInputRef = useRef<HTMLInputElement>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'PENDING' | 'PARTIAL' | 'COMPLETE' | 'UNIT-A' | 'UNIT-B' | 'UNIT-C'>('ALL');
  const [groupBy, setGroupBy] = useState<'none' | 'worker' | 'master' | 'factory' | 'status'>('none');

  // Scanner
  const [registerImage, setRegisterImage] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [extractedRows, setExtractedRows] = useState<LotRow[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrSuccess, setOcrSuccess] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Receive Pieces Modal
  const [receiveLot, setReceiveLot] = useState<LotRow | null>(null);
  const [receiveQtyInput, setReceiveQtyInput] = useState('');
  const [receiveRejInput, setReceiveRejInput] = useState('0');
  const [receiveShortInput, setReceiveShortInput] = useState('0');
  const [receiveNoteInput, setReceiveNoteInput] = useState('');
  const [isSavingReceive, setIsSavingReceive] = useState(false);

  // Manual Add Lot Modal
  const [showAddLotModal, setShowAddLotModal] = useState(false);
  const [newLotNo, setNewLotNo] = useState('');
  const [newLotContractorId, setNewLotContractorId] = useState('');
  const [newLotCode, setNewLotCode] = useState('');
  const [newLotGiven, setNewLotGiven] = useState('');
  const [newLotRate, setNewLotRate] = useState('');
  const [newLotSize, setNewLotSize] = useState('M / L / XL');
  const [newLotColour, setNewLotColour] = useState('');
  const [newLotFactory, setNewLotFactory] = useState('UNIT-A');
  const [newLotFabricId, setNewLotFabricId] = useState('');
  const [newLotFabricMtr, setNewLotFabricMtr] = useState('');
  const [isSavingLot, setIsSavingLot] = useState(false);

  // Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedContractorForPay, setSelectedContractorForPay] = useState<ContractorStat | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('NEFT/UPI');
  const [payNotes, setPayNotes] = useState('');

  // Passbook Modal
  const [showPassbookModal, setShowPassbookModal] = useState(false);
  const [passbookContractor, setPassbookContractor] = useState<ContractorStat | null>(null);

  // Add Contractor Modal
  const [showAddContractorModal, setShowAddContractorModal] = useState(false);
  const [newContractorName, setNewContractorName] = useState('');
  const [newContractorTailors, setNewContractorTailors] = useState('10');
  const [newContractorLocation, setNewContractorLocation] = useState('');
  const [newContractorPhone, setNewContractorPhone] = useState('');
  const [isSavingContractor, setIsSavingContractor] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isSavingFabric, setIsSavingFabric] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [isSavingPay, setIsSavingPay] = useState(false);

  // AI Chat
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: 'Namaste! I am your JobWork Pro AI Assistant.\n\nOnce you add contractors and issue lots, ask me anything:\n• "Show pending contractor dues"\n• "Pending job work summary"\n• "Top contractors"',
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
      const [lotsRes, workersRes, prodsRes, usersRes, fabRes] = await Promise.all([
        fetch('/api/production/lots').then((r) => r.json()),
        fetch('/api/production/workers').then((r) => r.json()),
        fetch('/api/production/products').then((r) => r.json()),
        fetch('/api/production/users').then((r) => r.json()),
        fetch('/api/production/fabric').then((r) => r.json()),
      ]);
      if (lotsRes.success) setLots(lotsRes.lots);
      if (workersRes.success) {
        setContractors(workersRes.workers);
        setPayments(workersRes.payments || []);
      }
      if (prodsRes.success) setCustomProducts(prodsRes.products || []);
      if (usersRes.success) setErpUsers(usersRes.users || []);
      if (fabRes.success) {
        setFabrics(fabRes.fabrics || []);
        setFabricPayments(fabRes.fabricPayments || []);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAddUser = () => {
    setEditingUser(null);
    setUsrName('');
    setUsrRole('manager');
    setUsrPin('');
    setUsrCanEdit(true);
    setUsrCanDelete(false);
    setUsrCanPay(true);
    setShowUserModal(true);
  };

  const openEditUser = (u: ErpUser) => {
    requireActionPassword(`Edit User: ${u.name}`, () => {
      setEditingUser(u);
      setUsrName(u.name);
      setUsrRole(u.role);
      setUsrPin(u.pin);
      setUsrCanEdit(u.canEdit);
      setUsrCanDelete(u.canDelete);
      setUsrCanPay(u.canPay);
      setShowUserModal(true);
    });
  };

  const handleSaveUser = async () => {
    if (!usrName.trim() || usrPin.trim().length < 4) {
      showToast('Enter name and a 4-digit PIN');
      return;
    }
    setIsSavingUser(true);
    try {
      const payload = {
        ...(editingUser ? { id: editingUser.id } : {}),
        name: usrName.trim(),
        role: usrRole,
        pin: usrPin.trim(),
        canEdit: usrRole === 'owner' ? true : usrCanEdit,
        canDelete: usrRole === 'owner' ? true : usrCanDelete,
        canPay: usrRole === 'owner' ? true : usrCanPay,
      };
      const res = await fetch('/api/production/users', {
        method: editingUser ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setShowUserModal(false);
        showToast(editingUser ? `Updated user ${payload.name}` : `Added user ${payload.name} (PIN: ${payload.pin})`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not save user');
      }
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleToggleUserActive = async (u: ErpUser) => {
    const res = await fetch('/api/production/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, active: !u.active }),
    });
    const json = await res.json();
    if (json.success) {
      showToast(`${u.name} ${!u.active ? 'enabled' : 'disabled'}`);
      await fetchData();
    } else {
      showToast(json.error || 'Action failed');
    }
  };

  const handleDeleteUser = (u: ErpUser) => {
    requireActionPassword(`Delete User: ${u.name}`, async () => {
      const res = await fetch(`/api/production/users?id=${encodeURIComponent(u.id)}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        showToast(`Deleted user ${u.name}`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not delete user');
      }
    });
  };

  const [selectedLotNos, setSelectedLotNos] = useState<number[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const handleDeleteLot = (lotNo: number) => {
    if (!canDelete) return;
    requireActionPassword(`Delete Lot #${lotNo}`, async () => {
      await fetch(`/api/production/lots?lot_no=${lotNo}`, { method: 'DELETE' });
      setSelectedLotNos((prev) => prev.filter((n) => n !== lotNo));
      showToast(`Deleted Lot #${lotNo}`);
      await fetchData();
    });
  };

  const handleBulkDeleteLots = () => {
    if (!canDelete || selectedLotNos.length === 0) return;
    requireActionPassword(`Delete ${selectedLotNos.length} Selected Lots`, async () => {
      setIsBulkDeleting(true);
      try {
        const res = await fetch('/api/production/lots', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lot_nos: selectedLotNos }),
        });
        const json = await res.json();
        if (json.success) {
          showToast(`Deleted ${json.deletedCount ?? selectedLotNos.length} lots`);
          setSelectedLotNos([]);
          await fetchData();
        } else {
          showToast(json.error || 'Bulk delete failed');
        }
      } finally {
        setIsBulkDeleting(false);
      }
    });
  };

  const handleDeletePayment = (paymentId: string) => {
    if (!canDelete) return;
    requireActionPassword(`Delete Payment ${paymentId}`, async () => {
      await fetch(`/api/production/workers?payment_id=${encodeURIComponent(paymentId)}`, { method: 'DELETE' });
      showToast(`Deleted payment ${paymentId}`);
      await fetchData();
    });
  };

  const handleDeleteContractor = (contractorId: string, name: string) => {
    if (!canDelete) return;
    requireActionPassword(`Delete Contractor: ${name}`, async () => {
      await fetch(`/api/production/workers?contractor_id=${encodeURIComponent(contractorId)}`, { method: 'DELETE' });
      showToast(`Deleted contractor ${name}`);
      await fetchData();
    });
  };

  const handleSaveFabric = async () => {
    if (!fabName.trim() || !fabPurchasedMtr) {
      showToast('Enter fabric name and purchased quantity');
      return;
    }
    setIsSavingFabric(true);
    try {
      const res = await fetch('/api/production/fabric', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fabric_name: fabName,
          supplier: fabSupplier,
          unit: fabUnit,
          purchased_mtr: Number(fabPurchasedMtr) || 0,
          rate_per_mtr: Number(fabRatePerMtr) || 0,
          notes: fabNotes,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setShowFabricModal(false);
        setFabName('');
        setFabSupplier('');
        setFabUnit('mtr');
        setFabPurchasedMtr('');
        setFabRatePerMtr('');
        setFabNotes('');
        showToast(`Added ${json.fabric.purchased_mtr} ${json.fabric.unit || 'mtr'} of ${json.fabric.fabric_name} to stock!`);
        await fetchData();
      } else {
        showToast(json.error || 'Could not save fabric');
      }
    } finally {
      setIsSavingFabric(false);
    }
  };

  const handleDeleteFabricPayment = (paymentId: string) => {
    if (!canDelete) return;
    requireActionPassword(`Delete Fabric Payment ${paymentId}`, async () => {
      await fetch(`/api/production/fabric?payment_id=${encodeURIComponent(paymentId)}`, { method: 'DELETE' });
      showToast(`Deleted fabric payment ${paymentId}`);
      await fetchData();
    });
  };

  const handleDeleteFabric = (id: string, name: string) => {
    if (!canDelete) return;
    requireActionPassword(`Delete Fabric: ${name}`, async () => {
      await fetch(`/api/production/fabric?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast(`Deleted fabric ${name}`);
      await fetchData();
    });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const runOCR = async (imageSrc: string) => {
    setIsScanning(true);
    setOcrSuccess(false);
    setCommitSuccess(false);
    try {
      const res = await fetch('/api/production/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageSrc }),
      });
      const data = await res.json();
      if (data.success) {
        setExtractedRows(data.data);
        setOcrSuccess(true);
      }
    } catch (err) {
      console.error('OCR error:', err);
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setRegisterImage(base64);
        setRotation(0);
        setZoomLevel(1);
        runOCR(base64);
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
        body: JSON.stringify({ lots: extractedRows }),
      });
      const data = await res.json();
      if (data.success) {
        setCommitSuccess(true);
        fetchData();
        setTimeout(() => {
          setActiveView('list');
          setCommitSuccess(false);
        }, 1200);
      }
    } catch (err) {
      console.error('Commit error:', err);
    }
  };

  const handleReceivePieces = async () => {
    if (!receiveLot) return;
    const qty = Math.max(0, Number(receiveQtyInput) || 0);
    const rej = Math.max(0, Number(receiveRejInput) || 0);
    const short = Math.max(0, Number(receiveShortInput) || 0);
    const total = qty + rej + short;
    const pending = getPending(receiveLot);
    if (total <= 0) {
      showToast('Enter at least 1 piece in Received, Rejection, or Shortage');
      return;
    }
    if (total > pending) {
      showToast(`Total (${total} pcs) exceeds pending (${pending} pcs) on Lot #${receiveLot.lot_no}.`);
      return;
    }
    setIsSavingReceive(true);
    try {
      const res = await fetch('/api/production/lots', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_no: receiveLot.lot_no,
          add_received_qty: qty,
          add_rejection_qty: rej,
          add_shortage_qty: short,
          closure_note: receiveNoteInput.trim(),
        }),
      });
      const json = await res.json();
      if (json.success) {
        const parts = [];
        if (qty > 0) parts.push(`+${qty} Recd`);
        if (rej > 0) parts.push(`+${rej} Rej`);
        if (short > 0) parts.push(`+${short} Short`);
        showToast(`Lot #${receiveLot.lot_no}: ${parts.join(', ')}`);
        setReceiveLot(null);
        setReceiveQtyInput('');
        setReceiveRejInput('0');
        setReceiveShortInput('0');
        setReceiveNoteInput('');
        await fetchData();
      } else {
        showToast(json.error || 'Failed to update lot');
      }
    } finally {
      setIsSavingReceive(false);
    }
  };

  const DESIGN_PRESETS = useMemo(() => {
    return customProducts.map((p) => ({
      code: p.code,
      rate: p.job_work_rate,
      size: p.sizes,
      default_fabric_id: p.default_fabric_id || '',
    }));
  }, [customProducts]);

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
    requireActionPassword(`Edit Product: ${p.code}`, () => {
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
    });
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

  const handleDeleteProduct = (id: string, code: string) => {
    requireActionPassword(`Delete Product: ${code}`, async () => {
      await fetch(`/api/production/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast(`Deleted ${code}`);
      await fetchData();
    });
  };

  const openAddLotModal = () => {
    const maxLot = lots.reduce((max, l) => Math.max(max, Number(l.lot_no) || 0), 100);
    setNewLotNo(String(maxLot + 1));
    if (contractors.length > 0 && !contractors.some((c) => c.id === newLotContractorId)) {
      setNewLotContractorId(contractors[0].id);
    }
    const availableFab = fabrics.find((f) => f.remaining_mtr > 0) || fabrics[0];
    if (availableFab && !newLotFabricId) {
      setNewLotFabricId(availableFab.id);
    }
    setShowAddLotModal(true);
  };

  const openReceiveModal = (targetLot?: LotRow) => {
    const pendingLots = lots.filter((l) => getPending(l) > 0);
    const chosen = targetLot || pendingLots[0] || null;
    if (!chosen) {
      showToast('No pending lots to receive!');
      return;
    }
    setReceiveLot(chosen);
    setReceiveQtyInput(String(Math.min(50, getPending(chosen))));
    setReceiveRejInput('0');
    setReceiveShortInput('0');
    setReceiveNoteInput('');
  };

  const handleAddManualLot = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && 'preventDefault' in e) e.preventDefault();
    const contractor = contractors.find((c) => c.id === newLotContractorId) || contractors[0];
    if (!contractor) {
      showToast('Please add a contractor first!');
      return;
    }
    const given = Math.max(1, Number(newLotGiven) || 0);
    const rate = Math.max(0, Number(newLotRate) || 0);
    const lotNum = Number(newLotNo) || 101;
    const selectedFabric = fabrics.find((f) => f.id === newLotFabricId);
    const consumedMtr = Number(newLotFabricMtr) || 0;

    if (!selectedFabric) {
      showToast('Lack of fabric! Please purchase/select a fabric in stock before issuing a lot.');
      return;
    }
    if (consumedMtr <= 0) {
      showToast('Enter fabric meters (mtr) consumed for cutting this lot.');
      return;
    }
    if (consumedMtr > selectedFabric.remaining_mtr) {
      showToast(`Lack of fabric stock! Only ${selectedFabric.remaining_mtr} mtr of "${selectedFabric.fabric_name}" left.`);
      return;
    }

    setIsSavingLot(true);
    try {
      const payload: LotRow = {
        lot_no: lotNum,
        date: new Date().toISOString().slice(0, 10),
        code: newLotCode.trim() || 'STYLE-01',
        master: 'MAIN',
        factory: newLotFactory,
        size: newLotSize.trim() || 'M / L / XL',
        weight: Number((given * 0.25).toFixed(1)),
        given_qty: given,
        received_qty: 0,
        pieces: given,
        colour: newLotColour.trim() || 'MIX',
        worker_id: contractor.id,
        worker_name: contractor.name,
        worker_hindi: contractor.hindi_name || '',
        challan_no: lotNum,
        stitching_rate: rate,
        wage_earned: 0,
        status: 'cutting',
        ...(selectedFabric && consumedMtr > 0
          ? {
              fabric_id: selectedFabric.id,
              fabric_name: selectedFabric.fabric_name,
              fabric_consumed_mtr: consumedMtr,
            }
          : {}),
      };

      const res = await fetch('/api/production/lots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setShowAddLotModal(false);
        showToast(`Lot #${lotNum} issued to ${payload.worker_name} (${given} pcs)!`);
        await fetchData();
      } else {
        showToast(`Error: ${json.error || 'Could not issue lot'}`);
      }
    } catch (err) {
      console.error('Issue lot error:', err);
      showToast('Failed to issue lot. Check connection.');
    } finally {
      setIsSavingLot(false);
    }
  };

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
          text: data.response || data.reply || 'Sorry, could not process that.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setChatMessages((prev) => [...prev, { sender: 'bot', text: 'Error connecting to assistant.', time: 'Now' }]);
    } finally {
      setIsAsking(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Helpers for Given / Received / Rejection / Shortage / Pending
  const getGiven = (l: LotRow) => Number(l.given_qty ?? l.pieces) || 0;
  const getReceived = (l: LotRow) => Number(l.received_qty ?? l.pieces) || 0;
  const getRejection = (l: LotRow) => Number(l.rejection_qty ?? 0) || 0;
  const getShortage = (l: LotRow) => Number(l.shortage_qty ?? 0) || 0;
  const getPending = (l: LotRow) => Math.max(0, getGiven(l) - (getReceived(l) + getRejection(l) + getShortage(l)));
  const getDaysPending = (l: LotRow) => {
    if (getPending(l) <= 0 || !l.date) return 0;
    const d = new Date(l.date);
    if (Number.isNaN(d.getTime())) return 0;
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const lotMid = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return Math.max(0, Math.floor((todayMid - lotMid) / 86400000));
  };

  // KPIs
  const totalGivenPcs = useMemo(() => lots.reduce((acc, l) => acc + getGiven(l), 0), [lots]);
  const totalReceivedPcs = useMemo(() => lots.reduce((acc, l) => acc + getReceived(l), 0), [lots]);
  const totalPendingPcs = useMemo(() => lots.reduce((acc, l) => acc + getPending(l), 0), [lots]);
  const totalWagesEarned = useMemo(() => lots.reduce((acc, l) => acc + (Number(l.wage_earned) || 0), 0), [lots]);
  const totalWagesPaid = useMemo(() => contractors.reduce((acc, c) => acc + (Number(c.total_paid) || 0), 0), [contractors]);
  const totalWagesPending = useMemo(() => contractors.reduce((acc, c) => acc + Math.max(0, Number(c.pending_balance) || 0), 0), [contractors]);

  // Filtering Lots
  const filteredLots = useMemo(() => {
    return lots.filter((l) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        String(l.lot_no).includes(q) ||
        (l.code || '').toLowerCase().includes(q) ||
        (l.master || '').toLowerCase().includes(q) ||
        (l.factory || '').toLowerCase().includes(q) ||
        (l.worker_name || '').toLowerCase().includes(q) ||
        (l.colour || '').toLowerCase().includes(q);

      const pending = getPending(l);
      const recd = getReceived(l);
      let matchesFilter = true;
      if (activeFilter === 'PENDING') matchesFilter = pending > 0;
      else if (activeFilter === 'PARTIAL') matchesFilter = recd > 0 && pending > 0;
      else if (activeFilter === 'COMPLETE') matchesFilter = pending === 0;
      else if (activeFilter === 'UNIT-A') matchesFilter = l.factory === 'UNIT-A';
      else if (activeFilter === 'UNIT-B') matchesFilter = l.factory === 'UNIT-B';
      else if (activeFilter === 'UNIT-C') matchesFilter = l.factory === 'UNIT-C';

      return matchesSearch && matchesFilter;
    });
  }, [lots, searchQuery, activeFilter]);

  const groupedLots = useMemo(() => {
    if (groupBy === 'none') return { 'All Job-Work Lots': filteredLots };
    const groups: { [key: string]: LotRow[] } = {};
    filteredLots.forEach((l) => {
      let key = 'Other';
      if (groupBy === 'worker') key = `Contractor: ${l.worker_name || 'UNASSIGNED'}`;
      else if (groupBy === 'master') key = `Cutting Master: ${l.master || 'UNASSIGNED'}`;
      else if (groupBy === 'factory') key = `Unit: ${l.factory || 'MAIN'}`;
      else if (groupBy === 'status') key = `${(STATUS_CONFIG[l.status || 'verified']?.label || 'Verified').toUpperCase()}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(l);
    });
    return groups;
  }, [filteredLots, groupBy]);

  const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
    overview: { title: 'Job-Work Overview', subtitle: `${contractors.length} contractors · ${totalPendingPcs.toLocaleString('en-IN')} pcs currently pending` },
    list: { title: 'Job-Work Lots (Given vs Received)', subtitle: `${filteredLots.length} of ${lots.length} lots · Track receiving & pending balances` },
    kanban: { title: 'Job-Work Stage Board', subtitle: 'Issued → Partial Received → Full Received → Packed' },
    scanner: { title: 'AI Challan & Register Scanner', subtitle: 'Scan job-work register with Gemini Vision' },
    wages: { title: 'Contractors & Payments', subtitle: `${contractors.length} contractors · ₹${totalWagesPending.toLocaleString('en-IN')} payment due` },
    daybook: { title: 'Daily Day Book & Payment History', subtitle: `${payments.length} payments · ${lots.length} lots · Printable Payment Parchi` },
    fabric: { title: 'Fabric Stock & Lot Consumption', subtitle: `${fabrics.reduce((s, f) => s + f.remaining_mtr, 0).toLocaleString('en-IN')} mtr available in stock` },
    products: { title: 'Product Master (Self-Service Catalog)', subtitle: `${customProducts.length} products · Manage rates, GSM, sizes & photos` },
    analytics: { title: 'Contractor Analytics', subtitle: 'Pending pieces & output breakdown across contractors' },
    assistant: { title: 'AI Job-Work Assistant', subtitle: 'Ask anything about contractors, pending pcs & payments' },
    users: { title: 'Users & Access Control (Owner Only)', subtitle: `${erpUsers.length} users · Manage PINs, roles, Edit & Delete permissions` },
  };

  const currentPage = PAGE_TITLES[activeView] || PAGE_TITLES.overview;

  return (
    <ErpGate pageTitle="Job-Work & Contractor ERP" pageSubtitle="Contractor Tracking, Given vs Received & Payments" requiredRole="manager">
      <div className="flex h-screen overflow-hidden" style={{ background: '#F0F2F7', fontFamily: 'Inter, system-ui, sans-serif' }}>

        {/* Toast */}
        {toast && (
          <div className="fixed top-5 right-5 z-[300] flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold text-white"
            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}

        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] md:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* ════════════════════════════════════════════════════════════════════
            LEFT SIDEBAR (Drawer on mobile, Fixed on desktop)
        ════════════════════════════════════════════════════════════════════ */}
        <aside
          className={`flex flex-col h-full fixed left-0 top-0 z-50 transition-all duration-300 md:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full'
          } ${sidebarCollapsed ? 'md:w-16' : 'md:w-60'}`}
          style={{
            background: '#0A0E1A',
            borderRight: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <div className="flex items-center px-4 py-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
              <Factory className="w-5 h-5 text-white" />
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="ml-3 overflow-hidden">
                <div className="text-white font-bold text-sm leading-none">JobWork Pro</div>
                <div className="text-xs mt-0.5 font-medium" style={{ color: '#a5b4fc' }}>Contractor ERP</div>
              </div>
            )}
            <button onClick={() => setSidebarCollapsed((c) => !c)} className="hidden md:block ml-auto p-1 rounded-lg transition" style={{ color: '#4b5563' }}>
              <Menu className="w-4 h-4" />
            </button>
            <button onClick={() => setMobileMenuOpen(false)} className="md:hidden ml-auto p-1 rounded-lg text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#374151' }}>
                Job-Work Control
              </div>
            )}
            {NAV_ITEMS.filter((item) => !(item as any).ownerOnly || role === 'owner').map((item) => {
              const isActive = activeView === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id as any);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center rounded-xl transition-all duration-150"
                  style={{
                    padding: sidebarCollapsed && !mobileMenuOpen ? '10px 12px' : '9px 12px',
                    background: isActive ? 'rgba(99,102,241,0.15)' : 'transparent',
                    borderLeft: isActive ? '2px solid #6366f1' : '2px solid transparent',
                  }}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: isActive ? '#a5b4fc' : '#6b7280' }} />
                  {(!sidebarCollapsed || mobileMenuOpen) && (
                    <span className="ml-3 text-sm font-medium" style={{ color: isActive ? '#c7d2fe' : '#9ca3af' }}>
                      {item.label}
                    </span>
                  )}
                  {isActive && (!sidebarCollapsed || mobileMenuOpen) && <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ background: '#6366f1' }} />}
                </button>
              );
            })}

            <div className="pt-4 pb-2">
              <div className="border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }} />
            </div>

            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#374151' }}>
                Other Modules
              </div>
            )}

            {[
              { href: '/dispatch', label: 'Dispatch & Sales', icon: Truck },
            ].map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center rounded-xl transition-all duration-150"
                style={{ padding: sidebarCollapsed && !mobileMenuOpen ? '10px 12px' : '9px 12px' }}
              >
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: '#6b7280' }} />
                {(!sidebarCollapsed || mobileMenuOpen) && <span className="ml-3 text-sm font-medium" style={{ color: '#9ca3af' }}>{label}</span>}
              </Link>
            ))}
          </nav>

          <div className="px-3 py-4 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-2 px-2 py-2 rounded-xl" style={{ background: 'rgba(99,102,241,0.08)' }}>
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#6366f1' }}>J</div>
              {(!sidebarCollapsed || mobileMenuOpen) && (
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs font-semibold text-white/80 leading-none">Job-Work Desk</div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#a5b4fc' }}>{contractors.length} Contractors</div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ════════════════════════════════════════════════════════════════════
            MAIN CONTENT
        ════════════════════════════════════════════════════════════════════ */}
        <main className={`flex-1 flex flex-col h-full overflow-y-auto transition-all duration-300 ml-0 pb-20 md:pb-0 ${sidebarCollapsed ? 'md:ml-16' : 'md:ml-60'}`}>
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-3 border-b" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-xl border text-slate-700 hover:bg-slate-50 flex-shrink-0"
                style={{ borderColor: '#e5e7eb' }}
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">{currentPage.title}</h1>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">{currentPage.subtitle}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 ml-auto">
              <div className="hidden lg:flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg" style={{ background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a' }}>
                <Package className="w-3.5 h-3.5" />
                {totalPendingPcs.toLocaleString('en-IN')} pcs with contractors
              </div>
              <button
                onClick={() => setShowFabricModal(true)}
                className="flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl text-white transition shadow-sm hover:opacity-95"
                style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Fabric Purchase</span>
              </button>
              {canPay && (
                <button
                  onClick={() => {
                    if (contractors.length === 0) {
                      showToast('Please add a contractor first!');
                      setShowAddContractorModal(true);
                      return;
                    }
                    const first = contractors[0];
                    setSelectedContractorForPay(first);
                    setPayAmount(first.pending_balance > 0 ? String(first.pending_balance) : '');
                    setPayNotes('');
                    setShowPayModal(true);
                  }}
                  className="flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl text-white transition shadow-sm hover:opacity-95"
                  style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)' }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Payment</span>
                </button>
              )}
              <button
                onClick={openAddLotModal}
                className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-2 rounded-xl text-white transition shadow-sm hover:opacity-95"
                style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Issue Lot</span>
              </button>
              <button
                onClick={() => openReceiveModal()}
                className="flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3.5 py-2 rounded-xl text-white transition shadow-sm hover:opacity-95"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Receive</span>
              </button>
              <button
                onClick={handleExportFullPdf}
                className="flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl text-white transition shadow-sm hover:opacity-95"
                style={{ background: 'linear-gradient(135deg,#e11d48,#be123c)' }}
                title="Export Full Dashboard Report (PDF)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
              <button
                onClick={handleExportAllBackup}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 sm:px-3 py-2 rounded-xl border transition hover:bg-slate-50"
                style={{ borderColor: '#e5e7eb', color: '#475569' }}
                title="Export Full ERP Backup (JSON)"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Backup</span>
              </button>
              <button
                onClick={fetchData}
                className="flex items-center gap-1 text-xs font-medium p-2 sm:px-3 sm:py-2 rounded-xl border transition hover:bg-slate-50"
                style={{ borderColor: '#e5e7eb', color: '#6b7280' }}
                aria-label="Refresh"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {/* KPI Row */}
          {!loading && (
            <div className="px-3 sm:px-6 pt-4 pb-2 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {[
                { label: 'Total Lots', value: lots.length, icon: Hash, color: '#6366f1', bg: '#eef2ff', trend: 'Issued' },
                { label: 'Given Pcs', value: totalGivenPcs.toLocaleString('en-IN'), icon: Scissors, color: '#8b5cf6', bg: '#f5f3ff', trend: 'Outward' },
                { label: 'Received Back', value: totalReceivedPcs.toLocaleString('en-IN'), icon: CheckCircle2, color: '#10b981', bg: '#f0fdf4', trend: `${Math.round((totalReceivedPcs / Math.max(1, totalGivenPcs)) * 100)}%` },
                { label: 'Pending Pcs', value: totalPendingPcs.toLocaleString('en-IN'), icon: Package, color: '#f59e0b', bg: '#fffbeb', trend: 'With Contractors' },
                { label: 'Payment Due', value: `₹${(totalWagesPending / 1000).toFixed(1)}k`, icon: IndianRupee, color: '#ec4899', bg: '#fdf2f8', trend: 'On Recd Pcs' },
                { label: 'Contractors', value: contractors.length, icon: Users, color: '#06b6d4', bg: '#ecfeff', trend: 'Active Units' },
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

          {loading && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-sm font-semibold text-slate-600">Loading Job-Work Contractors & Lots…</div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: OVERVIEW
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'overview' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              {/* Quick Start Onboarding (shown when fresh & empty) */}
              {lots.length === 0 && contractors.length === 0 && (
                <div className="rounded-2xl border p-6 bg-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4" style={{ borderColor: '#c7d2fe', background: 'linear-gradient(135deg,#eef2ff,#f5f3ff)' }}>
                  <div>
                    <div className="text-sm font-black text-indigo-950">Welcome to JobWork Pro ERP — Ready to Start</div>
                    <p className="text-xs text-indigo-700 mt-1">Set up your business in 3 quick steps: add your contractors, add your product styles &amp; rates, then issue your first lot.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setShowAddContractorModal(true)} className="px-3.5 py-2 rounded-xl text-xs font-bold text-white" style={{ background: '#4f46e5' }}>
                      1. + Add Contractor
                    </button>
                    <button onClick={() => { setActiveView('products'); openAddProduct(); }} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-indigo-700 border" style={{ borderColor: '#c7d2fe' }}>
                      2. + Add Product
                    </button>
                    <button onClick={openAddLotModal} className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white">
                      3. + Issue First Lot
                    </button>
                  </div>
                </div>
              )}
              {/* Quick Tiles */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { title: 'Job-Work Lots', desc: `${totalGivenPcs} given · ${totalReceivedPcs} recd · ${totalPendingPcs} pending`, icon: List, color: '#6366f1', bg: '#eef2ff', action: 'Track Lots', view: 'list' as const, badge: `${lots.length} lots` },
                  { title: 'Contractors', desc: `${contractors.length} contractors · ₹${totalWagesPending.toLocaleString('en-IN')} payment due`, icon: Wallet, color: '#f59e0b', bg: '#fffbeb', action: 'View Contractors', view: 'wages' as const, badge: 'Payments' },
                  { title: 'Stage Board', desc: 'Visual flow: Issued → Partial Recd → Full Recd → Packed', icon: LayoutGrid, color: '#8b5cf6', bg: '#f5f3ff', action: 'Open Board', view: 'kanban' as const, badge: 'Kanban' },
                  { title: 'AI Assistant', desc: 'Ask contractor pending pieces or payment balances instantly', icon: Bot, color: '#10b981', bg: '#f0fdf4', action: 'Ask AI', view: 'assistant' as const, badge: 'Live' },
                ].map((c, i) => {
                  const Icon = c.icon;
                  return (
                    <button key={i} onClick={() => setActiveView(c.view)} className="text-left p-5 rounded-2xl border transition hover:shadow-lg group" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: c.bg }}>
                          <Icon className="w-5 h-5" style={{ color: c.color }} />
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: c.bg, color: c.color }}>{c.badge}</span>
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

              {/* Pending Receiving Table */}
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Pending Receiving from Contractors</div>
                    <div className="text-xs text-slate-400">Live tracking of pieces given vs received back</div>
                  </div>
                  <button onClick={() => setActiveView('list')} className="text-xs font-semibold text-indigo-600">View All Lots →</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Lot #', 'Contractor', 'Design Code', 'Given', 'Received', 'Pending', 'Payable', 'Action'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lots.filter((l) => getPending(l) > 0).slice(0, 8).map((lot, i) => {
                        const given = getGiven(lot);
                        const recd = getReceived(lot);
                        const pending = getPending(lot);
                        return (
                          <tr key={i} className="hover:bg-slate-50 transition">
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-slate-900 text-white">#{lot.lot_no}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-900">{lot.worker_name}</div>
                              <div className="text-[10px] text-slate-400">{lot.worker_hindi}</div>
                            </td>
                            <td className="px-4 py-3 font-mono text-indigo-600 font-semibold">{lot.code}</td>
                            <td className="px-4 py-3 font-bold text-slate-800">{given}</td>
                            <td className="px-4 py-3 font-bold text-emerald-600">{recd}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                                {pending} pending
                              </span>
                              <div className="mt-1">
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] font-bold"
                                  style={{
                                    background: getDaysPending(lot) > 7 ? '#fef2f2' : getDaysPending(lot) > 3 ? '#fffbeb' : '#f1f5f9',
                                    color: getDaysPending(lot) > 7 ? '#dc2626' : getDaysPending(lot) > 3 ? '#d97706' : '#475569',
                                  }}
                                >
                                  {getDaysPending(lot) === 0 ? 'Today' : `${getDaysPending(lot)}d old`}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">₹{lot.wage_earned.toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => { setReceiveLot(lot); setReceiveQtyInput(String(Math.min(50, pending))); }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                                  style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                                >
                                  <Plus className="w-3 h-3" /> Receive Pcs
                                </button>
                                {canDelete && (
                                  <button
                                    onClick={() => handleDeleteLot(lot.lot_no)}
                                    title="Delete Lot"
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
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
              </div>

              {/* Job-Worker-Wise Summary Table */}
              <div className="rounded-2xl border overflow-hidden" style={{ background: '#fff', borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Job-Worker-Wise Summary (All {contractors.length} Contractors)</div>
                    <div className="text-xs text-slate-400">Total pieces given, received back, and pending per contractor</div>
                  </div>
                  <button onClick={() => setActiveView('wages')} className="text-xs font-semibold text-indigo-600">Open Contractor Cards →</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Contractor', 'Lots', 'Given Pcs', 'Received Pcs', 'Pending Pcs', 'Payable', 'Paid', 'Balance Due'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {contractors.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-slate-900">{c.name}</div>
                            <div className="text-[10px] text-slate-400">{c.hindi_name}</div>
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">{c.lots_count}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{c.total_given.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-bold text-emerald-600">{c.total_received.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5">
                            {c.total_pending_pcs > 0 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                                {c.total_pending_pcs.toLocaleString('en-IN')} pending
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">0</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-indigo-600">₹{c.gross_earned.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-semibold text-emerald-600">₹{c.total_paid.toLocaleString('en-IN')}</td>
                          <td className="px-4 py-2.5 font-black" style={{ color: c.pending_balance > 0 ? '#f59e0b' : '#10b981' }}>
                            ₹{Math.max(0, c.pending_balance).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 font-black text-slate-900" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
                        <td className="px-4 py-3">GRAND TOTAL ({contractors.length} Contractors)</td>
                        <td className="px-4 py-3">{lots.length}</td>
                        <td className="px-4 py-3">{totalGivenPcs.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-emerald-600">{totalReceivedPcs.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-amber-600">{totalPendingPcs.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-indigo-600">₹{totalWagesEarned.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-emerald-600">₹{totalWagesPaid.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3 text-amber-600">₹{totalWagesPending.toLocaleString('en-IN')}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: JOB-WORK LOTS LIST
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'list' && (
            <div className="px-3 sm:px-6 pb-8 pt-4 space-y-4">
              {canDelete && selectedLotNos.length > 0 && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-rose-800">
                    {selectedLotNos.length} {selectedLotNos.length === 1 ? 'lot' : 'lots'} selected
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedLotNos([])}
                      className="px-3 py-1.5 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                    <button
                      onClick={handleBulkDeleteLots}
                      disabled={isBulkDeleting}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isBulkDeleting ? 'Deleting…' : `Delete Selected (${selectedLotNos.length})`}
                    </button>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search contractor, lot #, design code…"
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb', background: '#fff' }}
                  />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {(['ALL', 'PENDING', 'PARTIAL', 'COMPLETE', 'UNIT-A', 'UNIT-B', 'UNIT-C'] as const).map((f) => (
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
                  onChange={(e) => setGroupBy(e.target.value as any)}
                  className="text-xs px-3 py-2 rounded-xl border outline-none"
                  style={{ borderColor: '#e5e7eb', background: '#fff', color: '#6b7280' }}
                >
                  <option value="none">No Grouping</option>
                  <option value="worker">Group by Contractor</option>
                  <option value="status">Group by Stage</option>
                  <option value="factory">Group by Unit</option>
                </select>
                <button
                  onClick={() =>
                    downloadCsv(
                      `jobwork-lots-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Lot #', 'Date', 'Days Pending', 'Design Code', 'Contractor', 'Unit', 'Given Pcs', 'Received Pcs', 'Rejection Pcs', 'Shortage Pcs', 'Pending Pcs', 'Rate (₹)', 'Payable (₹)', 'Stage', 'Fabric', 'Meters Used', 'Notes'],
                      filteredLots.map((l) => [
                        l.lot_no,
                        l.date,
                        getPending(l) > 0 ? getDaysPending(l) : 0,
                        l.code,
                        l.worker_name,
                        l.factory || 'UNIT-A',
                        getGiven(l),
                        getReceived(l),
                        getRejection(l),
                        getShortage(l),
                        getPending(l),
                        l.stitching_rate,
                        l.wage_earned,
                        STATUS_CONFIG[l.status || 'verified']?.label || l.status || '',
                        l.fabric_name || '',
                        l.fabric_consumed_mtr || 0,
                        l.closure_note || '',
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                  style={{ borderColor: '#e5e7eb' }}
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>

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
                          {canDelete && (
                            <th className="px-3 py-3 text-left w-8">
                              <input
                                type="checkbox"
                                aria-label="Select all lots in group"
                                checked={groupLots.length > 0 && groupLots.every((l) => selectedLotNos.includes(l.lot_no))}
                                onChange={(e) => {
                                  const groupIds = groupLots.map((l) => l.lot_no);
                                  if (e.target.checked) {
                                    setSelectedLotNos((prev) => Array.from(new Set([...prev, ...groupIds])));
                                  } else {
                                    setSelectedLotNos((prev) => prev.filter((id) => !groupIds.includes(id)));
                                  }
                                }}
                                className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                              />
                            </th>
                          )}
                          {['Lot #', 'Date', 'Code', 'Contractor', 'Given', 'Received', 'Pending', 'Rate', 'Payable', 'Stage', 'Action'].map((h) => (
                            <th key={h} className="px-3 py-3 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {groupLots.map((lot, i) => {
                          const st = STATUS_CONFIG[lot.status || 'verified'];
                          const given = getGiven(lot);
                          const recd = getReceived(lot);
                          const pending = getPending(lot);
                          const isSelected = selectedLotNos.includes(lot.lot_no);
                          return (
                            <tr key={i} className={`border-t hover:bg-indigo-50/30 transition ${isSelected ? 'bg-rose-50/40' : ''}`} style={{ borderColor: '#f3f4f6' }}>
                              {canDelete && (
                                <td className="px-3 py-2.5">
                                  <input
                                    type="checkbox"
                                    aria-label={`Select Lot #${lot.lot_no}`}
                                    checked={isSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedLotNos((prev) => (prev.includes(lot.lot_no) ? prev : [...prev, lot.lot_no]));
                                      } else {
                                        setSelectedLotNos((prev) => prev.filter((id) => id !== lot.lot_no));
                                      }
                                    }}
                                    className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer"
                                  />
                                </td>
                              )}
                              <td className="px-3 py-2.5">
                                <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 text-white">#{lot.lot_no}</span>
                              </td>
                              <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{lot.date}</td>
                              <td className="px-3 py-2.5 font-mono font-bold text-indigo-600">{lot.code}</td>
                              <td className="px-3 py-2.5">
                                <div className="font-bold text-slate-800">{lot.worker_name}</div>
                                {lot.worker_hindi && <div className="text-[10px] text-slate-400">{lot.worker_hindi}</div>}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-slate-900">{given}</td>
                              <td className="px-3 py-2.5 font-bold text-emerald-600">
                                {recd}
                                {(getRejection(lot) > 0 || getShortage(lot) > 0) && (
                                  <div className="text-[10px] font-semibold text-rose-500">
                                    {getRejection(lot) > 0 ? `Rej: ${getRejection(lot)} ` : ''}
                                    {getShortage(lot) > 0 ? `Short: ${getShortage(lot)}` : ''}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5">
                                {pending > 0 ? (
                                  <div className="flex flex-col items-start gap-1">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">{pending}</span>
                                    <span
                                      className="px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap"
                                      style={{
                                        background: getDaysPending(lot) > 7 ? '#fef2f2' : getDaysPending(lot) > 3 ? '#fffbeb' : '#f1f5f9',
                                        color: getDaysPending(lot) > 7 ? '#dc2626' : getDaysPending(lot) > 3 ? '#d97706' : '#475569',
                                      }}
                                    >
                                      {getDaysPending(lot) === 0 ? 'Today' : `${getDaysPending(lot)}d pending`}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">0</span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">₹{lot.stitching_rate}</td>
                              <td className="px-3 py-2.5 font-bold text-emerald-600">₹{lot.wage_earned.toLocaleString('en-IN')}</td>
                              <td className="px-3 py-2.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.bg} ${st.color}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                                  {st.label}
                                </span>
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  {pending > 0 ? (
                                    <button
                                      onClick={() => { setReceiveLot(lot); setReceiveQtyInput(String(Math.min(50, pending))); }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold text-white"
                                      style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                                    >
                                      <Plus className="w-3 h-3" /> Receive
                                    </button>
                                  ) : (
                                    <span className="text-[10px] text-emerald-600 font-bold">Done</span>
                                  )}
                                  {canDelete && (
                                    <button
                                      onClick={() => handleDeleteLot(lot.lot_no)}
                                      title="Delete Lot (Owner/Authorized)"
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
                      <tfoot>
                        <tr className="border-t-2 font-black text-slate-900" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
                          <td className="px-3 py-3" colSpan={4}>TOTAL ({groupLots.length} Lots)</td>
                          <td className="px-3 py-3">{groupLots.reduce((a, l) => a + getGiven(l), 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-3 text-emerald-600">{groupLots.reduce((a, l) => a + getReceived(l), 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-3 text-amber-600">{groupLots.reduce((a, l) => a + getPending(l), 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-3" />
                          <td className="px-3 py-3 text-emerald-600">₹{groupLots.reduce((a, l) => a + (Number(l.wage_earned) || 0), 0).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-3" colSpan={2} />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: KANBAN STAGE BOARD
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'kanban' && (
            <div className="px-6 pb-8 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { key: 'cutting', label: 'Issued (0 Recd)', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a' },
                  { key: 'stitching', label: 'Partial Received', color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe' },
                  { key: 'verified', label: 'Full Received', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' },
                  { key: 'bagged', label: 'Packed / Ready', color: '#10b981', bg: '#f0fdf4', border: '#a7f3d0' },
                ].map((col) => {
                  const colLots = lots.filter((l) => (l.status || 'verified') === col.key);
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
                        {colLots.map((lot, i) => {
                          const g = getGiven(lot);
                          const r = getReceived(lot);
                          const p = getPending(lot);
                          return (
                            <div key={i} className="rounded-xl p-3 border hover:shadow-md transition" style={{ background: '#fff', borderColor: '#f3f4f6' }}>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 text-white">#{lot.lot_no}</span>
                                {p > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">{p} pending</span>}
                              </div>
                              <div className="text-xs font-bold text-slate-800">{lot.worker_name}</div>
                              <div className="text-[10px] text-slate-500 font-mono mb-2">{lot.code}</div>
                              <div className="flex items-center justify-between text-[10px] text-slate-600">
                                <span>Given: <b>{g}</b> · Recd: <b className="text-emerald-600">{r}</b></span>
                                <span className="font-bold" style={{ color: col.color }}>₹{lot.wage_earned.toLocaleString('en-IN')}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: AI SCANNER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'scanner' && (
            <div className="px-3 sm:px-6 pb-8 pt-4">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-5 lg:h-[calc(100vh-220px)]">
                <div className="lg:col-span-2 h-72 lg:h-auto rounded-2xl overflow-hidden border flex flex-col" style={{ background: '#0a0e1a', borderColor: '#1e293b' }}>
                  <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: '#1e293b' }}>
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-bold text-white">Job-Work Register / Challan</span>
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" />
                    <button onClick={() => fileInputRef.current?.click()} className="text-xs px-3 py-1.5 rounded-lg font-semibold text-indigo-200 bg-indigo-500/20">
                      <Upload className="w-3 h-3 inline mr-1" />Upload
                    </button>
                  </div>
                  <div className="flex-1 overflow-hidden relative">
                    {registerImage && (
                      <img src={registerImage} alt="Register" className="w-full h-full object-contain transition-transform" style={{ transform: `scale(${zoomLevel}) rotate(${rotation}deg)` }} />
                    )}
                    {isScanning && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85">
                        <div className="text-sm font-bold text-white">Gemini AI Scanning…</div>
                      </div>
                    )}
                  </div>
                  <div className="px-4 py-3 flex items-center gap-2 border-t" style={{ borderColor: '#1e293b' }}>
                    <button onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))} className="p-2 rounded-lg text-slate-400 bg-white/5"><ZoomIn className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))} className="p-2 rounded-lg text-slate-400 bg-white/5"><ZoomOut className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setRotation((r) => (r + 90) % 360)} className="p-2 rounded-lg text-slate-400 bg-white/5"><RotateCw className="w-3.5 h-3.5" /></button>
                    <span className="text-xs text-slate-500 ml-auto">{Math.round(zoomLevel * 100)}%</span>
                  </div>
                </div>

                <div className="lg:col-span-3 flex flex-col gap-4">
                  <div className="rounded-2xl p-4 border flex items-center gap-3 bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <button onClick={() => runOCR(registerImage)} disabled={isScanning} className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                      <Sparkles className="w-4 h-4" />
                      {isScanning ? 'Scanning…' : 'Run AI Scan'}
                    </button>
                    {ocrSuccess && extractedRows.length > 0 && (
                      <>
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl">{extractedRows.length} rows extracted</span>
                        <button onClick={handleCommitLots} className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm text-white bg-emerald-500">
                          <Check className="w-4 h-4" />
                          {commitSuccess ? 'Saved!' : 'Commit to Job-Work ERP'}
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex-1 rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="overflow-auto max-h-[calc(100vh-380px)]">
                      <table className="w-full text-xs">
                        <thead>
                          <tr style={{ background: '#f9fafb' }}>
                            {['Lot#', 'Contractor', 'Code', 'Given Pcs', 'Rate', 'Amount'].map((h) => (
                              <th key={h} className="px-3 py-2.5 text-left font-semibold uppercase tracking-wider text-slate-500" style={{ fontSize: 10 }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {extractedRows.map((row, i) => (
                            <tr key={i} className="border-t" style={{ borderColor: '#f3f4f6' }}>
                              <td className="px-3 py-2 font-mono font-bold">#{row.lot_no}</td>
                              <td className="px-3 py-2 font-medium">{row.worker_name}</td>
                              <td className="px-3 py-2 font-mono text-indigo-600">{row.code}</td>
                              <td className="px-3 py-2 font-bold">{row.pieces}</td>
                              <td className="px-3 py-2">₹{row.stitching_rate}</td>
                              <td className="px-3 py-2 font-bold text-emerald-600">₹{row.wage_earned}</td>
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
              VIEW: CONTRACTORS & PAYMENTS
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'wages' && (
            <div className="px-6 pb-8 pt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500">Manage job-work contractor units, pending pieces &amp; settlements</div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `jobwork-contractors-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Name', 'Details', 'Phone', 'Lots', 'Given Pcs', 'Received Pcs', 'Pending Pcs', 'Earned (₹)', 'Paid (₹)', 'Balance Due (₹)'],
                        contractors.map((c) => [
                          c.name,
                          c.hindi_name,
                          c.phone || '',
                          c.lots_count,
                          c.total_given,
                          c.total_received,
                          c.total_pending_pcs,
                          c.gross_earned,
                          c.total_paid,
                          c.pending_balance,
                        ])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <button
                    onClick={() => setShowAddContractorModal(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Contractor
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {[
                  { label: 'Payable (On Received Pcs)', value: `₹${totalWagesEarned.toLocaleString('en-IN')}`, color: '#6366f1', bg: '#eef2ff' },
                  { label: 'Total Paid to Contractors', value: `₹${totalWagesPaid.toLocaleString('en-IN')}`, color: '#10b981', bg: '#f0fdf4' },
                  { label: 'Balance Due', value: `₹${totalWagesPending.toLocaleString('en-IN')}`, color: '#f59e0b', bg: '#fffbeb' },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-4 border flex items-center gap-4 bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl font-black" style={{ background: s.bg, color: s.color }}>₹</div>
                    <div>
                      <div className="text-xs text-slate-500 font-medium">{s.label}</div>
                      <div className="text-lg font-black text-slate-900">{s.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {contractors.length === 0 ? (
                <div className="rounded-2xl border p-12 bg-white text-center space-y-3" style={{ borderColor: '#e5e7eb' }}>
                  <Users className="w-10 h-10 text-indigo-400 mx-auto" />
                  <div className="text-sm font-bold text-slate-900">No Contractors Added Yet</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Add your job-work contractors (with their tailor team size, area, and phone) to start issuing lots and tracking balances.</p>
                  <button onClick={() => setShowAddContractorModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Plus className="w-4 h-4" /> Add Your First Contractor
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {contractors.map((c, i) => {
                  const isDue = c.pending_balance > 0;
                  const pctRecd = c.total_given > 0 ? Math.round((c.total_received / c.total_given) * 100) : 0;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border p-4 flex flex-col gap-3 hover:shadow-md transition bg-white"
                      style={{
                        borderColor: '#e5e7eb',
                        borderLeft: `4px solid ${c.total_pending_pcs > 0 ? '#f59e0b' : '#10b981'}`,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-black text-white flex-shrink-0" style={{ background: `hsl(${(i * 37) % 360},65%,50%)` }}>
                          {c.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-slate-900 truncate">{c.name}</div>
                          <div className="text-xs text-slate-400">{c.hindi_name}</div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: c.total_pending_pcs > 0 ? '#fffbeb' : '#f0fdf4', color: c.total_pending_pcs > 0 ? '#d97706' : '#16a34a' }}>
                          {c.total_pending_pcs > 0 ? `${c.total_pending_pcs} pcs pending` : 'All Received'}
                        </span>
                      </div>

                      {/* Given vs Received Progress */}
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>Given: <b>{c.total_given}</b> · Recd: <b className="text-emerald-600">{c.total_received}</b></span>
                          <span className="font-bold text-indigo-600">{pctRecd}%</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden bg-slate-100">
                          <div className="h-full rounded-full" style={{ width: `${pctRecd}%`, background: pctRecd === 100 ? '#10b981' : '#6366f1' }} />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl py-2 bg-slate-50">
                          <div className="text-xs font-black text-indigo-600">₹{c.gross_earned.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-slate-400">Earned</div>
                        </div>
                        <div className="rounded-xl py-2 bg-slate-50">
                          <div className="text-xs font-black text-emerald-600">₹{c.total_paid.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-slate-400">Paid</div>
                        </div>
                        <div className="rounded-xl py-2 bg-slate-50">
                          <div className="text-xs font-black" style={{ color: c.pending_balance > 0 ? '#f59e0b' : c.pending_balance < 0 ? '#0284c7' : '#10b981' }}>
                            ₹{Math.abs(c.pending_balance).toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {c.pending_balance < 0 ? 'Advance' : 'Due'}
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button onClick={() => { setPassbookContractor(c); setShowPassbookModal(true); }} className="flex-1 py-1.5 text-xs font-semibold rounded-xl border text-slate-600 hover:bg-slate-50" style={{ borderColor: '#e5e7eb' }}>
                          <BookOpen className="w-3 h-3 inline mr-1" />Passbook
                        </button>
                        {c.total_pending_pcs > 0 && (
                          <button
                            onClick={() => {
                              const firstPendingLot = lots.find(
                                (l) => (l.worker_id === c.id || l.worker_name === c.name) && getPending(l) > 0
                              );
                              openReceiveModal(firstPendingLot);
                            }}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-xl text-white"
                            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                          >
                            <Plus className="w-3 h-3 inline mr-1" />Receive
                          </button>
                        )}
                        {canPay && (
                          <button
                            onClick={() => {
                              setSelectedContractorForPay(c);
                              setPayAmount(c.pending_balance > 0 ? String(c.pending_balance) : '');
                              setPayNotes('');
                              setShowPayModal(true);
                            }}
                            className="flex-1 py-1.5 text-xs font-semibold rounded-xl text-white"
                            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                          >
                            <CreditCard className="w-3 h-3 inline mr-1" />Pay
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteContractor(c.id, c.name)}
                            title="Delete Contractor"
                            className="px-2.5 py-1.5 rounded-xl border text-rose-500 hover:bg-rose-50"
                            style={{ borderColor: '#fecdd3' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: DAILY DAY BOOK & PAYMENT HISTORY
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'daybook' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              {/* Filter Bar */}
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

              {/* Payment History with Print Parchi */}
              {(dayBookType === 'ALL' || dayBookType === 'PAYMENTS') && (
                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Contractor Payment History</div>
                      <div className="text-xs text-slate-400">Click &ldquo;Print Parchi&rdquo; on any entry to print a payment voucher</div>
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
                            `jobwork-payments-${new Date().toISOString().slice(0, 10)}.csv`,
                            ['Parchi #', 'Date', 'Contractor', 'Mode', 'Notes', 'Amount (₹)'],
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
                          {['Parchi #', 'Date', 'Contractor', 'Mode', 'Notes', 'Amount', 'Action'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments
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
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Daily Lots Day Book */}
              {(dayBookType === 'ALL' || dayBookType === 'LOTS') && (
                <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: '#f3f4f6' }}>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Daily Job-Work Register (Day Book)</div>
                      <div className="text-xs text-slate-400">Chronological log of all lots issued & received</div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Date', 'Lot #', 'Contractor', 'Design', 'Given', 'Received', 'Pending', 'Payable'].map((h) => (
                            <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lots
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
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: FABRIC STOCK & LOT CONSUMPTION
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'fabric' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Total Purchase Value', value: `₹${fabrics.reduce((s, f) => s + (Number(f.total_cost) || 0), 0).toLocaleString('en-IN')}`, color: '#6366f1', bg: '#eef2ff' },
                  { label: 'Paid to Suppliers', value: `₹${fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0).toLocaleString('en-IN')}`, color: '#10b981', bg: '#f0fdf4' },
                  { label: 'Fabric Balance Due', value: `₹${Math.max(0, fabrics.reduce((s, f) => s + (Number(f.total_cost) || 0), 0) - fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0)).toLocaleString('en-IN')}`, color: '#f59e0b', bg: '#fffbeb' },
                  { label: 'Active Fabric Batches', value: `${fabrics.length}`, color: '#8b5cf6', bg: '#f5f3ff' },
                ].map((s, i) => (
                  <div key={i} className="rounded-2xl p-4 border bg-white" style={{ borderColor: '#e5e7eb' }}>
                    <div className="text-xs text-slate-500 font-medium">{s.label}</div>
                    <div className="text-xl font-black mt-1" style={{ color: s.color }}>{s.value}</div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-500">Purchase fabric rolls and track automatic meter deductions per job-work lot</div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `jobwork-fabric-stock-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Date', 'Fabric Name', 'Supplier', 'Purchased (mtr)', 'Consumed (mtr)', 'Remaining (mtr)', 'Rate (₹/mtr)', 'Total Cost (₹)', 'Notes'],
                        fabrics.map((f) => [
                          f.date,
                          f.fabric_name,
                          f.supplier || '',
                          f.purchased_mtr,
                          f.consumed_mtr,
                          f.remaining_mtr,
                          f.rate_per_mtr,
                          f.total_cost,
                          f.notes || '',
                        ])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <button
                    onClick={() => setShowFabricModal(true)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    <Plus className="w-4 h-4" /> Purchase Fabric
                  </button>
                </div>
              </div>

              {fabrics.length === 0 ? (
                <div className="rounded-2xl border p-12 bg-white text-center space-y-3" style={{ borderColor: '#e5e7eb' }}>
                  <Layers className="w-10 h-10 text-indigo-400 mx-auto" />
                  <div className="text-sm font-bold text-slate-900">No Fabric Stock Added Yet</div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Add a fabric purchase (e.g. 5,000 mtr). When you issue lots and enter meters consumed, remaining stock updates automatically.</p>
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
                            <div className="text-xs font-black" style={{ color: due > 0 ? '#f59e0b' : '#10b981' }}>
                              ₹{Math.abs(due).toLocaleString('en-IN')}
                            </div>
                            <div className="text-[10px] text-slate-400">{due < 0 ? 'Advance' : 'Due'}</div>
                          </div>
                        </div>

                        {f.lots_used && f.lots_used.length > 0 && (
                          <div className="pt-1">
                            <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Lot-wise Consumption</div>
                            <div className="flex flex-wrap gap-1.5">
                              {f.lots_used.map((lu, idx) => (
                                <span key={idx} className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  Lot #{lu.lot_no} ({lu.contractor}): <b>{lu.mtr} {u}</b>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 gap-2">
                          {canPay && (
                            <button
                              onClick={() => {
                                setPayFabricTarget(f);
                                setPayFabricAmount(due > 0 ? String(due) : '');
                                setPayFabricNotes('');
                              }}
                              className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-white"
                              style={{ background: 'linear-gradient(135deg,#0ea5e9,#0284c7)' }}
                            >
                              <CreditCard className="w-3 h-3 inline mr-1" /> Pay Supplier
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

              {/* Fabric Supplier Payment History */}
              <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#f3f4f6' }}>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Fabric Supplier Payment History</div>
                    <div className="text-xs text-slate-400">All payments made to fabric mills / suppliers</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-600">
                      Total Paid: ₹{fabricPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0).toLocaleString('en-IN')}
                    </span>
                    <button
                      onClick={() =>
                        downloadCsv(
                          `jobwork-fabric-payments-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['Payment #', 'Date', 'Fabric', 'Supplier', 'Mode', 'Notes', 'Amount (₹)'],
                          fabricPayments.map((p) => [p.id, p.date, p.fabric_name, p.supplier, p.mode, p.notes || '', p.amount])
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
                        {['Payment #', 'Date', 'Fabric', 'Supplier', 'Mode', 'Notes', 'Amount', 'Action'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fabricPayments.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-4 py-8 text-center text-slate-400">No fabric payments recorded yet</td>
                        </tr>
                      ) : (
                        fabricPayments.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-mono font-bold text-slate-800">{p.id}</td>
                            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{p.date}</td>
                            <td className="px-4 py-3 font-bold text-slate-900">{p.fabric_name}</td>
                            <td className="px-4 py-3 text-slate-700">{p.supplier || '—'}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700">{p.mode}</span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{p.notes}</td>
                            <td className="px-4 py-3 font-black text-emerald-600">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                            <td className="px-4 py-3">
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteFabricPayment(p.id)}
                                  className="p-1.5 rounded-xl border text-rose-500 hover:bg-rose-50"
                                  style={{ borderColor: '#fecdd3' }}
                                >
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
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: SELF-SERVICE PRODUCT MASTER
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'products' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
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
                        `jobwork-products-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Design Code', 'Product Name', 'Category', 'Fabric/GSM', 'Sizes', 'Job-Work Rate (₹)', 'Wholesale Rate (₹)', 'Notes'],
                        customProducts.map((p) => [
                          p.code,
                          p.name,
                          p.category,
                          p.gsm,
                          p.sizes,
                          p.job_work_rate,
                          p.wholesale_rate,
                          p.notes || '',
                        ])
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
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Add your own garment styles, job-work rates, wholesale rates, and photos. They automatically appear as presets when issuing lots.</p>
                  <button onClick={openAddProduct} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Plus className="w-4 h-4" /> Add Your First Product
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {customProducts
                    .filter(
                      (p) =>
                        !prodSearch ||
                        p.code.toLowerCase().includes(prodSearch.toLowerCase()) ||
                        p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
                        p.category.toLowerCase().includes(prodSearch.toLowerCase())
                    )
                    .map((p) => (
                      <div key={p.id} className="rounded-2xl border overflow-hidden bg-white flex flex-col hover:shadow-lg transition" style={{ borderColor: '#e5e7eb' }}>
                        <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden flex items-center justify-center">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className="w-full h-full object-cover object-top" />
                          ) : (
                            <Shirt className="w-12 h-12 text-slate-300" />
                          )}
                          <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 text-white">
                            {p.category} · {p.gsm}
                          </span>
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
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: ANALYTICS
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'analytics' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              <div className="rounded-2xl border p-5 bg-white" style={{ borderColor: '#e5e7eb' }}>
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm font-bold text-slate-900">Pending Pieces by Contractor</div>
                  <button
                    onClick={() =>
                      downloadCsv(
                        `jobwork-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Contractor', 'Details', 'Given Pcs', 'Received Pcs', 'Pending Pcs', 'Earned (₹)', 'Paid (₹)', 'Due (₹)'],
                        contractors.map((c) => [
                          c.name,
                          c.hindi_name,
                          c.total_given,
                          c.total_received,
                          c.total_pending_pcs,
                          c.gross_earned,
                          c.total_paid,
                          c.pending_balance,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </div>
                <div className="space-y-3">
                  {[...contractors].sort((a, b) => b.total_pending_pcs - a.total_pending_pcs).slice(0, 8).map((c) => {
                    const pct = c.total_given > 0 ? Math.round((c.total_pending_pcs / c.total_given) * 100) : 0;
                    return (
                      <div key={c.id}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-slate-700">{c.name} ({c.hindi_name})</span>
                          <span className="font-bold text-amber-600">{c.total_pending_pcs} / {c.total_given} pcs pending</span>
                        </div>
                        <div className="h-2 rounded-full overflow-hidden bg-slate-100">
                          <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: AI ASSISTANT
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'assistant' && (
            <div className="px-3 sm:px-6 pb-6 pt-4 flex flex-col md:flex-row gap-4 md:gap-5 h-[calc(100vh-200px)] min-h-[440px]">
              <div className="flex md:hidden gap-2 overflow-x-auto pb-1 flex-shrink-0">
                {[
                  'Show pending contractor dues',
                  'Pending job work summary',
                  'Top contractors by output',
                  'Show pending dispatch orders',
                ].map((q, i) => (
                  <button key={i} onClick={() => handleAskAssistant(q)} className="whitespace-nowrap text-[11px] px-3 py-1.5 rounded-full border bg-white text-slate-600 flex-shrink-0" style={{ borderColor: '#e5e7eb' }}>
                    {q}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex flex-col rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-5 py-3.5 border-b flex items-center gap-3" style={{ background: 'linear-gradient(135deg,#0a0e1a,#1e293b)' }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Job-Work AI Assistant</div>
                    <div className="text-[10px] text-indigo-300">Live access to 12 contractors, given/received pcs & payments</div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className="max-w-md px-4 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap"
                        style={
                          msg.sender === 'user'
                            ? { background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff' }
                            : { background: '#fff', color: '#374151', border: '1px solid #e5e7eb' }
                        }
                      >
                        {msg.text}
                        <div className="text-[10px] mt-1 opacity-60">{msg.time}</div>
                      </div>
                    </div>
                  ))}
                  {isAsking && <div className="text-xs text-slate-400">Thinking…</div>}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-4 py-3.5 border-t" style={{ borderColor: '#f3f4f6' }}>
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAskAssistant()}
                      placeholder="Ask: Ramesh Job Works pending pieces or Balaji payment due"
                      className="flex-1 px-4 py-2.5 text-xs rounded-xl border outline-none"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                    <button onClick={() => handleAskAssistant()} disabled={isAsking} className="px-4 py-2.5 rounded-xl text-white font-semibold text-xs" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="w-64 hidden md:flex flex-col gap-4">
                <div className="rounded-2xl border p-4 bg-white" style={{ borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold text-slate-900 mb-3">Quick Queries</div>
                  <div className="space-y-2">
                    {[
                      'Show pending contractor dues',
                      'Pending job work summary',
                      'Top contractors by output',
                      'Show pending dispatch orders',
                      'Total receivables summary',
                    ].map((q, i) => (
                      <button key={i} onClick={() => handleAskAssistant(q)} className="w-full text-left text-xs px-3 py-2 rounded-xl border hover:border-indigo-300 hover:bg-indigo-50 text-slate-600" style={{ borderColor: '#e5e7eb' }}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              VIEW: USERS & ACCESS CONTROL (OWNER ONLY)
          ══════════════════════════════════════════════════════════════════ */}
          {!loading && activeView === 'users' && role === 'owner' && (
            <div className="px-6 pb-8 pt-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-semibold text-slate-500">
                  Only the Owner can add staff/managers, change PINs, or grant Edit &amp; Delete permissions.
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      downloadCsv(
                        `jobwork-users-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['ID', 'Name', 'Role', 'Can Edit', 'Can Delete', 'Can Pay', 'Active'],
                        erpUsers.map((u) => [
                          u.id,
                          u.name,
                          u.role,
                          u.role === 'owner' || u.canEdit ? 'Yes' : 'No',
                          u.role === 'owner' || u.canDelete ? 'Yes' : 'No',
                          u.role === 'owner' || u.canPay ? 'Yes' : 'No',
                          u.active !== false ? 'Active' : 'Disabled',
                        ])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                  <button
                    onClick={() => setShowPins((s) => !s)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showPins ? 'Hide PINs' : 'Show PINs'}
                  </button>
                  <button
                    onClick={openAddUser}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    <Plus className="w-4 h-4" /> Add User
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['User', 'Role', 'PIN', 'Permissions', 'Status', 'Actions'].map((h) => (
                          <th key={h} className="px-4 py-3 text-left font-semibold text-slate-500 uppercase tracking-wider" style={{ fontSize: 10 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {erpUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{u.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{u.id}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase"
                              style={{
                                background: u.role === 'owner' ? '#fef3c7' : u.role === 'manager' ? '#eef2ff' : '#f1f5f9',
                                color: u.role === 'owner' ? '#b45309' : u.role === 'manager' ? '#4f46e5' : '#475569',
                              }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-700">
                            {showPins ? u.pin : '••••'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              {(u.role === 'owner' || u.canEdit) && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700">Edit</span>
                              )}
                              {(u.role === 'owner' || u.canDelete) && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700">Delete</span>
                              )}
                              {(u.role === 'owner' || u.canPay) && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">Pay</span>
                              )}
                              {u.role !== 'owner' && !u.canEdit && !u.canDelete && !u.canPay && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">Issue &amp; Receive Only</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleToggleUserActive(u)}
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                              style={{
                                background: u.active !== false ? '#f0fdf4' : '#fef2f2',
                                color: u.active !== false ? '#16a34a' : '#dc2626',
                              }}
                            >
                              {u.active !== false ? 'Active' : 'Disabled'}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => openEditUser(u)}
                                className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                style={{ borderColor: '#e5e7eb' }}
                              >
                                <Edit3 className="w-3 h-3 inline mr-1" />Edit
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 rounded-lg border text-rose-600 hover:bg-rose-50"
                                style={{ borderColor: '#fecdd3' }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Bottom Navigation Bar */}
          <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t flex items-center justify-around py-1.5 px-2 shadow-lg print:hidden" style={{ borderColor: '#e5e7eb' }}>
            {[
              { id: 'overview', label: 'Overview', icon: Gauge },
              { id: 'list', label: 'Lots', icon: List },
              { id: 'wages', label: 'Contractors', icon: Wallet },
              { id: 'fabric', label: 'Fabric', icon: Layers },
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
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center px-2.5 py-1 rounded-xl text-[10px] font-semibold text-slate-600"
            >
              <Menu className="w-4 h-4 mb-0.5" />
              <span>More</span>
            </button>
          </nav>
        </main>

        {/* ════════════════════════════════════════════════════════════════════
            MODALS
        ════════════════════════════════════════════════════════════════════ */}

        {/* Receive / Reject / Shortage Modal */}
        {receiveLot && (() => {
          const curPending = getPending(receiveLot);
          const qGood = Math.max(0, Number(receiveQtyInput) || 0);
          const qRej = Math.max(0, Number(receiveRejInput) || 0);
          const qShort = Math.max(0, Number(receiveShortInput) || 0);
          const totalEntered = qGood + qRej + qShort;
          const isOver = totalEntered > curPending;
          const remainingAfter = Math.max(0, curPending - totalEntered);
          return (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
              <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white shadow-2xl max-h-[90vh] flex flex-col" style={{ borderColor: '#e5e7eb' }}>
                <div className="px-5 py-4 border-b flex items-center justify-between flex-shrink-0" style={{ background: '#0a0e1a' }}>
                  <div>
                    <div className="text-sm font-bold text-white">Receive / Rejection / Shortage</div>
                    <div className="text-[11px] text-emerald-300">Updates received, rejection, shortage &amp; closes lot</div>
                  </div>
                  <button onClick={() => setReceiveLot(null)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
                </div>
                <div className="p-5 space-y-3.5 overflow-y-auto">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Select Pending Lot &amp; Contractor</label>
                    <select
                      value={receiveLot.lot_no}
                      onChange={(e) => {
                        const next = lots.find((l) => Number(l.lot_no) === Number(e.target.value));
                        if (next) {
                          setReceiveLot(next);
                          setReceiveQtyInput(String(Math.min(50, getPending(next))));
                          setReceiveRejInput('0');
                          setReceiveShortInput('0');
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border outline-none focus:ring-2 focus:ring-emerald-200"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      {lots.filter((l) => getPending(l) > 0).map((l) => (
                        <option key={l.lot_no} value={l.lot_no}>
                          #{l.lot_no} — {l.worker_name} ({getPending(l)} pcs pending)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-50 text-xs space-y-1">
                    <div className="font-bold text-slate-900">{receiveLot.worker_name} · {receiveLot.code}</div>
                    <div className="text-slate-600 flex flex-wrap gap-x-2">
                      <span>Given: <b>{getGiven(receiveLot)}</b></span>
                      <span>Recd: <b className="text-emerald-600">{getReceived(receiveLot)}</b></span>
                      {getRejection(receiveLot) > 0 && <span>Rej: <b className="text-rose-600">{getRejection(receiveLot)}</b></span>}
                      {getShortage(receiveLot) > 0 && <span>Short: <b className="text-orange-600">{getShortage(receiveLot)}</b></span>}
                      <span>Pending: <b className="text-amber-600">{curPending} pcs</b></span>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-emerald-700 mb-1 block">Good Recd</label>
                      <input
                        type="number"
                        min={0}
                        value={receiveQtyInput}
                        onChange={(e) => setReceiveQtyInput(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-bold rounded-xl border outline-none focus:ring-2 focus:ring-emerald-200"
                        style={{ borderColor: isOver ? '#f43f5e' : '#e5e7eb' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-rose-600 mb-1 block">Rejection</label>
                      <input
                        type="number"
                        min={0}
                        value={receiveRejInput}
                        onChange={(e) => setReceiveRejInput(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-bold rounded-xl border outline-none focus:ring-2 focus:ring-rose-200"
                        style={{ borderColor: isOver ? '#f43f5e' : '#e5e7eb' }}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-amber-600 mb-1 block">Shortage</label>
                      <input
                        type="number"
                        min={0}
                        value={receiveShortInput}
                        onChange={(e) => setReceiveShortInput(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm font-bold rounded-xl border outline-none focus:ring-2 focus:ring-amber-200"
                        style={{ borderColor: isOver ? '#f43f5e' : '#e5e7eb' }}
                      />
                    </div>
                  </div>
                  {remainingAfter > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setReceiveRejInput(String(qRej + remainingAfter));
                        if (!receiveNoteInput) setReceiveNoteInput('Closed remaining pcs in rejection');
                      }}
                      className="w-full py-1.5 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition"
                    >
                      Close Lot: Move remaining {remainingAfter} pcs to Rejection
                    </button>
                  )}
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes / Reason (Optional)</label>
                    <input
                      value={receiveNoteInput}
                      onChange={(e) => setReceiveNoteInput(e.target.value)}
                      placeholder="e.g. 5 pcs missing part / 4 pcs bundle short"
                      className="w-full px-3 py-2 text-xs rounded-xl border outline-none"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                  {isOver && (
                    <div className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold">
                      Total ({totalEntered} pcs) exceeds pending ({curPending} pcs) on Lot #{receiveLot.lot_no}!
                    </div>
                  )}
                  <div className="flex gap-3 pt-1">
                    <button onClick={() => setReceiveLot(null)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                    <button
                      onClick={handleReceivePieces}
                      disabled={isSavingReceive || totalEntered <= 0 || isOver}
                      className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                    >
                      {isSavingReceive ? 'Saving…' : remainingAfter === 0 && totalEntered > 0 ? 'Save & Close Lot' : 'Confirm Entry'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Pay Contractor Modal */}
        {showPayModal && selectedContractorForPay && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Pay Contractor</div>
                <button onClick={() => setShowPayModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                {contractors.length > 1 && (
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Select Contractor</label>
                    <select
                      value={selectedContractorForPay.id}
                      onChange={(e) => {
                        const next = contractors.find((c) => c.id === e.target.value);
                        if (next) {
                          setSelectedContractorForPay(next);
                          setPayAmount(next.pending_balance > 0 ? String(next.pending_balance) : '');
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      {contractors.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.pending_balance > 0 ? `Due ₹${c.pending_balance}` : c.pending_balance < 0 ? `Adv ₹${Math.abs(c.pending_balance)}` : '₹0'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-indigo-50">
                  <div className="text-sm font-bold text-slate-900">{selectedContractorForPay.name}</div>
                  <div className="text-xs text-indigo-600 font-semibold">
                    {selectedContractorForPay.pending_balance > 0
                      ? `Payment Due: ₹${selectedContractorForPay.pending_balance.toLocaleString('en-IN')}`
                      : selectedContractorForPay.pending_balance < 0
                        ? `Advance Paid: ₹${Math.abs(selectedContractorForPay.pending_balance).toLocaleString('en-IN')}`
                        : 'Current Balance: ₹0 (On-Account / Advance)'}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Enter any amount (e.g. 5000)"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Mode</label>
                  <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                    <option>NEFT/UPI</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Notes</label>
                  <input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} placeholder="Optional note…" className="w-full px-3 py-2.5 text-sm rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowPayModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button
                    type="button"
                    disabled={isSavingPay}
                    onClick={async () => {
                      if (!payAmount || Number(payAmount) <= 0) {
                        showToast('Enter payment amount');
                        return;
                      }
                      setIsSavingPay(true);
                      try {
                        const res = await fetch('/api/production/workers', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ worker_id: selectedContractorForPay.id, worker_name: selectedContractorForPay.name, amount: Number(payAmount), mode: payMode, notes: payNotes }),
                        });
                        const json = await res.json();
                        if (json.success) {
                          setShowPayModal(false);
                          showToast(`Paid ₹${Number(payAmount).toLocaleString('en-IN')} to ${selectedContractorForPay.name}`);
                          if (json.payment) setPrintParchi(json.payment);
                          await fetchData();
                        } else {
                          showToast(json.error || 'Payment failed');
                        }
                      } finally {
                        setIsSavingPay(false);
                      }
                    }}
                    className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold active:scale-95 transition disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    {isSavingPay ? 'Saving…' : 'Save & Print Parchi'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Contractor Passbook Modal */}
        {showPassbookModal && passbookContractor && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-lg rounded-2xl border overflow-hidden bg-white" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">Contractor Passbook — {passbookContractor.name}</div>
                  <div className="text-xs mt-0.5 text-indigo-300">{passbookContractor.hindi_name}</div>
                </div>
                <button onClick={() => setShowPassbookModal(false)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl p-3 bg-slate-50 border" style={{ borderColor: '#e5e7eb' }}>
                    <div className="text-sm font-black text-indigo-600">{passbookContractor.total_given} / {passbookContractor.total_received}</div>
                    <div className="text-[10px] text-slate-500">Given / Recd Pcs</div>
                  </div>
                  <div className="rounded-xl p-3 bg-slate-50 border" style={{ borderColor: '#e5e7eb' }}>
                    <div className="text-sm font-black text-amber-600">{passbookContractor.total_pending_pcs} pcs</div>
                    <div className="text-[10px] text-slate-500">Pending Balance</div>
                  </div>
                  <div className="rounded-xl p-3 bg-slate-50 border" style={{ borderColor: '#e5e7eb' }}>
                    <div className="text-sm font-black" style={{ color: passbookContractor.pending_balance < 0 ? '#0284c7' : '#059669' }}>
                      ₹{Math.abs(passbookContractor.pending_balance).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {passbookContractor.pending_balance < 0 ? 'Advance Paid' : 'Payment Due'}
                    </div>
                  </div>
                </div>
                {canPay && (
                  <button
                    onClick={() => {
                      setShowPassbookModal(false);
                      setSelectedContractorForPay(passbookContractor);
                      setPayAmount(passbookContractor.pending_balance > 0 ? String(passbookContractor.pending_balance) : '');
                      setPayNotes('');
                      setShowPayModal(true);
                    }}
                    className="w-full py-2 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Pay {passbookContractor.name} (Any Amount)
                  </button>
                )}
                <div className="rounded-xl overflow-hidden border max-h-64 overflow-y-auto" style={{ borderColor: '#e5e7eb' }}>
                  {lots.filter((l) => l.worker_name === passbookContractor.name).map((lot, i) => {
                    const p = getPending(lot);
                    return (
                      <div key={i} className="flex items-center px-4 py-2.5 border-b text-xs gap-2" style={{ borderColor: '#f3f4f6' }}>
                        <span className="font-mono font-black text-[11px] px-2 py-0.5 rounded-lg bg-slate-900 text-white">#{lot.lot_no}</span>
                        <span className="font-mono text-slate-600">{lot.code}</span>
                        <span className="text-slate-500 mr-auto">G: {getGiven(lot)} · R: {getReceived(lot)} · P: <b className="text-amber-600">{p}</b></span>
                        <span className="font-bold text-emerald-600">₹{lot.wage_earned.toLocaleString('en-IN')}</span>
                        {p > 0 && (
                          <button
                            onClick={() => { setShowPassbookModal(false); openReceiveModal(lot); }}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold text-white"
                            style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                          >
                            + Receive
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Issue New Manual Lot Modal */}
        {showAddLotModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-lg rounded-2xl border overflow-hidden bg-white shadow-2xl max-h-[90vh] flex flex-col" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between flex-shrink-0" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">Issue New Job-Work Lot</div>
                  <div className="text-[11px] text-indigo-300">Fast manual entry — auto-tracks Given vs Received</div>
                </div>
                <button onClick={() => setShowAddLotModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <form onSubmit={handleAddManualLot} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Lot #</label>
                    <input
                      type="number"
                      required
                      value={newLotNo}
                      onChange={(e) => setNewLotNo(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Job-Work Contractor</label>
                    {contractors.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => { setShowAddLotModal(false); setShowAddContractorModal(true); }}
                        className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-left"
                      >
                        No contractors yet — click to + Add Contractor first
                      </button>
                    ) : (
                      <select
                        value={newLotContractorId}
                        onChange={(e) => setNewLotContractorId(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                        style={{ borderColor: '#e5e7eb' }}
                      >
                        {contractors.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.hindi_name})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Quick Design Presets */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Design / Style</label>
                  {DESIGN_PRESETS.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {DESIGN_PRESETS.map((p) => (
                        <button
                          type="button"
                          key={p.code}
                          onClick={() => {
                            setNewLotCode(p.code);
                            setNewLotRate(String(p.rate));
                            setNewLotSize(p.size);
                            if (p.default_fabric_id) setNewLotFabricId(p.default_fabric_id);
                          }}
                          className="text-[10px] font-bold px-2.5 py-1 rounded-lg border transition"
                          style={{
                            background: newLotCode === p.code ? '#eef2ff' : '#f8fafc',
                            borderColor: newLotCode === p.code ? '#6366f1' : '#e5e7eb',
                            color: newLotCode === p.code ? '#4f46e5' : '#475569',
                          }}
                        >
                          {p.code} (₹{p.rate})
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    required
                    value={newLotCode}
                    onChange={(e) => setNewLotCode(e.target.value)}
                    placeholder="Enter design code / style name"
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Given Pcs</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={newLotGiven}
                      onChange={(e) => setNewLotGiven(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-black rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Rate (₹/pc)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={newLotRate}
                      onChange={(e) => setNewLotRate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-bold rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                      style={{ borderColor: '#e5e7eb' }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Size</label>
                    <input value={newLotSize} onChange={(e) => setNewLotSize(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Colour</label>
                    <input value={newLotColour} onChange={(e) => setNewLotColour(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Unit</label>
                    <select value={newLotFactory} onChange={(e) => setNewLotFactory(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                      <option value="UNIT-A">UNIT-A</option>
                      <option value="UNIT-B">UNIT-B</option>
                      <option value="UNIT-C">UNIT-C</option>
                    </select>
                  </div>
                </div>

                {/* Fabric Selection & Meters Used (Required for Cutting) */}
                {(() => {
                  const chosenFab = fabrics.find((f) => f.id === newLotFabricId);
                  const reqMtr = Number(newLotFabricMtr) || 0;
                  const isLackOfStock =
                    fabrics.length === 0 ||
                    !chosenFab ||
                    chosenFab.remaining_mtr <= 0 ||
                    reqMtr > chosenFab.remaining_mtr;

                  return (
                    <div className="space-y-2">
                      {fabrics.length === 0 ? (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-700">
                          <span className="font-bold">Lack of Fabric: No fabric in stock to cut!</span>
                          <button
                            type="button"
                            onClick={() => { setShowAddLotModal(false); setShowFabricModal(true); }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] whitespace-nowrap"
                          >
                            + Purchase Fabric
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-3 p-3 rounded-xl border" style={{ background: isLackOfStock && reqMtr > 0 ? '#fef2f2' : '#f0fdf4', borderColor: isLackOfStock && reqMtr > 0 ? '#fecaca' : '#a7f3d0' }}>
                          <div className="col-span-2">
                            <label className="text-[11px] font-bold text-slate-800 mb-1 block">Fabric to Cut</label>
                            <select
                              value={newLotFabricId}
                              onChange={(e) => setNewLotFabricId(e.target.value)}
                              className="w-full px-3 py-2 text-xs rounded-xl border bg-white font-semibold"
                              style={{ borderColor: '#cbd5e1' }}
                            >
                              <option value="">-- Select Fabric Roll --</option>
                              {fabrics.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.fabric_name} ({f.remaining_mtr.toLocaleString('en-IN')} {f.unit || 'mtr'} in stock)
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-slate-800 mb-1 block">Qty ({chosenFab?.unit || 'mtr'})</label>
                            <input
                              type="number"
                              min={1}
                              required
                              value={newLotFabricMtr}
                              onChange={(e) => setNewLotFabricMtr(e.target.value)}
                              placeholder="e.g. 1000"
                              className="w-full px-3 py-2 text-xs font-bold rounded-xl border bg-white"
                              style={{ borderColor: '#cbd5e1' }}
                            />
                          </div>
                          {chosenFab && chosenFab.remaining_mtr <= 0 && (
                            <div className="col-span-3 text-[11px] font-bold text-rose-600">
                              Lack of fabric stock: &ldquo;{chosenFab.fabric_name}&rdquo; has 0 {chosenFab.unit || 'mtr'} left!
                            </div>
                          )}
                          {chosenFab && chosenFab.remaining_mtr > 0 && reqMtr > chosenFab.remaining_mtr && (
                            <div className="col-span-3 text-[11px] font-bold text-rose-600">
                              Lack of fabric stock: Only {chosenFab.remaining_mtr.toLocaleString('en-IN')} {chosenFab.unit || 'mtr'} left, cannot cut {reqMtr.toLocaleString('en-IN')} {chosenFab.unit || 'mtr'}!
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Live Summary */}
                <div className="p-3 rounded-xl bg-indigo-50 flex items-center justify-between text-xs">
                  <span>
                    Issuing: <b className="text-amber-700">{Number(newLotGiven) || 0} pcs</b>
                  </span>
                  <span>
                    Total Contract Value: <b className="text-indigo-700">₹{((Number(newLotGiven) || 0) * (Number(newLotRate) || 0)).toLocaleString('en-IN')}</b>
                  </span>
                </div>

                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowAddLotModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>
                    Cancel
                  </button>
                  <button type="button" onClick={handleAddManualLot} disabled={isSavingLot} className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    {isSavingLot ? 'Issuing…' : 'Issue Job-Work Lot'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Payment Parchi Print Modal */}
        {printParchi && (
          <div className="fixed inset-0 z-[220] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-3.5 border-b flex items-center justify-between print:hidden" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Payment Parchi — {printParchi.id}</div>
                <div className="flex items-center gap-2">
                  <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-500">
                    <Printer className="w-3.5 h-3.5" /> Print Parchi
                  </button>
                  <button onClick={() => setPrintParchi(null)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="p-6 space-y-5 text-slate-900">
                <div className="text-center border-b pb-3" style={{ borderColor: '#e5e7eb' }}>
                  <div className="text-xs font-bold uppercase tracking-widest text-indigo-600">Job-Work Payment Voucher</div>
                  <div className="text-lg font-black mt-0.5">PAYMENT PARCHI</div>
                  <div className="text-[11px] text-slate-500">Parchi No: <b className="font-mono">{printParchi.id}</b> · Date: <b>{printParchi.date}</b></div>
                </div>
                <div className="rounded-xl p-4 bg-slate-50 border space-y-2 text-xs" style={{ borderColor: '#e5e7eb' }}>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid To (Contractor):</span>
                    <span className="font-black text-slate-900">{printParchi.worker_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Mode:</span>
                    <span className="font-bold text-indigo-600">{printParchi.mode}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Particulars / Notes:</span>
                    <span className="font-semibold text-slate-700">{printParchi.notes || 'Job-Work Payment'}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t" style={{ borderColor: '#e2e8f0' }}>
                    <span className="font-bold text-slate-700">Amount Paid:</span>
                    <span className="text-xl font-black text-emerald-600">₹{Number(printParchi.amount).toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <div className="flex justify-between pt-8 text-[11px] text-slate-500">
                  <div className="border-t pt-1 px-4" style={{ borderColor: '#cbd5e1' }}>Contractor Signature</div>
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
                  <div className="text-[11px] text-indigo-300">Auto-syncs rates & styles to Issue New Lot</div>
                </div>
                <button onClick={() => setShowProductModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-slate-100 border overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ borderColor: '#e5e7eb' }}>
                    {prodImage ? (
                      <img src={prodImage} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Shirt className="w-8 h-8 text-slate-300" />
                    )}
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Default Fabric (Optional)</label>
                    <button type="button" onClick={() => setShowFabricModal(true)} className="text-[11px] font-bold text-emerald-600 hover:underline">
                      + Create New Fabric
                    </button>
                  </div>
                  <select value={prodDefaultFabricId} onChange={(e) => setProdDefaultFabricId(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                    <option value="">-- Select Fabric --</option>
                    {fabrics.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.fabric_name} ({f.remaining_mtr.toLocaleString('en-IN')} mtr left)
                      </option>
                    ))}
                  </select>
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

        {/* Add Contractor Modal */}
        {showAddContractorModal && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Add Job-Work Contractor</div>
                <button onClick={() => setShowAddContractorModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Contractor / Unit Name</label>
                  <input value={newContractorName} onChange={(e) => setNewContractorName(e.target.value)} placeholder="e.g. Verma Job Works" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Tailors Count</label>
                    <input type="number" value={newContractorTailors} onChange={(e) => setNewContractorTailors(e.target.value)} className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Location / Area</label>
                    <input value={newContractorLocation} onChange={(e) => setNewContractorLocation(e.target.value)} placeholder="Madhopuri" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Phone Number</label>
                  <input value={newContractorPhone} onChange={(e) => setNewContractorPhone(e.target.value)} placeholder="98141-XXXXX" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowAddContractorModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button
                    type="button"
                    disabled={isSavingContractor}
                    onClick={async () => {
                      if (!newContractorName.trim()) {
                        showToast('Please enter Contractor Name');
                        return;
                      }
                      setIsSavingContractor(true);
                      try {
                        const res = await fetch('/api/production/workers', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'add_contractor',
                            name: newContractorName,
                            tailor_count: Number(newContractorTailors) || 8,
                            location: newContractorLocation || 'Ludhiana',
                            phone: newContractorPhone,
                          }),
                        });
                        const json = await res.json();
                        if (json.success) {
                          setShowAddContractorModal(false);
                          setNewContractorName('');
                          setNewContractorLocation('');
                          setNewContractorPhone('');
                          showToast(`Added contractor ${json.contractor.name}`);
                          await fetchData();
                        } else {
                          showToast(`Error: ${json.error || 'Failed to save contractor'}`);
                        }
                      } catch (err) {
                        console.error('Add contractor error:', err);
                        showToast('Failed to save contractor. Check connection.');
                      } finally {
                        setIsSavingContractor(false);
                      }
                    }}
                    className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold active:scale-95 transition disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    {isSavingContractor ? 'Saving…' : 'Save Contractor'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit User Modal (Owner Only) */}
        {showUserModal && (
          <div className="fixed inset-0 z-[220] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-md rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">{editingUser ? `Edit User — ${editingUser.name}` : 'Add Staff / Manager User'}</div>
                  <div className="text-[11px] text-indigo-300">Set PIN login &amp; Edit / Delete / Payment access</div>
                </div>
                <button onClick={() => setShowUserModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">User Name</label>
                    <input value={usrName} onChange={(e) => setUsrName(e.target.value)} placeholder="e.g. Amit Manager" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">4-Digit PIN</label>
                    <input value={usrPin} onChange={(e) => setUsrPin(e.target.value)} maxLength={8} placeholder="e.g. 2004" className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Role</label>
                  <select
                    value={usrRole}
                    onChange={(e) => {
                      const next = e.target.value as 'owner' | 'manager' | 'staff';
                      setUsrRole(next);
                      if (next === 'owner') {
                        setUsrCanEdit(true);
                        setUsrCanDelete(true);
                        setUsrCanPay(true);
                      } else if (next === 'manager') {
                        setUsrCanEdit(true);
                        setUsrCanDelete(false);
                        setUsrCanPay(true);
                      } else {
                        setUsrCanEdit(false);
                        setUsrCanDelete(false);
                        setUsrCanPay(false);
                      }
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    <option value="owner">Owner (Full Access + User Management)</option>
                    <option value="manager">Manager (Operations + Configurable Permissions)</option>
                    <option value="staff">Staff / Floor (Issue &amp; Receive Lots Only)</option>
                  </select>
                </div>

                {usrRole !== 'owner' && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border space-y-2.5" style={{ borderColor: '#e5e7eb' }}>
                    <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Permissions</div>
                    {[
                      { label: 'Can Edit (Products & Masters)', val: usrCanEdit, set: setUsrCanEdit },
                      { label: 'Can Delete (Lots, Products, Payments)', val: usrCanDelete, set: setUsrCanDelete },
                      { label: 'Can Pay Contractors (Record Payments)', val: usrCanPay, set: setUsrCanPay },
                    ].map((perm, idx) => (
                      <label key={idx} className="flex items-center justify-between text-xs font-medium text-slate-700 cursor-pointer">
                        <span>{perm.label}</span>
                        <input type="checkbox" checked={perm.val} onChange={(e) => perm.set(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => setShowUserModal(false)} className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600" style={{ borderColor: '#e5e7eb' }}>Cancel</button>
                  <button type="button" onClick={handleSaveUser} disabled={isSavingUser} className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold active:scale-95 transition disabled:opacity-60" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                    {isSavingUser ? 'Saving…' : editingUser ? 'Save Changes' : 'Create User'}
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
                  <div className="text-[11px] text-emerald-300">Auto-deducts meters as you issue job-work lots</div>
                </div>
                <button onClick={() => setShowFabricModal(false)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <div className="p-5 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Fabric Name / Quality</label>
                  <input value={fabName} onChange={(e) => setFabName(e.target.value)} placeholder="e.g. 270 GSM Cotton Fleece Black" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Unit</label>
                    <select
                      value={fabUnit}
                      onChange={(e) => setFabUnit(e.target.value as any)}
                      className="w-full px-2.5 py-2 text-xs font-bold rounded-xl border bg-white"
                      style={{ borderColor: '#e5e7eb' }}
                    >
                      <option value="mtr">Meters (mtr)</option>
                      <option value="kg">Kilograms (kg)</option>
                      <option value="yards">Yards (yd)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Qty ({fabUnit})</label>
                    <input type="number" min={1} value={fabPurchasedMtr} onChange={(e) => setFabPurchasedMtr(e.target.value)} placeholder="e.g. 5000" className="w-full px-2.5 py-2 text-sm font-black rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 mb-1 block">Rate (₹/{fabUnit})</label>
                    <input type="number" min={0} value={fabRatePerMtr} onChange={(e) => setFabRatePerMtr(e.target.value)} placeholder="e.g. 145" className="w-full px-2.5 py-2 text-sm font-bold rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Supplier / Mill Name</label>
                  <input value={fabSupplier} onChange={(e) => setFabSupplier(e.target.value)} placeholder="Optional supplier name…" className="w-full px-3 py-2 text-xs rounded-xl border" style={{ borderColor: '#e5e7eb' }} />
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
        {/* Pay Fabric Supplier Modal */}
        {payFabricTarget && (
          <div className="fixed inset-0 z-[230] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-sm rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div className="text-sm font-bold text-white">Pay Fabric Supplier</div>
                <button onClick={() => setPayFabricTarget(null)}><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className="p-5 space-y-3.5">
                <div className="p-3 rounded-xl bg-sky-50 text-xs">
                  <div className="font-bold text-slate-900">{payFabricTarget.fabric_name}</div>
                  <div className="text-sky-700 font-semibold mt-0.5">
                    Supplier: {payFabricTarget.supplier || 'N/A'} · Bill: ₹{(Number(payFabricTarget.total_cost) || 0).toLocaleString('en-IN')} · Due: ₹{Math.max(0, Number(payFabricTarget.balance_due) || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={payFabricAmount}
                    onChange={(e) => setPayFabricAmount(e.target.value)}
                    placeholder="Enter payment amount"
                    className="w-full px-3 py-2.5 text-sm font-bold rounded-xl border"
                    style={{ borderColor: '#e5e7eb' }}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Mode</label>
                  <select value={payFabricMode} onChange={(e) => setPayFabricMode(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-xl border" style={{ borderColor: '#e5e7eb' }}>
                    <option>NEFT/UPI</option>
                    <option>Cash</option>
                    <option>Cheque</option>
                  </select>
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
              </div>
            </div>
          </div>
        )}

        {/* Edit / Delete Password Confirmation Modal */}
        {actionAuthModal && (
          <div className="fixed inset-0 z-[260] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
            <div className="w-full max-w-xs rounded-2xl border overflow-hidden bg-white shadow-2xl" style={{ borderColor: '#e5e7eb' }}>
              <div className="px-5 py-4 border-b flex items-center justify-between" style={{ background: '#0a0e1a' }}>
                <div>
                  <div className="text-sm font-bold text-white">Password Required</div>
                  <div className="text-[11px] text-amber-300 truncate max-w-[200px]">{actionAuthModal.title}</div>
                </div>
                <button onClick={() => setActionAuthModal(null)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (actionAuthPin.trim() !== EDIT_DELETE_PASS) {
                    setActionAuthError('Incorrect password! Enter 1234 to proceed.');
                    return;
                  }
                  setIsVerifyingAction(true);
                  try {
                    const fn = actionAuthModal.onSuccess;
                    setActionAuthModal(null);
                    await fn();
                  } finally {
                    setIsVerifyingAction(false);
                  }
                }}
                className="p-5 space-y-3.5"
              >
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-1 block">Enter Edit / Delete Password</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    value={actionAuthPin}
                    onChange={(e) => {
                      setActionAuthPin(e.target.value);
                      setActionAuthError('');
                    }}
                    placeholder="••••"
                    className="w-full px-3 py-2.5 text-center text-lg font-black tracking-widest rounded-xl border outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{ borderColor: actionAuthError ? '#f43f5e' : '#e5e7eb' }}
                  />
                  {actionAuthError && (
                    <div className="mt-1.5 text-[11px] font-bold text-rose-600">{actionAuthError}</div>
                  )}
                </div>
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActionAuthModal(null)}
                    className="flex-1 py-2.5 rounded-xl border text-xs font-semibold text-slate-600"
                    style={{ borderColor: '#e5e7eb' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifyingAction || !actionAuthPin.trim()}
                    className="flex-1 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-50"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
                  >
                    {isVerifyingAction ? 'Checking…' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ErpGate>
  );
}
