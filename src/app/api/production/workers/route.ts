import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

const WORKERS_KEY = 'jobwork:workers';
const LOTS_KEY = 'jobwork:lots';
const PAYMENTS_KEY = 'jobwork:payments';

export async function GET() {
  try {
    const [workers, lots, payments] = await Promise.all([
      readStore<any[]>(WORKERS_KEY, 'workers.json', []),
      readStore<any[]>(LOTS_KEY, 'lots.json', []),
      readStore<any[]>(PAYMENTS_KEY, 'payments.json', []),
    ]);

    const workerStats = workers.map((w: any) => {
      const workerLots = lots.filter(
        (l: any) =>
          l.worker_id === w.id || l.worker_name?.toUpperCase() === w.name?.toUpperCase()
      );

      const totalGiven = workerLots.reduce(
        (acc: number, l: any) => acc + (Number(l.given_qty ?? l.pieces) || 0),
        0
      );
      const totalReceived = workerLots.reduce(
        (acc: number, l: any) => acc + (Number(l.received_qty ?? l.pieces) || 0),
        0
      );
      const totalRejection = workerLots.reduce(
        (acc: number, l: any) => acc + (Number(l.rejection_qty) || 0),
        0
      );
      const totalShortage = workerLots.reduce(
        (acc: number, l: any) => acc + (Number(l.shortage_qty) || 0),
        0
      );
      const totalPendingPcs = Math.max(0, totalGiven - (totalReceived + totalRejection + totalShortage));
      const grossEarned = workerLots.reduce(
        (acc: number, l: any) => acc + (Number(l.wage_earned) || 0),
        0
      );

      const workerPayments = payments.filter(
        (p: any) => p.worker_id === w.id || p.worker_name === w.name
      );
      const totalPaid = workerPayments.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
      const pendingBalance = grossEarned - totalPaid;

      return {
        ...w,
        total_pieces: totalGiven,
        total_given: totalGiven,
        total_received: totalReceived,
        total_pending_pcs: totalPendingPcs,
        gross_earned: grossEarned,
        total_paid: totalPaid,
        pending_balance: pendingBalance,
        lots_count: workerLots.length,
      };
    });

    return NextResponse.json({ success: true, workers: workerStats, payments });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.action === 'add_contractor') {
      const workers = await readStore<any[]>(WORKERS_KEY, 'workers.json', []);
      const newContractor = {
        id: `C${String(workers.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`,
        name: (body.name || 'New Contractor').trim(),
        hindi_name: `${body.tailor_count || 8} Tailors · ${body.location || 'Ludhiana'}`,
        role: 'Job-Work Contractor',
        tailor_count: Number(body.tailor_count) || 8,
        phone: body.phone || '',
      };
      workers.push(newContractor);
      await writeStore(WORKERS_KEY, 'workers.json', workers);
      return NextResponse.json({ success: true, contractor: newContractor });
    }

    const payments = await readStore<any[]>(PAYMENTS_KEY, 'payments.json', []);
    const newPayment = {
      id: `PAY-${Date.now().toString().slice(-5)}`,
      date: body.date || new Date().toISOString().slice(0, 10),
      worker_id: body.worker_id,
      worker_name: body.worker_name,
      amount: Number(body.amount) || 0,
      mode: body.mode || 'Cash',
      notes: body.notes || 'Contractor job-work payment',
    };

    payments.unshift(newPayment);
    await writeStore(PAYMENTS_KEY, 'payments.json', payments);

    return NextResponse.json({ success: true, payment: newPayment });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const paymentId = searchParams.get('payment_id');
    const contractorId = searchParams.get('contractor_id');

    if (paymentId) {
      const payments = (await readStore<any[]>(PAYMENTS_KEY, 'payments.json', [])).filter(
        (p: any) => p.id !== paymentId
      );
      await writeStore(PAYMENTS_KEY, 'payments.json', payments);
      return NextResponse.json({ success: true });
    }

    if (contractorId) {
      const workers = (await readStore<any[]>(WORKERS_KEY, 'workers.json', [])).filter(
        (w: any) => w.id !== contractorId
      );
      await writeStore(WORKERS_KEY, 'workers.json', workers);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
