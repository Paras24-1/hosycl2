import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { logAudit, moveToTrash } from '@/lib/audit';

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
      const wNameUpper = String(w.name || '').trim().toUpperCase();
      let totalGiven = 0;
      let totalReceived = 0;
      let totalRejection = 0;
      let totalShortage = 0;
      let grossEarned = 0;
      const lotNosSet = new Set<string>();
      const opEntries: Array<{
        lot_no: number;
        date: string;
        style_code: string;
        op_name: string;
        qty: number;
        rate: number;
        earned: number;
      }> = [];

      for (const l of lots) {
        const hasOpTailors = Array.isArray(l.tailor_operations) && l.tailor_operations.length > 0;
        if (hasOpTailors) {
          let matchedInLot = false;
          for (const op of l.tailor_operations) {
            const rate = Math.max(0, Number(op.rate) || 0);
            const allocs = Array.isArray(op.allocations) ? op.allocations : [];
            for (const a of allocs) {
              const aIdMatch = a.worker_id && a.worker_id === w.id;
              const aNameMatch = String(a.worker_name || '').trim().toUpperCase() === wNameUpper;
              if (aIdMatch || aNameMatch) {
                const qty = Math.max(0, Number(a.qty) || 0);
                const earned = qty * rate;
                totalGiven += qty;
                totalReceived += qty;
                grossEarned += earned;
                matchedInLot = true;
                opEntries.push({
                  lot_no: Number(l.lot_no),
                  date: l.date || '',
                  style_code: l.code || '',
                  op_name: op.op_name || '',
                  qty,
                  rate,
                  earned: Number(earned.toFixed(2)),
                });
              }
            }
          }
          if (matchedInLot) {
            lotNosSet.add(String(l.lot_no));
          }
        } else {
          // Legacy contractor lot (no per-operation tailor breakdown)
          const matchesLegacy =
            l.worker_id === w.id || String(l.worker_name || '').trim().toUpperCase() === wNameUpper;
          if (matchesLegacy) {
            totalGiven += Number(l.given_qty ?? l.pieces) || 0;
            totalReceived += Number(l.received_qty ?? l.pieces) || 0;
            totalRejection += Number(l.rejection_qty) || 0;
            totalShortage += Number(l.shortage_qty) || 0;
            grossEarned += Number(l.wage_earned) || 0;
            lotNosSet.add(String(l.lot_no));
          }
        }
      }

      const totalPendingPcs = Math.max(0, totalGiven - (totalReceived + totalRejection + totalShortage));
      grossEarned = Number(grossEarned.toFixed(2));

      const workerPayments = payments.filter(
        (p: any) => p.worker_id === w.id || String(p.worker_name || '').trim().toUpperCase() === wNameUpper
      );
      const totalPaid = Number(
        workerPayments.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0).toFixed(2)
      );
      const pendingBalance = Number((grossEarned - totalPaid).toFixed(2));

      return {
        ...w,
        total_pieces: totalGiven,
        total_given: totalGiven,
        total_received: totalReceived,
        total_pending_pcs: totalPendingPcs,
        gross_earned: grossEarned,
        total_paid: totalPaid,
        pending_balance: pendingBalance,
        lots_count: lotNosSet.size,
        op_entries: opEntries,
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

    if (body.action === 'bulk_add_contractors' && Array.isArray(body.names)) {
      const workers = await readStore<any[]>(WORKERS_KEY, 'workers.json', []);
      const existingByUpper = new Map(workers.map((w: any) => [String(w.name || '').trim().toUpperCase(), w]));
      const created: any[] = [];
      const ts = Date.now().toString().slice(-4);
      for (const rawName of body.names) {
        const cleanName = String(rawName || '').trim();
        if (!cleanName) continue;
        const upper = cleanName.toUpperCase();
        if (existingByUpper.has(upper)) {
          created.push(existingByUpper.get(upper));
          continue;
        }
        const newContractor = {
          id: `C${String(workers.length + 1).padStart(2, '0')}-${ts}${created.length}`,
          name: cleanName,
          hindi_name: `1 Tailor · In-House Line`,
          role: 'Job-Work Contractor',
          tailor_count: 1,
          phone: '',
        };
        workers.push(newContractor);
        existingByUpper.set(upper, newContractor);
        created.push(newContractor);
      }
      await writeStore(WORKERS_KEY, 'workers.json', workers);
      return NextResponse.json({ success: true, contractors: created });
    }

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

export async function PATCH(req: Request) {
  try {
    const body = await req.json();

    if (body.action === 'edit_contractor' && body.contractor_id) {
      const workers = await readStore<any[]>(WORKERS_KEY, 'workers.json', []);
      const idx = workers.findIndex((w: any) => w.id === body.contractor_id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Employee / Contractor not found' }, { status: 404 });
      }
      workers[idx] = {
        ...workers[idx],
        name: body.name !== undefined ? String(body.name).trim() || workers[idx].name : workers[idx].name,
        role: body.role !== undefined ? String(body.role).trim() || workers[idx].role : workers[idx].role,
        phone: body.phone !== undefined ? String(body.phone).trim() : workers[idx].phone,
        hindi_name: body.hindi_name !== undefined ? String(body.hindi_name).trim() : workers[idx].hindi_name,
        tailor_count: body.tailor_count !== undefined ? Math.max(1, Number(body.tailor_count) || 1) : workers[idx].tailor_count,
      };
      await writeStore(WORKERS_KEY, 'workers.json', workers);
      await logAudit(req, {
        action: 'EDIT',
        entity_type: 'worker',
        entity_id: workers[idx].id,
        label: `Edited Employee: ${workers[idx].name}`,
        details: `${workers[idx].role} · ${workers[idx].phone || 'no phone'}`,
      });
      return NextResponse.json({ success: true, contractor: workers[idx] });
    }

    if (!body.payment_id) {
      return NextResponse.json({ success: false, error: 'Missing payment_id' }, { status: 400 });
    }
    const payments = await readStore<any[]>(PAYMENTS_KEY, 'payments.json', []);
    const idx = payments.findIndex((p: any) => p.id === body.payment_id);
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
    }
    payments[idx] = {
      ...payments[idx],
      date: body.date || payments[idx].date,
      amount: body.amount !== undefined ? Number(body.amount) || 0 : payments[idx].amount,
      mode: body.mode || payments[idx].mode,
      notes: body.notes !== undefined ? String(body.notes) : payments[idx].notes,
    };
    await writeStore(PAYMENTS_KEY, 'payments.json', payments);
    await logAudit(req, {
      action: 'EDIT',
      entity_type: 'worker_payment',
      entity_id: payments[idx].id,
      label: `Edited Payment ${payments[idx].id}`,
      details: `₹${payments[idx].amount} (${payments[idx].mode})`,
    });
    return NextResponse.json({ success: true, payment: payments[idx] });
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
      const all = await readStore<any[]>(PAYMENTS_KEY, 'payments.json', []);
      const target = all.find((p: any) => p.id === paymentId);
      if (target) {
        await moveToTrash(req, {
          entity_type: 'worker_payment',
          entity_id: target.id,
          label: `Worker Payment ${target.id} (₹${target.amount} · ${target.worker_name || 'Contractor'})`,
          store_key: PAYMENTS_KEY,
          store_file: 'payments.json',
          data: target,
        });
      }
      await writeStore(PAYMENTS_KEY, 'payments.json', all.filter((p: any) => p.id !== paymentId));
      return NextResponse.json({ success: true });
    }

    if (contractorId) {
      const all = await readStore<any[]>(WORKERS_KEY, 'workers.json', []);
      const target = all.find((w: any) => w.id === contractorId);
      if (target) {
        await moveToTrash(req, {
          entity_type: 'worker',
          entity_id: target.id,
          label: `Contractor: ${target.name}`,
          store_key: WORKERS_KEY,
          store_file: 'workers.json',
          data: target,
        });
      }
      await writeStore(WORKERS_KEY, 'workers.json', all.filter((w: any) => w.id !== contractorId));
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Missing id' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
