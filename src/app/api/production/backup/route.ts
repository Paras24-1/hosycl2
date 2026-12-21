import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { logAudit } from '@/lib/audit';

const STORES = [
  { field: 'lots', key: 'jobwork:lots', file: 'lots.json', def: [] },
  { field: 'workers', key: 'jobwork:workers', file: 'workers.json', def: [] },
  { field: 'payments', key: 'jobwork:payments', file: 'payments.json', def: [] },
  { field: 'fabric', key: 'jobwork:fabric', file: 'fabric.json', def: [] },
  { field: 'fabric_payments', key: 'jobwork:fabric_payments', file: 'fabric_payments.json', def: [] },
  { field: 'fabric_vendors', key: 'jobwork:fabric_vendors', file: 'fabric_vendors.json', def: [] },
  { field: 'fabric_grs', key: 'jobwork:fabric_grs', file: 'fabric_grs.json', def: [] },
  { field: 'sales_dispatch', key: 'jobwork:sales_dispatch', file: 'sales_dispatch.json', def: [] },
  { field: 'custom_products', key: 'jobwork:products', file: 'custom_products.json', def: [] },
  { field: 'rates', key: 'jobwork:rates', file: 'rates.json', def: {} },
  { field: 'users', key: 'jobwork:users', file: 'users.json', def: [] },
  { field: 'settings', key: 'jobwork:settings', file: 'settings.json', def: {} },
];

export async function GET(req: Request) {
  try {
    const entries = await Promise.all(
      STORES.map(async (s) => [s.field, await readStore(s.key, s.file, s.def)] as const)
    );
    const data = Object.fromEntries(entries);
    await logAudit(req, {
      action: 'BACKUP',
      entity_type: 'database',
      entity_id: 'all',
      label: 'Downloaded Full JSON Backup',
    });
    return NextResponse.json({
      success: true,
      exported_at: new Date().toISOString(),
      version: 'hosycl2-v1',
      data,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const payload = body?.data && typeof body.data === 'object' ? body.data : body;
    let restoredCount = 0;
    for (const s of STORES) {
      if (payload[s.field] !== undefined) {
        await writeStore(s.key, s.file, payload[s.field]);
        restoredCount++;
      }
    }
    if (restoredCount === 0) {
      return NextResponse.json({ success: false, error: 'Invalid backup file format' }, { status: 400 });
    }
    await logAudit(req, {
      action: 'RESTORE',
      entity_type: 'database',
      entity_id: 'all',
      label: `Restored JSON Backup (${restoredCount} tables)`,
    });
    return NextResponse.json({ success: true, restoredCount });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
