import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

const KEY = 'jobwork:lots';
const FILE = 'lots.json';

export async function GET() {
  try {
    const lots = await readStore<any[]>(KEY, FILE, []);
    return NextResponse.json({ success: true, lots });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const existing = await readStore<any[]>(KEY, FILE, []);

    if (Array.isArray(body.lots)) {
      const normalized = body.lots.map((l: any) => ({
        ...l,
        given_qty: Number(l.given_qty ?? l.pieces) || 0,
        received_qty: Number(l.received_qty ?? 0) || 0,
      }));
      const newLots = [...normalized, ...existing];
      await writeStore(KEY, FILE, newLots);
      return NextResponse.json({ success: true, count: normalized.length });
    } else {
      const single = {
        ...body,
        given_qty: Number(body.given_qty ?? body.pieces) || 0,
        received_qty: Number(body.received_qty ?? 0) || 0,
      };

      // Validate fabric stock if fabric_id & fabric_consumed_mtr are provided
      if (single.fabric_id && Number(single.fabric_consumed_mtr) > 0) {
        const fabrics = await readStore<any[]>('jobwork:fabric', 'fabric.json', []);
        const fab = fabrics.find((f: any) => f.id === single.fabric_id);
        if (!fab) {
          return NextResponse.json(
            { success: false, error: 'Selected fabric not found in stock.' },
            { status: 400 }
          );
        }
        const alreadyConsumed = existing
          .filter((l: any) => l.fabric_id === fab.id)
          .reduce((s: number, l: any) => s + (Number(l.fabric_consumed_mtr) || 0), 0);
        const remaining = Math.max(0, (Number(fab.purchased_mtr) || 0) - alreadyConsumed);
        const unit = fab.unit || 'mtr';
        if (Number(single.fabric_consumed_mtr) > remaining) {
          return NextResponse.json(
            {
              success: false,
              error: `Lack of fabric stock! Only ${remaining} ${unit} of "${fab.fabric_name}" left in stock.`,
            },
            { status: 400 }
          );
        }
      }

      const updated = [single, ...existing];
      await writeStore(KEY, FILE, updated);
      return NextResponse.json({ success: true, lot: single });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { lot_no, add_received_qty, add_rejection_qty, add_shortage_qty, closure_note } = body;
    const lots = await readStore<any[]>(KEY, FILE, []);

    const idx = lots.findIndex((l: any) => Number(l.lot_no) === Number(lot_no));
    if (idx === -1) {
      return NextResponse.json({ success: false, error: `Lot #${lot_no} not found` }, { status: 404 });
    }

    const lot = lots[idx];
    const given = Number(lot.given_qty ?? lot.pieces) || 0;
    const currentReceived = Number(lot.received_qty ?? 0) || 0;
    const currentRejection = Number(lot.rejection_qty ?? 0) || 0;
    const currentShortage = Number(lot.shortage_qty ?? 0) || 0;
    const pending = Math.max(0, given - (currentReceived + currentRejection + currentShortage));

    const addRecd = Math.max(0, Number(add_received_qty) || 0);
    const addRej = Math.max(0, Number(add_rejection_qty) || 0);
    const addShort = Math.max(0, Number(add_shortage_qty) || 0);
    const totalAdd = addRecd + addRej + addShort;

    if (totalAdd <= 0) {
      return NextResponse.json(
        { success: false, error: 'Enter at least 1 piece in Received, Rejection, or Shortage.' },
        { status: 400 }
      );
    }
    if (totalAdd > pending) {
      return NextResponse.json(
        {
          success: false,
          error: `Total (${totalAdd} pcs) exceeds pending (${pending} pcs) on Lot #${lot_no}.`,
        },
        { status: 400 }
      );
    }

    const nextReceived = currentReceived + addRecd;
    const nextRejection = currentRejection + addRej;
    const nextShortage = currentShortage + addShort;
    const totalAccounted = nextReceived + nextRejection + nextShortage;

    lot.given_qty = given;
    lot.received_qty = nextReceived;
    lot.rejection_qty = nextRejection;
    lot.shortage_qty = nextShortage;
    if (closure_note) {
      lot.closure_note = lot.closure_note ? `${lot.closure_note}; ${closure_note}` : String(closure_note);
    }
    lot.wage_earned = nextReceived * (Number(lot.stitching_rate) || 0);
    lot.status = totalAccounted >= given ? 'verified' : nextReceived > 0 ? 'stitching' : 'cutting';

    lots[idx] = lot;
    await writeStore(KEY, FILE, lots);

    return NextResponse.json({ success: true, lot });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lotNo = searchParams.get('lot_no');
    const lotNosParam = searchParams.get('lot_nos');

    let lotNosToDelete: string[] = [];
    if (lotNo) lotNosToDelete.push(String(lotNo));
    if (lotNosParam) {
      lotNosToDelete.push(...lotNosParam.split(',').map((s) => s.trim()).filter(Boolean));
    }

    try {
      const text = await req.text();
      if (text) {
        const body = JSON.parse(text);
        if (Array.isArray(body.lot_nos)) {
          lotNosToDelete.push(...body.lot_nos.map((n: any) => String(n)));
        }
      }
    } catch {
      // ignore empty or non-JSON body
    }

    if (lotNosToDelete.length === 0) {
      return NextResponse.json({ success: false, error: 'No lot_no or lot_nos provided' }, { status: 400 });
    }

    const deleteSet = new Set(lotNosToDelete);
    const lots = await readStore<any[]>(KEY, FILE, []);
    const filtered = lots.filter((l: any) => !deleteSet.has(String(l.lot_no)));
    const deletedCount = lots.length - filtered.length;
    await writeStore(KEY, FILE, filtered);
    return NextResponse.json({ success: true, deletedCount });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
