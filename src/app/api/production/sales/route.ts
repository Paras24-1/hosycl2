import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

const SALES_KEY = 'jobwork:sales';
const SALES_FILE = 'sales_dispatch.json';
const DEFAULT_SALES = {
  orders: [],
  challans: [],
  parties: [],
  accounting_ledger: [],
  direct_purchases: [],
  stock_transfers: [],
  direct_suppliers: [],
  customer_grs: [],
};

async function getData() {
  const data = await readStore<any>(SALES_KEY, SALES_FILE, DEFAULT_SALES);
  if (!Array.isArray(data.direct_purchases)) data.direct_purchases = [];
  if (!Array.isArray(data.stock_transfers)) data.stock_transfers = [];
  if (!Array.isArray(data.direct_suppliers)) data.direct_suppliers = [];
  if (!Array.isArray(data.customer_grs)) data.customer_grs = [];
  return data;
}

async function saveData(data: any) {
  await writeStore(SALES_KEY, SALES_FILE, data);
}

// Recalculates party summary balances from ledger
function updatePartyBalances(data: any) {
  for (const party of data.parties) {
    const txns = data.accounting_ledger.filter((t: any) => t.party_name === party.name);
    const totalDispatched = txns.reduce((sum: number, t: any) => sum + (Number(t.debit) || 0), 0);
    const totalReceived = txns.reduce((sum: number, t: any) => sum + (Number(t.credit) || 0), 0);
    party.total_dispatched = totalDispatched;
    party.total_received = totalReceived;
    party.balance_due = Math.max(0, totalDispatched - totalReceived);
  }
}

