import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const settingsPath = path.join(process.cwd(), 'src/data/production/settings.json');

function getSettings() {
  if (!fs.existsSync(settingsPath)) {
    return {
      telegram_bot_token: process.env.TELEGRAM_BOT_TOKEN || '',
      telegram_bot_username: 'DSBajajFactoryBot',
      telegram_authorized_chat_ids: [],
      notifications_enabled: true,
      default_stitching_rate: 14.0
    };
  }
  const raw = fs.readFileSync(settingsPath, 'utf-8');
  return JSON.parse(raw);
}

export async function GET() {
  try {
    const settings = getSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const current = getSettings();
    const updated = { ...current, ...body };
    fs.writeFileSync(settingsPath, JSON.stringify(updated, null, 2));
    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
