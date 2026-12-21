import { NextResponse } from 'next/server';
import { readStore } from '@/lib/storage';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

function extractJsonObject(text: string): any {
  if (!text) return null;
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? { rows: parsed } : parsed;
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(text.substring(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const OCR_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'] as const;

async function callGeminiJson(
  prompt: string,
  mimeType: string,
  base64Data: string,
  isValid: (parsed: any) => boolean
): Promise<{ parsed: any; lastErr: string }> {
  let lastErr = '';
  for (const model of OCR_MODELS) {
    try {
      const generationConfig: Record<string, any> = {
        response_mime_type: 'application/json',
        temperature: 0,
      };
      // Disable hidden thinking tokens on Gemini 2.5 Flash for much faster OCR extraction
      if (model === 'gemini-2.5-flash') {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: base64Data } },
                ],
              },
            ],
            generationConfig,
          }),
        }
      );
      const result = await res.json();
      if (res.ok) {
        const text = result.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const parsed = extractJsonObject(text);
        if (parsed && isValid(parsed)) {
          return { parsed, lastErr: '' };
        }
      } else {
        lastErr = result?.error?.message || `Gemini HTTP ${res.status}`;
      }
    } catch (err: any) {
      lastErr = err?.name === 'TimeoutError' ? `${model} timed out` : (err?.message || 'Gemini request failed');
    }
  }
  return { parsed: null, lastErr };
}

function normalizeDate(raw: string): string {
  const s = (raw || '').trim();
  if (!s) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yy = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yy}-${mm}-${dd}`;
  }
  return s;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawImage = body.image;
    const scanType = body.scanType || 'cutting';

    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' },
        { status: 500 }
      );
    }

    if (!rawImage) {
      return NextResponse.json({ success: false, error: 'No image provided' }, { status: 400 });
    }

    const base64Data = rawImage.includes(',') ? rawImage.split(',')[1] : rawImage;
    const mimeMatch = rawImage.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    if (scanType === 'fabric_invoice') {
      const invPrompt = `You are an expert Indian garment & textile Tax Invoice / Purchase Bill OCR reader.
Examine this Tax Invoice / Bill carefully and extract the supplier details, invoice metadata, and every line item.
Return ONLY a single JSON object (no markdown) with this exact structure:
{
  "supplier_name": "SHREE BALAJEE DYEING HOUSE",
  "supplier_phone": "9471110999",
  "supplier_location": "RANCHI",
  "invoice_no": "U/26-27/2434",
  "date": "2026-11-03",
  "cgst": 37.79,
  "sgst": 37.79,
  "grand_total": 1587,
  "items": [
    {
      "fabric_name": "34 SIZE BAGGY WOSTED",
      "hsn": "62034990",
      "qty": 2,
      "unit": "pcs",
      "rate_per_unit": 325,
      "discount_pct": 4.76,
      "amount": 619.06
    }
  ]
}
Notes:
- Convert invoice Date (e.g. 3-Nov-26 or 03/11/2026) to YYYY-MM-DD.
- Normalize unit to lowercase: "mtr", "kg", "yards", or "pcs" (if invoice says PCS/NOS/PIECES use "pcs"; if MTR/METERS use "mtr"; if KGS/KG use "kg"; if YDS/YARDS use "yards").`;

      const { parsed: invParsed, lastErr: invErr } = await callGeminiJson(
        invPrompt,
        mimeType,
        base64Data,
        (p) => Array.isArray(p.items) && p.items.length > 0
      );

      if (!invParsed || !Array.isArray(invParsed.items) || invParsed.items.length === 0) {
        return NextResponse.json(
          { success: false, error: invErr || 'Could not extract items from bill image.' },
          { status: invErr ? 502 : 422 }
        );
      }

      invParsed.date = normalizeDate(invParsed.date);
      return NextResponse.json({ success: true, invoice: invParsed });
    }

    const prompt = `You are an expert garment factory Cutting Format OCR reader.
