import { NextResponse } from 'next/server';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

function extractJsonObject(text: string): any {
  if (!text) return null;
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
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

export async function POST(req: Request) {
  try {
    const { image, sheetType, knownOperations, knownWorkers } = await req.json();
    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' },
        { status: 500 }
      );
    }
    if (!image) {
      return NextResponse.json({ success: false, error: 'No image provided' }, { status: 400 });
    }

    const base64Data = image.includes(',') ? image.split(',')[1] : image;
    const mimeMatch = image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    const prompt =
      sheetType === 'cutting'
        ? `You are an expert garment factory Cutting Format OCR reader. Extract the exact structured data from this Cutting Format sheet as a single JSON object (no markdown):
{
  "challan_no": "string",
  "date": "string",
  "brand": "string",
  "style_name": "string",
  "style_description": "string",
  "fabric_no": "string",
  "fabric_batch": "string",
  "fabric_shrinkage": "string",
  "balance_fabric_qty": "string",
  "cutting_master": "string",
  "line_incharge": "string",
  "hod": "string",
  "rows": [
    {
      "colour": "string",
      "width": "string",
      "roll_no": "string",
      "sizes": { "38": 22, "40": 22, "44": 22 },
      "total_cut_qty": 66,
      "avg": ""
    }
  ],
  "grand_total": 366
}`
        : `You are an expert garment factory Operation-Wise Piece-Rate & Operator Sheet OCR reader.
Note: the sheet may be rotated 90 degrees. There can be up to 4 operator name + qty column pairs per operation row (left to right before the Operation and Rate columns).
STRICT RULES:
- Read ONLY what is actually handwritten/printed on the sheet. NEVER invent or guess random operator names or operations.
- If a cell is blank, crossed out, or has only "X" / "-", skip it.
- Include ALL operator allocations from every filled column for each operation row (use the active/final uncrossed name and qty when a name is struck through).
${Array.isArray(knownOperations) && knownOperations.length > 0 ? `- Prefer exact spelling from this dashboard Operations list when it clearly matches the printed operation:\n  ${knownOperations.join(' | ')}\n` : ''}${Array.isArray(knownWorkers) && knownWorkers.length > 0 ? `- Prefer exact spelling from this dashboard Employees/Tailors list when it clearly matches the handwritten name:\n  ${knownWorkers.join(' | ')}\n  If a handwritten name does NOT clearly match any name in that list, return the exact handwritten name as written (do NOT substitute a random name from the list).\n` : ''}
Extract the exact structured data as a single JSON object (no markdown):
{
  "challan_no": "string",
  "qty": 366,
  "date": "string",
  "style_code": "string",
  "operations": [
    {
      "op_name": "OVERLOCK FRONT POCKET",
      "rate": 1.2,
      "allocations": [
        { "operator_name": "Supriya", "qty": 166 },
        { "operator_name": "Urmila", "qty": 134 },
        { "operator_name": "Laxmi", "qty": 66 }
      ]
    }
  ]
}`;

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let geminiRes: Response | null = null;
    let geminiJson: any = null;
    let lastErr = '';

    for (const model of models) {
      try {
        const generationConfig: Record<string, any> = {
          response_mime_type: 'application/json',
          temperature: 0,
        };
        if (model === 'gemini-2.5-flash') {
          generationConfig.thinkingConfig = { thinkingBudget: 0 };
        }
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(22000),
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
        geminiJson = await geminiRes.json();
        if (geminiRes.ok) break;
        lastErr = geminiJson?.error?.message || `Gemini API error (${geminiRes.status})`;
      } catch (err: any) {
        lastErr = err?.name === 'TimeoutError' ? `${model} timed out` : (err?.message || 'Gemini request failed');
      }
    }

    if (!geminiRes?.ok) {
      return NextResponse.json(
        {
          success: false,
          error: lastErr || `Gemini API error (${geminiRes?.status || 502})`,
        },
        { status: geminiRes?.status || 502 }
      );
    }

    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      return NextResponse.json(
        { success: false, error: 'Could not parse sheet JSON from AI response', raw: rawText },
        { status: 422 }
      );
    }

    return NextResponse.json({ success: true, data: parsed });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
