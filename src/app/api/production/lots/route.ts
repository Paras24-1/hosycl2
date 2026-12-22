import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { logAudit, moveToTrash } from '@/lib/audit';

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
      let nextAutoNo = existing.reduce((m: number, l: any) => Math.max(m, Number(l.lot_no) || 0), 0) + 1;
      const byLotNo = new Map<number, any[]>();
      for (const l of body.lots) {
        const parsedNo = Number(l.lot_no);
        const lotNo = Number.isFinite(parsedNo) && parsedNo > 0 ? parsedNo : nextAutoNo++;
        if (lotNo >= nextAutoNo) nextAutoNo = lotNo + 1;
        if (!byLotNo.has(lotNo)) byLotNo.set(lotNo, []);
        byLotNo.get(lotNo)!.push(l);
      }

      // Consolidate all colour rows sharing the same challan/lot_no into ONE single Production Lot
      const prepared = Array.from(byLotNo.entries()).map(([lotNo, group]) => {
        const first = group[0];
        if (group.length === 1) {
          const singlePieces = Number(first.given_qty ?? first.pieces) || 0;
          return {
            ...first,
            lot_no: lotNo,
            challan_no: Number(first.challan_no) || lotNo,
            given_qty: singlePieces,
            pieces: singlePieces,
            received_qty: Number(first.received_qty ?? 0) || 0,
            split_part: null,
            is_split: false,
            color_breakdown: [
              {
                colour: String(first.colour || 'MIX').trim(),
                width: String(first.width || '').trim(),
                roll_no: String(first.roll_no || '').trim(),
                size_ratio: first.size_ratio || {},
                pieces: singlePieces,
                avg: String(first.avg || '').trim(),
              },
            ],
          };
        }

        const mergedSizes: Record<string, number> = {};
        let totalPieces = 0;
        let totalReceived = 0;
        const breakdown = group.map((r: any) => {
          const pcs = Number(r.given_qty ?? r.pieces) || 0;
          totalPieces += pcs;
          totalReceived += Number(r.received_qty ?? 0) || 0;
          if (r.size_ratio && typeof r.size_ratio === 'object') {
            Object.entries(r.size_ratio).forEach(([sz, q]) => {
              const n = Number(q) || 0;
              if (n > 0) mergedSizes[sz] = (mergedSizes[sz] || 0) + n;
            });
          }
          return {
            colour: String(r.colour || 'MIX').trim(),
            width: String(r.width || '').trim(),
            roll_no: String(r.roll_no || '').trim(),
            size_ratio: r.size_ratio || {},
            pieces: pcs,
            avg: String(r.avg || '').trim(),
          };
        });

        const uniqueColours = Array.from(new Set(breakdown.map((b) => b.colour).filter(Boolean)));
        const rate = Number(first.stitching_rate) || 0;
        const sizeLabels = Object.keys(mergedSizes);
        return {
          ...first,
          temp_id: `lot-${lotNo}-${Date.now()}`,
          lot_no: lotNo,
          challan_no: Number(first.challan_no) || lotNo,
          colour: uniqueColours.join(', ') || 'MIX',
          color_breakdown: breakdown,
          size_ratio: mergedSizes,
          size: sizeLabels.length > 0 ? sizeLabels.join(' / ') : first.size || 'MIX',
          pieces: totalPieces,
          given_qty: totalPieces,
          received_qty: totalReceived,
          stitching_rate: rate,
          wage_earned: totalPieces * rate,
          split_part: null,
          is_split: false,
        };
      });

      const existingNos = new Set(existing.map((l: any) => Number(l.lot_no)));
      const dupes = prepared.map((l: any) => Number(l.lot_no)).filter((no) => existingNos.has(no));
      if (dupes.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Duplicate Lot # not allowed (${dupes.map((d) => `#${d}`).join(', ')} already used). Please edit Lot # before committing.`,
          },
          { status: 409 }
        );
      }
      const newLots = [...prepared, ...existing];
      await writeStore(KEY, FILE, newLots);
      await logAudit(req, {
        action: 'CREATE',
        entity_type: 'lot',
        entity_id: prepared.map((l: any) => l.lot_no).join(','),
        label: `Committed ${prepared.length} Scanned Lot(s)`,
        details: prepared.map((l: any) => `#${l.lot_no} (${l.code || 'Item'} · ${l.given_qty} pcs)`).join(', '),
      });
      return NextResponse.json({ success: true, count: prepared.length });
    } else {
      const single = {
        ...body,
        given_qty: Number(body.given_qty ?? body.pieces) || 0,
        received_qty: Number(body.received_qty ?? 0) || 0,
        barcode:
          body.barcode ||
          `LS-${body.lot_no}-${String(body.code || 'LOT').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase() || 'LOT'}`,
      };

      if (existing.some((l: any) => Number(l.lot_no) === Number(single.lot_no))) {
        return NextResponse.json(
          {
            success: false,
            error: `Lot #${single.lot_no} already exists! A used lot number cannot be reused.`,
          },
          { status: 409 }
        );
      }

      // Validate fabric stock for Fabric 1 and optional Fabric 2
      const fabChecks = [
        { id: single.fabric_id, mtr: Number(single.fabric_consumed_mtr) || 0 },
        { id: single.fabric_2_id, mtr: Number(single.fabric_2_consumed_mtr) || 0 },
      ].filter((x) => x.id && x.mtr > 0);

      if (fabChecks.length > 0) {
        const fabrics = await readStore<any[]>('jobwork:fabric', 'fabric.json', []);
        const fabricGrs = await readStore<any[]>('jobwork:fabric_grs', 'fabric_grs.json', []);
        for (const chk of fabChecks) {
          const fab = fabrics.find((f: any) => f.id === chk.id);
          if (!fab) {
            return NextResponse.json(
              { success: false, error: 'Selected fabric not found in stock.' },
              { status: 400 }
            );
          }
          const alreadyConsumed = existing.reduce((s: number, l: any) => {
            let used = 0;
            if (l.fabric_id === fab.id) used += Number(l.fabric_consumed_mtr) || 0;
            if (l.fabric_2_id === fab.id) used += Number(l.fabric_2_consumed_mtr) || 0;
            return s + used;
          }, 0);
          const grQty = fabricGrs
            .filter((g: any) => g.fabric_id === fab.id)
            .reduce((s: number, g: any) => s + (Number(g.gr_qty) || 0), 0);
          const remaining = Math.max(0, (Number(fab.purchased_mtr) || 0) - grQty - alreadyConsumed);
          const unit = fab.unit || 'mtr';
          if (chk.mtr > remaining) {
            return NextResponse.json(
              {
                success: false,
                error: `Lack of fabric stock! Only ${remaining} ${unit} of "${fab.fabric_name}" left in stock.`,
              },
              { status: 400 }
            );
          }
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
    const {
      lot_no,
      add_received_qty,
      add_rejection_qty,
      add_shortage_qty,
      closure_note,
      received_date,
      receive_location,
      printer_status,
    } = body;
    const lots = await readStore<any[]>(KEY, FILE, []);

    const idx = lots.findIndex((l: any) => Number(l.lot_no) === Number(lot_no));
    if (idx === -1) {
      return NextResponse.json({ success: false, error: `Lot #${lot_no} not found` }, { status: 404 });
    }

    const lot = lots[idx];

    // Quick toggle for Printer -> Contractor handoff
    if (body.action === 'update_printer_status') {
      lot.printer_status = printer_status || 'sent_to_contractor';
      lots[idx] = lot;
      await writeStore(KEY, FILE, lots);
      return NextResponse.json({ success: true, lot });
    }

    // Contractor accepts issued lot pieces
    if (body.action === 'accept_lot') {
      lot.contractor_accepted = true;
      lot.contractor_accepted_at = new Date().toISOString();
      lot.contractor_accepted_by = body.contractor_name || lot.worker_name || '';
      lots[idx] = lot;
      await writeStore(KEY, FILE, lots);
      return NextResponse.json({ success: true, lot });
    }

    // Contractor submits a finished-pieces deposit request (awaiting Admin approval)
    if (body.action === 'submit_deposit') {
      const given = Number(lot.given_qty ?? lot.pieces) || 0;
      const curRec = Number(lot.received_qty ?? 0) || 0;
      const curRej = Number(lot.rejection_qty ?? 0) || 0;
      const curShort = Number(lot.shortage_qty ?? 0) || 0;
      const pending = Math.max(0, given - (curRec + curRej + curShort));
      const qty = Math.max(0, Number(body.qty) || 0);
      if (qty <= 0 || qty > pending) {
        return NextResponse.json(
          { success: false, error: `Deposit qty (${qty}) must be between 1 and ${pending} pending pcs.` },
          { status: 400 }
        );
      }
      lot.pending_deposit = {
        id: `DEP-${Date.now().toString().slice(-5)}`,
        qty,
        location: body.location === 'Shop' ? 'Shop' : 'Warehouse',
        date: body.date || new Date().toISOString().slice(0, 10),
        notes: String(body.notes || '').trim(),
        submitted_by: body.contractor_name || lot.worker_name || '',
      };
      lots[idx] = lot;
      await writeStore(KEY, FILE, lots);
      return NextResponse.json({ success: true, lot });
    }

    // Admin rejects/clears a pending deposit request
    if (body.action === 'reject_deposit') {
      lot.pending_deposit = null;
      lots[idx] = lot;
      await writeStore(KEY, FILE, lots);
      return NextResponse.json({ success: true, lot });
    }

    // Assign scanned operation-wise tailor allocations to a lot
    if (body.action === 'assign_tailors') {
      const ops = Array.isArray(body.tailor_operations) ? body.tailor_operations : [];
      const uniqueNames: string[] = [];
      const nameToId = new Map<string, string>();
      let totalWage = 0;
      let totalRate = 0;

      for (const op of ops) {
        const rate = Math.max(0, Number(op.rate) || 0);
        totalRate += rate;
        const allocs = Array.isArray(op.allocations) ? op.allocations : [];
        for (const a of allocs) {
          const wName = String(a.worker_name || '').trim();
          const qty = Math.max(0, Number(a.qty) || 0);
          totalWage += qty * rate;
          if (wName && !nameToId.has(wName.toUpperCase())) {
            uniqueNames.push(wName);
            nameToId.set(wName.toUpperCase(), String(a.worker_id || ''));
          }
        }
      }

      lot.tailor_operations = ops;
      lot.tailor_names = uniqueNames;
      lot.tailor_total_rate = Number(totalRate.toFixed(2));
      lot.tailor_total_wage = Number(totalWage.toFixed(2));
      lot.tailor_scanned_at = new Date().toISOString();

      // Update worker summary & move status to 'stitching' whenever tailors are assigned
      if (uniqueNames.length > 0) {
        const firstId = nameToId.get(uniqueNames[0].toUpperCase()) || '';
        lot.worker_id = firstId || lot.worker_id;
        lot.worker_name =
          uniqueNames.length === 1
            ? uniqueNames[0]
            : `${uniqueNames[0]} +${uniqueNames.length - 1} Tailors`;
        if (!lot.status || lot.status === 'cut_only' || lot.status === 'cutting') {
          lot.status = 'stitching';
        }
      }
      if (totalRate > 0 && (!lot.stitching_rate || Number(lot.stitching_rate) === 0)) {
        lot.stitching_rate = Number(totalRate.toFixed(2));
      }
      if (totalWage > 0) {
        lot.wage_earned = Number(totalWage.toFixed(2));
      }

      lots[idx] = lot;
      await writeStore(KEY, FILE, lots);
      await logAudit(req, {
        action: 'EDIT',
        entity_type: 'lot',
        entity_id: lot.lot_no,
        label: `Assigned Scanned Tailors to Lot #${lot.lot_no}`,
        details: `${ops.length} operation(s) · ${uniqueNames.length} tailor(s) · ₹${totalWage.toFixed(2)}`,
      });
      return NextResponse.json({ success: true, lot });
    }
    if (lot.status === 'cut_only' || (!lot.worker_id && String(lot.worker_name || '').toUpperCase().includes('UNASSIGNED'))) {
      return NextResponse.json(
        { success: false, error: `Lot #${lot_no} is Cut Only. Please assign a Job-Worker first before receiving.` },
        { status: 400 }
      );
    }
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

    const loc = receive_location === 'Shop' ? 'Shop' : 'Warehouse';
    const prevWh = lot.warehouse_recd_qty !== undefined ? Number(lot.warehouse_recd_qty) || 0 : currentReceived;
    const prevShop = lot.shop_recd_qty !== undefined ? Number(lot.shop_recd_qty) || 0 : 0;

    lot.given_qty = given;
    lot.received_qty = nextReceived;
    lot.warehouse_recd_qty = prevWh + (loc === 'Warehouse' ? addRecd : 0);
    lot.shop_recd_qty = prevShop + (loc === 'Shop' ? addRecd : 0);
    lot.received_location = loc;
    lot.rejection_qty = nextRejection;
    lot.shortage_qty = nextShortage;
    lot.received_date = received_date || new Date().toISOString().slice(0, 10);
    if (closure_note) {
      lot.closure_note = lot.closure_note ? `${lot.closure_note}; ${closure_note}` : String(closure_note);
    }
    lot.wage_earned = nextReceived * (Number(lot.stitching_rate) || 0);
    lot.status = totalAccounted >= given ? 'verified' : nextReceived > 0 ? 'stitching' : 'cutting';
    if (body.clear_pending_deposit) {
      lot.pending_deposit = null;
    }

    lots[idx] = lot;
    await writeStore(KEY, FILE, lots);

    return NextResponse.json({ success: true, lot });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const {
      original_lot_no,
      lot_no,
      date,
      received_date,
      worker_id,
      worker_name,
      worker_hindi,
      code,
      size,
      given_qty,
      received_qty,
      rejection_qty,
      shortage_qty,
      stitching_rate,
      status,
      closure_note,
      fabric_id,
      fabric_name,
      fabric_consumed_mtr,
      printer_name,
      printer_status,
      brand,
      style_description,
      colour,
      fabric_no,
      fabric_batch,
      roll_no,
      avg,
    } = body;

    const lots = await readStore<any[]>(KEY, FILE, []);
    const lookupNo = original_lot_no ?? lot_no;
    const idx = lots.findIndex((l: any) => Number(l.lot_no) === Number(lookupNo));
    if (idx === -1) {
      return NextResponse.json({ success: false, error: `Lot #${lookupNo} not found` }, { status: 404 });
    }

    const oldLot = lots[idx];
    const nextLotNo = Number(lot_no ?? oldLot.lot_no);
    if (nextLotNo !== Number(oldLot.lot_no) && lots.some((l: any, i: number) => i !== idx && Number(l.lot_no) === nextLotNo)) {
      return NextResponse.json(
        { success: false, error: `Lot #${nextLotNo} is already in use by another lot!` },
        { status: 409 }
      );
    }
    const given = Math.max(1, Number(given_qty ?? oldLot.given_qty ?? oldLot.pieces) || 1);
    const recd = Math.max(0, Number(received_qty ?? 0) || 0);
    const rej = Math.max(0, Number(rejection_qty ?? 0) || 0);
    const short = Math.max(0, Number(shortage_qty ?? 0) || 0);

    if (recd + rej + short > given) {
      return NextResponse.json(
        { success: false, error: `Received + Rejection + Shortage (${recd + rej + short}) cannot exceed Given Qty (${given}).` },
        { status: 400 }
      );
    }

    // Validate fabric stock if fabric_id or fabric_consumed_mtr changed
    const oldFabId = oldLot.fabric_id || '';
    const oldFabMtr = Number(oldLot.fabric_consumed_mtr) || 0;
    const newFabId = fabric_id ?? oldFabId;
    const newFabMtr = Number(fabric_consumed_mtr ?? oldFabMtr) || 0;

    if ((oldFabId !== newFabId || Math.abs(oldFabMtr - newFabMtr) > 0.001) && newFabId && newFabMtr > 0) {
      const fabrics = await readStore<any[]>('jobwork:fabric', 'fabric.json', []);
      const fab = fabrics.find((f: any) => f.id === newFabId);
      if (fab) {
        const otherConsumed = lots.reduce((s: number, l: any, i: number) => {
          if (i === idx) return s;
          let used = 0;
          if (l.fabric_id === newFabId) used += Number(l.fabric_consumed_mtr) || 0;
          if (l.fabric_2_id === newFabId) used += Number(l.fabric_2_consumed_mtr) || 0;
          return s + used;
        }, 0);
        const remaining = Math.max(0, (Number(fab.purchased_mtr) || 0) - otherConsumed);
        if (newFabMtr > remaining + 0.05) {
          return NextResponse.json(
            { success: false, error: `Insufficient fabric stock! Only ${remaining} ${fab.unit || 'mtr'} left in ${fab.fabric_name}.` },
            { status: 400 }
          );
        }
      }
    }

    const rate = Math.max(0, Number(stitching_rate ?? oldLot.stitching_rate) || 0);
    const totalAccounted = recd + rej + short;
    const nextWorkerId = worker_id !== undefined ? worker_id : oldLot.worker_id;
    const hasExplicitStatus = ['cut_only', 'cutting', 'stitching', 'verified', 'bagged'].includes(status);
    const isUnassigned = status === 'cut_only' || (!nextWorkerId && !(Array.isArray(oldLot.tailor_operations) && oldLot.tailor_operations.length > 0));
    const autoStatus = hasExplicitStatus
      ? status
      : isUnassigned
        ? 'cut_only'
        : totalAccounted >= given
          ? 'verified'
          : recd > 0
            ? 'stitching'
            : 'cutting';

    const hasTailorOps = Array.isArray(oldLot.tailor_operations) && oldLot.tailor_operations.length > 0;
    const computedWage =
      recd > 0
        ? recd * rate
        : hasTailorOps && Number(oldLot.tailor_total_wage) > 0
          ? Number(oldLot.tailor_total_wage)
          : recd * rate;

    const updatedLot = {
      ...oldLot,
      ...(isUnassigned ? { contractor_accepted: false, pending_deposit: null } : {}),
      lot_no: Number(lot_no ?? oldLot.lot_no),
      challan_no: Number(lot_no ?? oldLot.challan_no ?? oldLot.lot_no),
      date: date ?? oldLot.date,
      received_date: recd > 0 ? (received_date || oldLot.received_date || new Date().toISOString().slice(0, 10)) : (received_date || ''),
      worker_id: worker_id ?? oldLot.worker_id,
      worker_name: worker_name ?? oldLot.worker_name,
      worker_hindi: worker_hindi ?? oldLot.worker_hindi,
      code: code ?? oldLot.code,
      brand: brand !== undefined ? brand : oldLot.brand,
      style_description: style_description !== undefined ? style_description : oldLot.style_description,
      colour: colour !== undefined ? colour : oldLot.colour,
      fabric_no: fabric_no !== undefined ? fabric_no : oldLot.fabric_no,
      fabric_batch: fabric_batch !== undefined ? fabric_batch : oldLot.fabric_batch,
      roll_no: roll_no !== undefined ? roll_no : oldLot.roll_no,
      avg: avg !== undefined ? avg : oldLot.avg,
      size: size ?? oldLot.size,
      given_qty: given,
      pieces: given,
      received_qty: recd,
      rejection_qty: rej,
      shortage_qty: short,
      stitching_rate: rate,
      wage_earned: computedWage,
      status: autoStatus,
      closure_note: closure_note ?? oldLot.closure_note,
      fabric_id: newFabId,
      fabric_name: fabric_name ?? oldLot.fabric_name,
      fabric_consumed_mtr: newFabMtr,
      printer_name: printer_name !== undefined ? printer_name : oldLot.printer_name,
      printer_status: printer_status !== undefined ? printer_status : oldLot.printer_status,
    };

    lots[idx] = updatedLot;
    await writeStore(KEY, FILE, lots);
    await logAudit(req, {
      action: 'EDIT',
      entity_type: 'lot',
      entity_id: updatedLot.lot_no,
      label: `Updated Lot #${updatedLot.lot_no} (${updatedLot.code || 'Item'})`,
      details: `${updatedLot.worker_name || 'Unassigned'} · ${updatedLot.given_qty} pcs · ${updatedLot.status}`,
    });
    return NextResponse.json({ success: true, lot: updatedLot });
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
    const toDelete = lots.filter((l: any) => deleteSet.has(String(l.lot_no)));
    for (const target of toDelete) {
      await moveToTrash(req, {
        entity_type: 'lot',
        entity_id: target.lot_no,
        label: `Lot #${target.lot_no} (${target.code || 'Item'} · ${target.given_qty} pcs)`,
        store_key: KEY,
        store_file: FILE,
        data: target,
      });
    }
    const filtered = lots.filter((l: any) => !deleteSet.has(String(l.lot_no)));
    const deletedCount = lots.length - filtered.length;
    await writeStore(KEY, FILE, filtered);
    return NextResponse.json({ success: true, deletedCount });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
