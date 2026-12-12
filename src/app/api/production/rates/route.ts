import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const ratesFilePath = path.join(process.cwd(), 'src/data/production/rates.json');

function getRates() {
  if (!fs.existsSync(ratesFilePath)) return [];
  return JSON.parse(fs.readFileSync(ratesFilePath, 'utf-8'));
}

export async function GET() {
  try {
    const rates = getRates();
    return NextResponse.json({ success: true, rates });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let rates = getRates();

    const idx = rates.findIndex((r: any) => r.code === body.code);
    if (idx > -1) {
      rates[idx] = { ...rates[idx], ...body };
    } else {
      rates.push(body);
    }

    fs.writeFileSync(ratesFilePath, JSON.stringify(rates, null, 2));
    return NextResponse.json({ success: true, rates });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
