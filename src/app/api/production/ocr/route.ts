import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

function extractJsonArray(text: string): any[] {
  if (!text) return [];
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch (e1) {
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(text.substring(start, end + 1));
      } catch (e2) {
        console.error('Failed to parse JSON substring:', e2);
      }
    }
    return [];
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawImage = body.image;

    if (!rawImage) {
      return NextResponse.json({ success: false, error: 'No image provided' }, { status: 400 });
    }

    // Load available workers, rates and odoo products
    const ratesPath = path.join(process.cwd(), 'src/data/production/rates.json');
    const workersPath = path.join(process.cwd(), 'src/data/production/workers.json');
    const odooPath = path.join(process.cwd(), 'src/data/production/odoo_products_cleaned.json');
    
    const rates = fs.existsSync(ratesPath) ? JSON.parse(fs.readFileSync(ratesPath, 'utf-8')) : [];
    const workers = fs.existsSync(workersPath) ? JSON.parse(fs.readFileSync(workersPath, 'utf-8')) : [];
    const odooProducts = fs.existsSync(odooPath) ? JSON.parse(fs.readFileSync(odooPath, 'utf-8')) : [];

    // Helper to match Odoo Product
    const matchOdooProduct = (rawCode: string, size?: string) => {
      if (!rawCode) return odooProducts[0] || { name: 'GV-30/34-AOBF', stitching_rate: 14.0 };
      const clean = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const sz = (size || '').toUpperCase().trim();

      // 1. Direct or substring match
      for (const p of odooProducts) {
        const pClean = p.name.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (pClean.includes(clean) || clean.includes(pClean)) {
          return p;
        }
      }

      // 2. Specific factory shorthand mappings
      if (clean.includes('VELVET') || clean.includes('COAT') || clean.includes('COT')) {
        const found = odooProducts.find((p: any) => p.name.includes('COAT') && (sz ? p.name.includes(sz) : true));
        if (found) return found;
      }
      if (clean.includes('DARK') || clean.includes('WP')) {
        const found = odooProducts.find((p: any) => p.name.includes('DARK FOMA') && (sz ? p.name.includes(sz) : true));
        if (found) return found;
      }
      if (clean.includes('AOBF')) {
        const found = odooProducts.find((p: any) => p.name.includes('AOBF') && (sz ? p.name.includes(sz) : true));
        if (found) return found;
      }
      if (clean.includes('BHALU')) {
        const found = odooProducts.find((p: any) => p.name.includes('BHALU'));
        if (found) return found;
      }

      return odooProducts[0] || { name: rawCode, stitching_rate: 14.0 };
    };

    // Helper to map worker
    const matchWorker = (rawName: string) => {
      const clean = (rawName || '').trim();
      const uClean = clean.toUpperCase();

      for (const w of workers) {
        if (uClean === w.name.toUpperCase() || uClean.includes(w.name.toUpperCase()) || w.name.toUpperCase().includes(uClean)) {
          return { id: w.id, name: w.name, hindi_name: w.hindi_name };
        }
        if (w.hindi_name && (clean.includes(w.hindi_name) || w.hindi_name.includes(clean))) {
          return { id: w.id, name: w.name, hindi_name: w.hindi_name };
        }
      }

      const capitalized = clean.charAt(0).toUpperCase() + clean.slice(1);
      return {
        id: `w_${clean.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        name: capitalized.toUpperCase(),
        hindi_name: capitalized
      };
    };

    // Prepare Base64 Image
    let base64Data = '';
    let mimeType = 'image/jpeg';

    if (rawImage.startsWith('data:')) {
      const commaIdx = rawImage.indexOf(',');
      const meta = rawImage.substring(0, commaIdx);
      base64Data = rawImage.substring(commaIdx + 1);
      const match = meta.match(/data:([^;]+);base64/);
      if (match) mimeType = match[1];
    } else if (rawImage.startsWith('/')) {
      const filePath = path.join(process.cwd(), 'public', rawImage.slice(1));
      if (fs.existsSync(filePath)) {
        base64Data = fs.readFileSync(filePath).toString('base64');
      }
    } else {
      base64Data = rawImage;
    }

    let parsedLots: any[] = [];

    if (base64Data && GEMINI_API_KEY) {
      try {
        const prompt = `You are an expert production clerk for LineStitch Factory, a garment manufacturing factory in Ludhiana, Punjab.
Examine this handwritten factory Lot Register sheet carefully.

Columns on the register sheet:
- Col 1: Date (e.g. 20/10/26, 22/10/26, 21/10/26, 23/10/26) -> convert to YYYY-MM-DD
- Col 2: Lot No (4-digit integer e.g. 3241, 3242, 3258... DO NOT truncate)
- Col 3: Code (garment design shorthand e.g. '36 COAT DOT VELVET', 'XXL DARK W/P', '24 WP', '28 WP', 'AOBF')
- Col 4: Master (Cutting Master name e.g. 'HARINATH', 'RANJEET', 'DARSHAN')
- Col 5: Factory (Factory Unit e.g. 'HN', 'CH-2', 'NF')
- Col 6: Size (e.g. '36', 'XXL', '30/34', '24/28', 'XL')
- Col 7: Weight (roll weight in kg e.g. 18.700, 21.000, 44.500)
- Col 8: Pic (total pieces cut e.g. 48, 51, 150)
- Col 9: Colour (e.g. 'FALSA', 'MEHNDI', 'L-GREY', 'RANI', 'MRN', 'RED', 'COFFEE', 'MOUSE', 'RUST')
- Col 10: Right column with Tailor / Worker and Challan Number in parentheses.

CRITICAL: MULTI-TAILOR / SPLIT LOT DETECTION:
Look closely at the right column. Sometimes a single lot is stitched by MORE THAN ONE tailor.
For example, for Lot 3258 (which has 150 total pieces):
The right column shows: '50 Mukesh (25)' AND '100 Satpal (25)'!
This means:
- 50 pcs were stitched by tailor Mukesh (Challan 25)
- 100 pcs were stitched by tailor Satpal (Challan 25)
Total pieces = 50 + 100 = 150!

Whenever a lot is split among multiple tailors:
Output a separate JSON entry for EACH tailor with their specific piece count:
- Entry 1: lot_no: 3258, pieces: 50, worker_name: 'MUKESH', challan_no: 25, split_part: '1/2'
- Entry 2: lot_no: 3258, pieces: 100, worker_name: 'SATPAL', challan_no: 25, split_part: '2/2'
Both entries must share the same lot_no, date, code, master ('DARSHAN'), factory ('NF'), size ('XL'), and colour ('MRN').

For single-tailor lots, set split_part: null.

Extract every row from top to bottom. Return ONLY a valid JSON array of objects with keys:
lot_no, date, code, master, factory, size, weight, pieces, colour, worker_name, challan_no, split_part`;

        if (!GEMINI_API_KEY) {
          return NextResponse.json({ success: false, error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' }, { status: 500 });
        }

        const payload = {
          contents: [{
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              }
            ]
          }],
          generationConfig: {
            response_mime_type: 'application/json'
          }
        };

        let lastErr = '';
        for (const model of ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash']) {
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
          const res = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });

          const result = await res.json();
          if (res.ok) {
            const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              parsedLots = extractJsonArray(text);
              if (parsedLots.length > 0) break;
            }
          } else {
            lastErr = result?.error?.message || `Gemini HTTP ${res.status}`;
          }
        }
        if (parsedLots.length === 0 && lastErr) {
          return NextResponse.json({ success: false, error: `AI Scan error: ${lastErr}` }, { status: 502 });
        }
      } catch (geminiErr) {
        console.error('Gemini extraction error:', geminiErr);
      }
    }

    if (!parsedLots || parsedLots.length === 0) {
      return NextResponse.json({ success: false, error: 'Could not extract rows from image. Please ensure photo is clear and well-lit.' }, { status: 422 });
    }

    // Enrich rows
    const enrichedRows = parsedLots.map((lot: any, idx: number) => {
      const rawCode = lot.code || 'AOBF';
      const odooProd = matchOdooProduct(rawCode, lot.size);
      const workerInfo = matchWorker(lot.worker_name);
      const pieces = Number(lot.pieces) || 0;
      const rate = odooProd.stitching_rate || 14.0;
      const weight = Number(lot.weight) || 0;

      return {
        temp_id: `row-${idx + 1}-${Date.now()}`,
        lot_no: Number(lot.lot_no) || (idx + 1),
        date: lot.date || new Date().toISOString().slice(0, 10),
        detected_code: rawCode,
        code: odooProd.name || rawCode,
        master: (lot.master || 'HARINATH').toUpperCase(),
        factory: (lot.factory || 'HN').toUpperCase(),
        size: lot.size || '30/34',
        weight: weight,
        pieces: pieces,
        colour: (lot.colour || 'MIX').toUpperCase(),
        worker_id: workerInfo.id,
        worker_name: workerInfo.name,
        worker_hindi: workerInfo.hindi_name,
        challan_no: Number(lot.challan_no) || 11,
        stitching_rate: rate,
        wage_earned: pieces * rate,
        split_part: lot.split_part || null,
        is_split: !!lot.split_part,
        status: 'verified'
      };
    });

    return NextResponse.json({
      success: true,
      data: enrichedRows,
      summary: {
        total_rows: enrichedRows.length,
        total_pieces: enrichedRows.reduce((a: number, b: any) => a + b.pieces, 0),
        total_weight: enrichedRows.reduce((a: number, b: any) => a + b.weight, 0).toFixed(3),
        total_wages: enrichedRows.reduce((a: number, b: any) => a + b.wage_earned, 0)
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