export async function GET() {
  try {
    const data = await getData();
    updatePartyBalances(data);
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = await getData();
    const action = body.action;

    if (action === 'create_order') {
      const order = body.order;
      data.orders.unshift(order);
      // Ensure party exists
      let party = data.parties.find((p: any) => p.name.toLowerCase() === order.party_name.toLowerCase());
      if (!party) {
        party = {
          id: `P-${Date.now().toString().slice(-4)}`,
          name: order.party_name,
          city: order.party_city || 'Ludhiana',
          state: 'Punjab',
          phone: order.party_phone || '',
          transport: order.transport_name || 'Standard Transport',
          total_ordered: order.total_amount,
          total_dispatched: 0,
          total_received: 0,
          balance_due: 0
        };
        data.parties.push(party);
      } else {
        party.total_ordered = (Number(party.total_ordered) || 0) + Number(order.total_amount);
      }
      await saveData(data);
      return NextResponse.json({ success: true, order });
    }

    if (action === 'create_challan') {
      const challan = body.challan;
      data.challans.unshift(challan);

      // Ensure party exists in Party Accounts
      let party = data.parties.find((p: any) => p.name.toLowerCase() === (challan.party_name || '').trim().toLowerCase());
      if (!party && challan.party_name) {
        party = {
          id: `P-${Date.now().toString().slice(-4)}`,
          name: challan.party_name.trim(),
          city: challan.party_city || 'Ludhiana',
          state: 'Punjab',
          phone: challan.party_phone || '',
          transport: challan.transport_name || 'Standard Transport',
          total_ordered: 0,
          total_dispatched: 0,
          total_received: 0,
          balance_due: 0,
        };
        data.parties.push(party);
      }

      // Create ledger debit entry for party upon dispatch
      const ledgerEntry = {
        id: `TXN-${Date.now().toString().slice(-4)}`,
        date: challan.date || new Date().toISOString().slice(0, 10),
        party_name: challan.party_name,
        type: 'DISPATCH_DEBIT',
        description: `Dispatched ${challan.bag_pcs} pcs (Challan #${challan.id})`,
        ref: challan.id,
        debit: Number(challan.bag_value) || 0,
        credit: 0,
        payment_mode: '-'
      };
      data.accounting_ledger.unshift(ledgerEntry);

      // Check order dispatch status
      const order = data.orders.find((o: any) => o.id === challan.order_id);
      if (order) {
        // Calculate total dispatched pieces for this order
        const allChallansForOrder = data.challans.filter((c: any) => c.order_id === order.id);
        const totalDispatchedPcs = allChallansForOrder.reduce((acc: number, c: any) => acc + (Number(c.bag_pcs) || 0), 0);
        order.status = totalDispatchedPcs >= order.total_qty ? 'Fully Dispatched' : 'Partially Dispatched';
      }

      updatePartyBalances(data);
      await saveData(data);
      return NextResponse.json({ success: true, challan, ledgerEntry });
    }

    if (action === 'add_customer_gr') {
      const partyName = String(body.party_name || '').trim();
      const productName = String(body.product_name || '').trim().toUpperCase();
      const qty = Math.max(0, Number(body.qty) || 0);
      const rate = Math.max(0, Number(body.rate) || 0);
      const amount = body.amount !== undefined && Number(body.amount) > 0 ? Number(body.amount) : qty * rate;
      const location = body.location === 'Shop' ? 'Shop' : 'Warehouse';
      if (!partyName || !productName || qty <= 0) {
        return NextResponse.json({ success: false, error: 'Party, product, and qty > 0 are required' }, { status: 400 });
      }
      const gr = {
        id: `CGR-${Date.now().toString().slice(-5)}`,
        date: body.date || new Date().toISOString().slice(0, 10),
        party_name: partyName,
        product_name: productName,
        qty,
        rate,
        amount,
        location,
        notes: String(body.notes || 'Goods Return (GR) from customer').trim(),
      };
      data.customer_grs.unshift(gr);

      const ledgerEntry = {
        id: `TXN-${Date.now().toString().slice(-4)}`,
        date: gr.date,
        party_name: partyName,
        type: 'GR_RETURN',
        description: `Customer GR (${qty} pcs ${productName} → ${location})`,
        ref: gr.id,
        debit: 0,
        credit: amount,
        payment_mode: 'GR Return',
      };
      data.accounting_ledger.unshift(ledgerEntry);
      updatePartyBalances(data);
      await saveData(data);
      return NextResponse.json({ success: true, customer_gr: gr, ledgerEntry });
    }

    if (action === 'add_payment') {
      // Manual credit entry into Party Account (UPI, Cash, Cheque, Bilty clearance)
      const payment = body.payment;
      const ledgerEntry = {
        id: `TXN-${Date.now().toString().slice(-4)}`,
        date: payment.date || new Date().toISOString().slice(0, 10),
        party_name: payment.party_name,
        type: 'PAYMENT_RECEIVED',
        description: payment.description || 'Payment Received',
        ref: payment.ref || 'Direct Bank/Cash',
        debit: 0,
        credit: Number(payment.amount) || 0,
        payment_mode: payment.payment_mode || 'Cash'
      };
      data.accounting_ledger.unshift(ledgerEntry);
      updatePartyBalances(data);
      await saveData(data);
      return NextResponse.json({ success: true, ledgerEntry });
    }

    if (action === 'add_direct_supplier') {
      const name = String(body.name || '').trim();
      if (!name) {
        return NextResponse.json({ success: false, error: 'Supplier name is required' }, { status: 400 });
      }
      if (!data.direct_suppliers.some((s: any) => s.name.trim().toLowerCase() === name.toLowerCase())) {
        const sup = {
          id: `DS-${Date.now().toString().slice(-5)}`,
          name,
          phone: String(body.phone || '').trim(),
          city: String(body.city || '').trim(),
        };
        data.direct_suppliers.unshift(sup);
        await saveData(data);
        return NextResponse.json({ success: true, supplier: sup });
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'add_direct_purchase') {
      const qty = Math.max(0, Number(body.qty) || 0);
      const rate = Math.max(0, Number(body.rate) || 0);
      const productName = String(body.product_name || '').trim().toUpperCase();
      const supplierName = String(body.supplier || 'Direct Market Purchase').trim();
      const location = body.location === 'Shop' ? 'Shop' : 'Warehouse';
      if (!productName || qty <= 0) {
        return NextResponse.json({ success: false, error: 'Product name and quantity > 0 are required' }, { status: 400 });
      }
      if (
        supplierName &&
        !data.direct_suppliers.some((s: any) => s.name.trim().toLowerCase() === supplierName.toLowerCase())
      ) {
        data.direct_suppliers.unshift({
          id: `DS-${Date.now().toString().slice(-5)}`,
          name: supplierName,
          phone: '',
          city: '',
        });
      }
      const entry = {
        id: `DP-${Date.now().toString().slice(-5)}`,
        date: body.date || new Date().toISOString().slice(0, 10),
        product_name: productName,
        supplier: supplierName,
        location,
        qty,
        rate,
        total_amount: qty * rate,
        notes: String(body.notes || 'Ready goods purchased directly').trim(),
      };
      data.direct_purchases.unshift(entry);
      await saveData(data);
      return NextResponse.json({ success: true, direct_purchase: entry });
    }

    if (action === 'add_transfer') {
      const productName = String(body.product_name || '').trim().toUpperCase();
      const fromLocation = body.from_location === 'Shop' ? 'Shop' : 'Warehouse';
      const toLocation = fromLocation === 'Warehouse' ? 'Shop' : 'Warehouse';
      const qty = Math.max(0, Number(body.qty) || 0);
      if (!productName || qty <= 0) {
        return NextResponse.json({ success: false, error: 'Product and quantity > 0 are required' }, { status: 400 });
      }
      const transfer = {
        id: `TR-${Date.now().toString().slice(-5)}`,
        date: body.date || new Date().toISOString().slice(0, 10),
        product_name: productName,
        from_location: fromLocation,
        to_location: toLocation,
        qty,
        notes: String(body.notes || `${fromLocation} → ${toLocation}`).trim(),
      };
      data.stock_transfers.unshift(transfer);
      await saveData(data);
      return NextResponse.json({ success: true, transfer });
    }

    if (action === 'delete_direct_purchase') {
      data.direct_purchases = data.direct_purchases.filter((d: any) => d.id !== body.id);
      await saveData(data);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
