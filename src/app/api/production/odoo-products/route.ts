import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const odooProductsPath = path.join(process.cwd(), 'src/data/production/odoo_products_cleaned.json');

export async function GET(req: Request) {
  try {
    if (!fs.existsSync(odooProductsPath)) {
      return NextResponse.json({ success: false, error: 'Odoo products file not found' }, { status: 404 });
    }
    const raw = fs.readFileSync(odooProductsPath, 'utf-8');
    const products = JSON.parse(raw);
    
    return NextResponse.json({ success: true, products, count: products.length });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
