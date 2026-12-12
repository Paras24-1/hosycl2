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
    const { image, sheetType } = await req.json();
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
        : `You are an expert garment factory Operation-Wise Piece-Rate & Operator Sheet OCR reader. Note: the sheet may be rotated 90 degrees. Extract the exact structured data as a single JSON object (no markdown):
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
        { "operator_name": "Urmila", "qty": 116 }
      ]
    }
  ]
}`;

    const models = ['gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];
    let geminiRes: Response | null = null;
    let geminiJson: any = null;

    for (const model of models) {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: base64Data } },
                ],
              },
            ],
            generationConfig: {
              response_mime_type: 'application/json',
            },
          }),
        }
      );
      geminiJson = await geminiRes.json();
      if (geminiRes.ok) break;
    }

    if (!geminiRes?.ok) {
      return NextResponse.json(
        {
          success: false,
          error: geminiJson?.error?.message || `Gemini API error (${geminiRes?.status})`,
        },
        { status: geminiRes?.status || 500 }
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
