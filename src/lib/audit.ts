import { readStore, writeStore } from '@/lib/storage';

const AUDIT_KEY = 'jobwork:audit_logs';
const AUDIT_FILE = 'audit_logs.json';
const TRASH_KEY = 'jobwork:trash';
const TRASH_FILE = 'trash.json';

export interface AuditEntry {
  id: string;
  ts: string;
  user_name: string;
  user_role: string;
  action: 'CREATE' | 'EDIT' | 'DELETE' | 'RESTORE' | 'PAYMENT' | 'BACKUP';
  entity_type: string;
  entity_id: string | number;
  label: string;
  details?: string;
}

export interface TrashEntry {
  trash_id: string;
  deleted_at: string;
  deleted_by: string;
  entity_type: string;
  entity_id: string | number;
  label: string;
  store_key: string;
  store_file: string;
  data: any;
}

function getActor(req?: Request) {
  if (!req) return { name: 'Owner / System', role: 'owner' };
  const name = req.headers.get('x-erp-user') || 'Owner / Staff';
  const role = req.headers.get('x-erp-role') || 'staff';
  return { name, role };
}

export async function logAudit(
  req: Request | undefined,
  entry: Omit<AuditEntry, 'id' | 'ts' | 'user_name' | 'user_role'>
) {
  try {
    const actor = getActor(req);
    const logs = await readStore<AuditEntry[]>(AUDIT_KEY, AUDIT_FILE, []);
    const item: AuditEntry = {
      id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: new Date().toISOString(),
      user_name: actor.name,
      user_role: actor.role,
      ...entry,
    };
    logs.unshift(item);
    await writeStore(AUDIT_KEY, AUDIT_FILE, logs.slice(0, 500));
  } catch {
    // Non-fatal audit logging
  }
}

export async function moveToTrash(
  req: Request | undefined,
  item: Omit<TrashEntry, 'trash_id' | 'deleted_at' | 'deleted_by'>
) {
  const actor = getActor(req);
  const trash = await readStore<TrashEntry[]>(TRASH_KEY, TRASH_FILE, []);
  const entry: TrashEntry = {
    trash_id: `TRASH-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    deleted_at: new Date().toISOString(),
    deleted_by: actor.name,
    ...item,
  };
  trash.unshift(entry);
  await writeStore(TRASH_KEY, TRASH_FILE, trash.slice(0, 300));
  await logAudit(req, {
    action: 'DELETE',
    entity_type: item.entity_type,
    entity_id: item.entity_id,
    label: item.label,
    details: 'Moved to Trash (recoverable)',
  });
  return entry;
}

export async function getAuditLogs() {
  return readStore<AuditEntry[]>(AUDIT_KEY, AUDIT_FILE, []);
}

export async function getTrashItems() {
  return readStore<TrashEntry[]>(TRASH_KEY, TRASH_FILE, []);
}

export async function restoreFromTrash(req: Request | undefined, trashId: string) {
  const trash = await readStore<TrashEntry[]>(TRASH_KEY, TRASH_FILE, []);
  const target = trash.find((t) => t.trash_id === trashId);
  if (!target) return null;

  const current = await readStore<any[]>(target.store_key, target.store_file, []);
  current.unshift(target.data);
  await writeStore(target.store_key, target.store_file, current);
  await writeStore(
    TRASH_KEY,
    TRASH_FILE,
    trash.filter((t) => t.trash_id !== trashId)
  );
  await logAudit(req, {
    action: 'RESTORE',
    entity_type: target.entity_type,
    entity_id: target.entity_id,
    label: target.label,
    details: `Restored from Trash (${target.trash_id})`,
  });
  return target;
}

export async function purgeTrashItem(trashId: string) {
  const trash = await readStore<TrashEntry[]>(TRASH_KEY, TRASH_FILE, []);
  await writeStore(
    TRASH_KEY,
    TRASH_FILE,
    trash.filter((t) => t.trash_id !== trashId)
  );
}
