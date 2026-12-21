import { NextResponse } from 'next/server';
import { getAuditLogs, getTrashItems, purgeTrashItem, restoreFromTrash } from '@/lib/audit';

export async function GET() {
  try {
    const [logs, trash] = await Promise.all([getAuditLogs(), getTrashItems()]);
    return NextResponse.json({ success: true, logs, trash });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { action, trash_id } = await req.json();
    if (!trash_id) {
      return NextResponse.json({ success: false, error: 'Missing trash_id' }, { status: 400 });
    }
    if (action === 'restore') {
      const restored = await restoreFromTrash(req, trash_id);
      if (!restored) {
        return NextResponse.json({ success: false, error: 'Trash item not found' }, { status: 404 });
      }
      return NextResponse.json({ success: true, restored });
    }
    if (action === 'purge') {
      await purgeTrashItem(trash_id);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
