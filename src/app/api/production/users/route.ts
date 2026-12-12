import { NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

const KEY = 'jobwork:users';
const FILE = 'users.json';

const DEFAULT_OWNER = [
  {
    id: 'USR-OWNER',
    name: 'Owner',
    role: 'owner',
    pin: '1984',
    canEdit: true,
    canDelete: true,
    canPay: true,
    active: true,
  },
];

async function getUsers() {
  const users = await readStore<any[]>(KEY, FILE, DEFAULT_OWNER);
  if (!Array.isArray(users) || users.length === 0) {
    await writeStore(KEY, FILE, DEFAULT_OWNER);
    return DEFAULT_OWNER;
  }
  return users;
}

export async function GET() {
  try {
    const users = await getUsers();
    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const users = await getUsers();
    const cleanPin = String(body.pin || '').trim();

    if (!cleanPin || cleanPin.length < 4) {
      return NextResponse.json({ success: false, error: 'PIN must be at least 4 digits' }, { status: 400 });
    }
    if (users.some((u: any) => String(u.pin) === cleanPin)) {
      return NextResponse.json({ success: false, error: 'This PIN is already assigned to another user' }, { status: 400 });
    }

    const role = body.role === 'owner' ? 'owner' : body.role === 'staff' ? 'staff' : 'manager';
    const newUser = {
      id: `USR-${Date.now().toString().slice(-5)}`,
      name: (body.name || 'Staff User').trim(),
      role,
      pin: cleanPin,
      canEdit: role === 'owner' ? true : Boolean(body.canEdit),
      canDelete: role === 'owner' ? true : Boolean(body.canDelete),
      canPay: role === 'owner' ? true : Boolean(body.canPay),
      active: true,
    };

    users.push(newUser);
    await writeStore(KEY, FILE, users);
    return NextResponse.json({ success: true, user: newUser });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const users = await getUsers();
    const idx = users.findIndex((u: any) => u.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    if (body.pin !== undefined) {
      const cleanPin = String(body.pin).trim();
      if (cleanPin.length < 4) {
        return NextResponse.json({ success: false, error: 'PIN must be at least 4 digits' }, { status: 400 });
      }
      if (users.some((u: any) => u.id !== body.id && String(u.pin) === cleanPin)) {
        return NextResponse.json({ success: false, error: 'PIN already used by another user' }, { status: 400 });
      }
    }

    const nextRole = body.role ?? users[idx].role;
    const nextActive = body.active !== undefined ? Boolean(body.active) : users[idx].active;

    // Prevent disabling the last active owner
    if (users[idx].role === 'owner' && (!nextActive || nextRole !== 'owner')) {
      const otherActiveOwners = users.filter((u: any) => u.id !== body.id && u.role === 'owner' && u.active !== false);
      if (otherActiveOwners.length === 0) {
        return NextResponse.json({ success: false, error: 'Cannot disable or demote the last active Owner' }, { status: 400 });
      }
    }

    users[idx] = {
      ...users[idx],
      name: body.name !== undefined ? String(body.name).trim() : users[idx].name,
      role: nextRole,
      pin: body.pin !== undefined ? String(body.pin).trim() : users[idx].pin,
      canEdit: nextRole === 'owner' ? true : body.canEdit !== undefined ? Boolean(body.canEdit) : users[idx].canEdit,
      canDelete: nextRole === 'owner' ? true : body.canDelete !== undefined ? Boolean(body.canDelete) : users[idx].canDelete,
      canPay: nextRole === 'owner' ? true : body.canPay !== undefined ? Boolean(body.canPay) : users[idx].canPay,
      active: nextActive,
    };

    await writeStore(KEY, FILE, users);
    return NextResponse.json({ success: true, user: users[idx] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const users = await getUsers();
    const target = users.find((u: any) => u.id === id);
    if (!target) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }
    if (target.role === 'owner') {
      const otherOwners = users.filter((u: any) => u.id !== id && u.role === 'owner' && u.active !== false);
      if (otherOwners.length === 0) {
        return NextResponse.json({ success: false, error: 'Cannot delete the last active Owner' }, { status: 400 });
      }
    }
    const filtered = users.filter((u: any) => u.id !== id);
    await writeStore(KEY, FILE, filtered);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
