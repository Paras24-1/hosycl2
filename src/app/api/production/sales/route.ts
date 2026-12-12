import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

const SALES_KEY = 'jobwork:sales';
const SALES_FILE = 'sales_dispatch.json';
const DEFAULT_SALES = { orders: [], challans: [], parties: [], accounting_ledger: [] };

async function getData() {
  return await readStore<any>(SALES_KEY, SALES_FILE, DEFAULT_SALES);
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

      // Create ledger debit entry for party upon dispatch
      const ledgerEntry = {
        id: `TXN-${Date.now().toString().slice(-4)}`,
        date: challan.date || new Date().toISOString().slice(0, 10),
        party_name: challan.party_name,
        type: 'DISPATCH_DEBIT',
        description: `Bag ${challan.bag_number} Dispatched (Challan #${challan.id}) - ${challan.bag_pcs} pcs`,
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

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