Examine this Cutting Format sheet carefully and extract all header details and every filled colour/fabric row.
Note:
- Top-left box has: "S. No." (challan/lot number, e.g. 1096), "Brand" (e.g. Weekdays), "Style Name" (e.g. W.D.M. P#006), "Style Description" (e.g. Bottom Rib), "Fabric No." (e.g. 4way), "Fabric Shrinkage", "Balance Fabric Qty."
- Handwritten notes above or in the header may mention "Fabric Batch #..." and "Date: DD/MM/YY" (e.g. 21/11/26).
- Table columns: "S. No", "Style / Fabric No" (Colour name e.g. Black, M. Gray, L. Gray, N. Blue, D. Gray, Olive), "Width", "Roll No", "Size Ratio" columns (18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48), "Total Cut Qty.", "Avg.".
- Bottom signatures: "Signature Cutting Master", "Signature Line Incharge", "Signature of HOD", and "Total" (e.g. 366 pcs).
- Only include non-empty size columns in each row's "sizes" object (ignore blank/dash/x cells).

Return ONLY a single JSON object (no markdown) with this exact structure:
{
  "challan_no": "1096",
  "date": "2026-11-21",
  "brand": "Weekdays",
  "style_name": "W.D.M. P#006",
  "style_description": "Bottom Rib",
  "fabric_no": "4way",
  "fabric_batch": "#006 + #007",
  "fabric_shrinkage": "",
  "balance_fabric_qty": "",
  "cutting_master": "",
  "line_incharge": "",
  "hod": "",
  "rows": [
    {
      "colour": "Black",
      "width": "",
      "roll_no": "",
      "sizes": { "38": 22, "40": 22, "44": 22 },
      "total_cut_qty": 66,
      "avg": ""
    }
  ],
  "grand_total": 366
}`;

    const { parsed, lastErr } = await callGeminiJson(
      prompt,
      mimeType,
      base64Data,
      (p) => Array.isArray(p.rows) && p.rows.length > 0
    );

    if (!parsed || !Array.isArray(parsed.rows) || parsed.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: lastErr || 'Could not extract Cutting Format rows from image. Ensure photo is clear and well-lit.',
        },
        { status: lastErr ? 502 : 422 }
      );
    }

    // Look up Product Master rate if matching style exists
    const customProducts = await readStore<any[]>('jobwork:products', 'custom_products.json', []).catch(() => []);
    const styleName = String(parsed.style_name || parsed.style_code || 'STYLE').trim();
    const matchedProd = customProducts.find(
      (p: any) => String(p.code || '').trim().toUpperCase() === styleName.toUpperCase()
    );
    const defaultRate = Number(matchedProd?.job_work_rate) || 0;

    const challanNum = Number(String(parsed.challan_no || '').replace(/\D/g, '')) || 1;
    const normDate = normalizeDate(parsed.date);

    const enrichedRows = parsed.rows.map((r: any, idx: number) => {
      const sizesObj: Record<string, number> = {};
      if (r.sizes && typeof r.sizes === 'object') {
        Object.entries(r.sizes).forEach(([sz, qty]) => {
          const n = Number(qty) || 0;
          if (n > 0) sizesObj[String(sz).trim()] = n;
        });
      }
      const computedSum = Object.values(sizesObj).reduce((s, v) => s + v, 0);
      const totalCutQty = Number(r.total_cut_qty) || computedSum;
      const sizeLabels = Object.keys(sizesObj);

      return {
        temp_id: `cf-${idx + 1}-${Date.now()}`,
        lot_no: challanNum,
        challan_no: challanNum,
        date: normDate,
        brand: String(parsed.brand || '').trim(),
        code: styleName,
        style_description: String(parsed.style_description || '').trim(),
        fabric_no: String(parsed.fabric_no || '').trim(),
        fabric_batch: String(parsed.fabric_batch || '').trim(),
        fabric_shrinkage: String(parsed.fabric_shrinkage || '').trim(),
        balance_fabric_qty: String(parsed.balance_fabric_qty || '').trim(),
        master: String(parsed.cutting_master || 'CUTTING MASTER').trim().toUpperCase(),
        line_incharge: String(parsed.line_incharge || '').trim(),
        hod: String(parsed.hod || '').trim(),
        factory: String(parsed.brand || 'MAIN').trim().toUpperCase(),
        colour: String(r.colour || 'MIX').trim(),
        width: String(r.width || '').trim(),
        roll_no: String(r.roll_no || '').trim(),
        size_ratio: sizesObj,
        size: sizeLabels.length > 0 ? sizeLabels.join(' / ') : 'MIX',
        avg: String(r.avg || '').trim(),
        weight: 0,
        pieces: totalCutQty,
        given_qty: totalCutQty,
        received_qty: 0,
        worker_name: String(parsed.line_incharge || 'UNASSIGNED').trim().toUpperCase(),
        stitching_rate: defaultRate,
        wage_earned: totalCutQty * defaultRate,
        status: 'cutting',
        split_part: `${idx + 1}/${parsed.rows.length}`,
        is_split: false,
      };
    });

    const sheetMeta = {
      challan_no: String(parsed.challan_no || challanNum),
      date: normDate,
      brand: String(parsed.brand || ''),
      style_name: styleName,
      style_description: String(parsed.style_description || ''),
      fabric_no: String(parsed.fabric_no || ''),
      fabric_batch: String(parsed.fabric_batch || ''),
      fabric_shrinkage: String(parsed.fabric_shrinkage || ''),
      balance_fabric_qty: String(parsed.balance_fabric_qty || ''),
      cutting_master: String(parsed.cutting_master || ''),
      line_incharge: String(parsed.line_incharge || ''),
      hod: String(parsed.hod || ''),
      grand_total: Number(parsed.grand_total) || enrichedRows.reduce((s: number, r: any) => s + r.pieces, 0),
    };

    return NextResponse.json({
      success: true,
      sheet_meta: sheetMeta,
      data: enrichedRows,
      summary: {
        total_rows: enrichedRows.length,
        total_pieces: enrichedRows.reduce((a: number, b: any) => a + b.pieces, 0),
        total_weight: '0.000',
        total_wages: enrichedRows.reduce((a: number, b: any) => a + b.wage_earned, 0),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
