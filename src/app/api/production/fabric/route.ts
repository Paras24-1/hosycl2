import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { logAudit, moveToTrash } from '@/lib/audit';

const FABRIC_KEY = 'jobwork:fabric';
const FABRIC_FILE = 'fabric.json';
const FABRIC_PAYMENTS_KEY = 'jobwork:fabric_payments';
const FABRIC_PAYMENTS_FILE = 'fabric_payments.json';
const FABRIC_VENDORS_KEY = 'jobwork:fabric_vendors';
const FABRIC_VENDORS_FILE = 'fabric_vendors.json';
const FABRIC_GRS_KEY = 'jobwork:fabric_grs';
const FABRIC_GRS_FILE = 'fabric_grs.json';
const LOTS_KEY = 'jobwork:lots';
const LOTS_FILE = 'lots.json';

export async function GET() {
  try {
    const [fabrics, lots, fabricPayments, savedVendors, fabricGrs] = await Promise.all([
      readStore<any[]>(FABRIC_KEY, FABRIC_FILE, []),
      readStore<any[]>(LOTS_KEY, LOTS_FILE, []),
      readStore<any[]>(FABRIC_PAYMENTS_KEY, FABRIC_PAYMENTS_FILE, []),
      readStore<any[]>(FABRIC_VENDORS_KEY, FABRIC_VENDORS_FILE, []),
      readStore<any[]>(FABRIC_GRS_KEY, FABRIC_GRS_FILE, []),
    ]);

    // Merge saved vendors with any legacy supplier names already on fabric batches
    const vendorMap = new Map<string, any>();
    for (const v of savedVendors) {
      if (v?.name) vendorMap.set(v.name.trim().toLowerCase(), v);
    }
    for (const f of fabrics) {
      const sup = (f.supplier || '').trim();
      if (sup && !vendorMap.has(sup.toLowerCase())) {
        vendorMap.set(sup.toLowerCase(), {
          id: `FV-${sup.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'SUP'}`,
          name: sup,
          phone: '',
          location: '',
        });
      }
    }
    const fabricVendors = Array.from(vendorMap.values());

    const enriched = fabrics.map((f: any) => {
      const linkedLots = lots.filter(
        (l: any) =>
          (l.fabric_id === f.id && Number(l.fabric_consumed_mtr) > 0) ||
          (l.fabric_2_id === f.id && Number(l.fabric_2_consumed_mtr) > 0)
      );
      const consumedMtr = linkedLots.reduce((sum: number, l: any) => {
        let used = 0;
        if (l.fabric_id === f.id) used += Number(l.fabric_consumed_mtr) || 0;
        if (l.fabric_2_id === f.id) used += Number(l.fabric_2_consumed_mtr) || 0;
        return sum + used;
      }, 0);
      const batchGrs = fabricGrs.filter((g: any) => g.fabric_id === f.id);
      const grQty = batchGrs.reduce((sum: number, g: any) => sum + (Number(g.gr_qty) || 0), 0);
      const grAmount = batchGrs.reduce((sum: number, g: any) => sum + (Number(g.gr_amount) || 0), 0);

      const purchasedMtr = Number(f.purchased_mtr) || 0;
      const netPurchasedMtr = Math.max(0, purchasedMtr - grQty);
      const remainingMtr = Math.max(0, netPurchasedMtr - consumedMtr);
      const grossCost = Number(f.total_cost) || purchasedMtr * (Number(f.rate_per_mtr) || 0);
      const netCost = Math.max(0, grossCost - grAmount);
      const paidAmount = fabricPayments
        .filter((p: any) => p.fabric_id === f.id)
        .reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);

      const creditDays = Number(f.credit_days) || 30;
      let dueDate = f.due_date || '';
      if (!dueDate && f.date) {
        const d = new Date(f.date);
        if (!Number.isNaN(d.getTime())) {
          d.setDate(d.getDate() + creditDays);
          dueDate = d.toISOString().slice(0, 10);
        }
      }
      const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
      const dueMs = dueDate ? new Date(dueDate).getTime() : todayMs;
      const daysOverdue = Math.floor((todayMs - dueMs) / (1000 * 60 * 60 * 24));
      const purchaseMs = f.date ? new Date(f.date).getTime() : todayMs;
      const daysSincePurchase = Math.max(0, Math.floor((todayMs - purchaseMs) / (1000 * 60 * 60 * 24)));

      return {
        ...f,
        unit: f.unit || 'mtr',
        stock_status: f.stock_status === 'in_transit' ? 'in_transit' : 'received',
        received_date: f.received_date || '',
        credit_days: creditDays,
        due_date: dueDate,
        days_overdue: daysOverdue,
        days_since_purchase: daysSincePurchase,
        purchased_mtr: purchasedMtr,
        gr_qty: grQty,
        gr_amount: grAmount,
        net_purchased_mtr: netPurchasedMtr,
        consumed_mtr: consumedMtr,
        remaining_mtr: remainingMtr,
        gross_cost: grossCost,
        total_cost: netCost,
        paid_amount: paidAmount,
        balance_due: netCost - paidAmount,
        lots_used: linkedLots.map((l: any) => ({
          lot_no: l.lot_no,
          contractor: l.worker_name,
          mtr: Number(l.fabric_consumed_mtr) || 0,
          date: l.date,
        })),
      };
    });

    return NextResponse.json({
      success: true,
      fabrics: enriched,
      fabricPayments,
      fabricVendors,
      fabricGrs,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.action === 'add_vendor') {
      const name = String(body.name || '').trim();
      if (!name) {
        return NextResponse.json({ success: false, error: 'Vendor name is required' }, { status: 400 });
      }
      const vendors = await readStore<any[]>(FABRIC_VENDORS_KEY, FABRIC_VENDORS_FILE, []);
      if (vendors.some((v: any) => v.name.trim().toLowerCase() === name.toLowerCase())) {
        return NextResponse.json({ success: false, error: `Vendor "${name}" is already saved.` }, { status: 409 });
      }
      const newVendor = {
        id: `FV-${Date.now().toString().slice(-5)}`,
        name,
        phone: String(body.phone || '').trim(),
        location: String(body.location || '').trim(),
      };
      vendors.unshift(newVendor);
      await writeStore(FABRIC_VENDORS_KEY, FABRIC_VENDORS_FILE, vendors);
      return NextResponse.json({ success: true, vendor: newVendor });
    }

    if (body.action === 'gr_fabric') {
      const grQty = Math.max(0, Number(body.gr_qty) || 0);
      if (grQty <= 0) {
        return NextResponse.json({ success: false, error: 'Enter GR quantity greater than 0' }, { status: 400 });
      }
      const fabrics = await readStore<any[]>(FABRIC_KEY, FABRIC_FILE, []);
      const lots = await readStore<any[]>(LOTS_KEY, LOTS_FILE, []);
      const fabricGrs = await readStore<any[]>(FABRIC_GRS_KEY, FABRIC_GRS_FILE, []);
      const fab = fabrics.find((f: any) => f.id === body.fabric_id);
      if (!fab) {
        return NextResponse.json({ success: false, error: 'Fabric batch not found' }, { status: 404 });
      }
      const consumed = lots
        .filter((l: any) => l.fabric_id === fab.id)
        .reduce((s: number, l: any) => s + (Number(l.fabric_consumed_mtr) || 0), 0);
      const prevGr = fabricGrs
        .filter((g: any) => g.fabric_id === fab.id)
        .reduce((s: number, g: any) => s + (Number(g.gr_qty) || 0), 0);
      const availableToReturn = Math.max(0, (Number(fab.purchased_mtr) || 0) - prevGr - consumed);
      if (grQty > availableToReturn) {
        return NextResponse.json(
          { success: false, error: `GR (${grQty}) exceeds remaining stock (${availableToReturn} ${fab.unit || 'mtr'}) on this batch.` },
          { status: 400 }
        );
      }

      const rate = Number(fab.rate_per_mtr) || 0;
      const grAmount = body.gr_amount !== undefined && Number(body.gr_amount) > 0 ? Number(body.gr_amount) : grQty * rate;
      const newGr = {
        id: `FGR-${Date.now().toString().slice(-5)}`,
        date: body.date || new Date().toISOString().slice(0, 10),
        fabric_id: fab.id,
        fabric_name: fab.fabric_name,
        supplier: fab.supplier || body.supplier || 'Supplier',
        gr_qty: grQty,
        unit: fab.unit || 'mtr',
        gr_amount: grAmount,
        notes: (body.notes || 'Goods Return (GR)').trim(),
      };
      fabricGrs.unshift(newGr);
      await writeStore(FABRIC_GRS_KEY, FABRIC_GRS_FILE, fabricGrs);
      return NextResponse.json({ success: true, gr: newGr });
    }

    if (body.action === 'pay_fabric') {
      const fabricPayments = await readStore<any[]>(FABRIC_PAYMENTS_KEY, FABRIC_PAYMENTS_FILE, []);
      const newPay = {
        id: `FPAY-${Date.now().toString().slice(-5)}`,
        date: body.date || new Date().toISOString().slice(0, 10),
        fabric_id: body.fabric_id || '',
        fabric_name: body.fabric_name || 'Fabric Purchase',
        supplier: body.supplier || 'Supplier',
        amount: Number(body.amount) || 0,
        mode: body.mode || 'Cash',
        notes: (body.notes || 'Fabric purchase payment').trim(),
      };
      fabricPayments.unshift(newPay);
      await writeStore(FABRIC_PAYMENTS_KEY, FABRIC_PAYMENTS_FILE, fabricPayments);
      return NextResponse.json({ success: true, payment: newPay });
    }

    const fabrics = await readStore<any[]>(FABRIC_KEY, FABRIC_FILE, []);
    const purchased = Number(body.purchased_mtr) || 0;
    const rate = Number(body.rate_per_mtr) || 0;
    const unit = ['mtr', 'kg', 'yards'].includes(body.unit) ? body.unit : 'mtr';
    const purchaseDate = body.date || new Date().toISOString().slice(0, 10);
    const creditDays = Math.max(0, Number(body.credit_days ?? 30) || 0);
    let dueDate = (body.due_date || '').trim();
    if (!dueDate) {
      const d = new Date(purchaseDate);
      if (!Number.isNaN(d.getTime())) {
        d.setDate(d.getDate() + creditDays);
        dueDate = d.toISOString().slice(0, 10);
      }
    }

    const stockStatus = body.stock_status === 'in_transit' ? 'in_transit' : 'received';
    const newFabric = {
      id: `FAB-${Date.now().toString().slice(-5)}`,
      date: purchaseDate,
      due_date: dueDate,
      credit_days: creditDays,
      stock_status: stockStatus,
      received_date: stockStatus === 'received' ? purchaseDate : '',
      fabric_name: (body.fabric_name || 'Fabric Roll').trim(),
      supplier: (body.supplier || '').trim(),
      supplier_id: body.supplier_id || '',
      unit,
      purchased_mtr: purchased,
      rate_per_mtr: rate,
      total_cost: purchased * rate,
      notes: (body.notes || '').trim(),
    };

    fabrics.unshift(newFabric);
    await writeStore(FABRIC_KEY, FABRIC_FILE, fabrics);
    return NextResponse.json({ success: true, fabric: newFabric });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const fabrics = await readStore<any[]>(FABRIC_KEY, FABRIC_FILE, []);
    const idx = fabrics.findIndex((f: any) => f.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Fabric entry not found' }, { status: 404 });
    }
    const purchased = body.purchased_mtr !== undefined ? Number(body.purchased_mtr) : fabrics[idx].purchased_mtr;
    const rate = body.rate_per_mtr !== undefined ? Number(body.rate_per_mtr) : fabrics[idx].rate_per_mtr;
    fabrics[idx] = {
      ...fabrics[idx],
      ...body,
      purchased_mtr: purchased,
      rate_per_mtr: rate,
      total_cost: purchased * rate,
    };
    await writeStore(FABRIC_KEY, FABRIC_FILE, fabrics);
    await logAudit(req, {
      action: 'EDIT',
      entity_type: 'fabric',
      entity_id: fabrics[idx].id,
      label: `Edited ${fabrics[idx].fabric_name}`,
      details: `${purchased} mtr @ ₹${rate}`,
    });
    return NextResponse.json({ success: true, fabric: fabrics[idx] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const paymentId = searchParams.get('payment_id');
    const grId = searchParams.get('gr_id');
    const vendorId = searchParams.get('vendor_id');
    const id = searchParams.get('id');

    if (paymentId) {
      const all = await readStore<any[]>(FABRIC_PAYMENTS_KEY, FABRIC_PAYMENTS_FILE, []);
      const target = all.find((p: any) => p.id === paymentId);
      if (target) {
        await moveToTrash(req, {
          entity_type: 'fabric_payment',
          entity_id: target.id,
          label: `Fabric Payment ${target.id} (₹${target.amount} · ${target.supplier || 'Vendor'})`,
          store_key: FABRIC_PAYMENTS_KEY,
          store_file: FABRIC_PAYMENTS_FILE,
          data: target,
        });
      }
      await writeStore(FABRIC_PAYMENTS_KEY, FABRIC_PAYMENTS_FILE, all.filter((p: any) => p.id !== paymentId));
      return NextResponse.json({ success: true });
    }

    if (grId) {
      const all = await readStore<any[]>(FABRIC_GRS_KEY, FABRIC_GRS_FILE, []);
      const target = all.find((g: any) => g.id === grId);
      if (target) {
        await moveToTrash(req, {
          entity_type: 'fabric_gr',
          entity_id: target.id,
          label: `Fabric GR ${target.id} (${target.fabric_name} · ${target.mtr} mtr)`,
          store_key: FABRIC_GRS_KEY,
          store_file: FABRIC_GRS_FILE,
          data: target,
        });
      }
      await writeStore(FABRIC_GRS_KEY, FABRIC_GRS_FILE, all.filter((g: any) => g.id !== grId));
      return NextResponse.json({ success: true });
    }

    if (vendorId) {
      const all = await readStore<any[]>(FABRIC_VENDORS_KEY, FABRIC_VENDORS_FILE, []);
      const target = all.find((v: any) => v.id === vendorId);
      if (target) {
        await moveToTrash(req, {
          entity_type: 'fabric_vendor',
          entity_id: target.id,
          label: `Vendor: ${target.name}`,
          store_key: FABRIC_VENDORS_KEY,
          store_file: FABRIC_VENDORS_FILE,
          data: target,
        });
      }
      await writeStore(FABRIC_VENDORS_KEY, FABRIC_VENDORS_FILE, all.filter((v: any) => v.id !== vendorId));
      return NextResponse.json({ success: true });
    }

    const allFab = await readStore<any[]>(FABRIC_KEY, FABRIC_FILE, []);
    const targetFab = allFab.find((f: any) => f.id === id);
    if (targetFab) {
      await moveToTrash(req, {
        entity_type: 'fabric',
        entity_id: targetFab.id,
        label: `Fabric: ${targetFab.fabric_name} (${targetFab.purchased_mtr} mtr)`,
        store_key: FABRIC_KEY,
        store_file: FABRIC_FILE,
        data: targetFab,
      });
    }
    await writeStore(FABRIC_KEY, FABRIC_FILE, allFab.filter((f: any) => f.id !== id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
