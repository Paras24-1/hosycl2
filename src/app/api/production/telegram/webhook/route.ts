import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const prodDir = path.join(process.cwd(), 'src/data/production');

function getData(fileName: string, defaultVal: any = []) {
  const p = path.join(prodDir, fileName);
  if (!fs.existsSync(p)) return defaultVal;
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

export async function POST(req: Request) {
  try {
    const update = await req.json();

    // Check if this is a message update from Telegram
    const message = update.message || update.edited_message;
    if (!message || !message.text) {
      return NextResponse.json({ ok: true, note: 'No text message' });
    }

    const chatId = message.chat.id;
    const userText = message.text.trim();
    const q = userText.toLowerCase();

    // Load data
    const workers = getData('workers.json');
    const lots = getData('lots.json');
    const payments = getData('payments.json');
    const settings = getData('settings.json', {});

    let reply = '';

    // Command handling: /start or /help
    if (q === '/start' || q === '/help') {
      reply = `👋 *LineStitch Factory - Factory Operations Assistant*\n\n` +
        `I am your production & labour accounting bot. You can ask me questions in plain English or Hindi:\n\n` +
        `💬 *Try asking:*\n` +
        `• _"How much do I owe Sotam this month?"_\n` +
        `• _"How much do I owe Umesh?"_\n` +
        `• _"Who stitched Lot 6?"_\n` +
        `• _"Show pending wages"_\n` +
        `• _"Total pieces produced"_\n` +
        `• _"Lot 2 details"_`;
    } else {
      // 1. Worker wage query (e.g. "how much do i owe sotam", "sotam wage", "umesh payment")
      const matchedWorker = workers.find((w: any) => 
        q.includes(w.name.toLowerCase()) || 
        (w.hindi_name && q.includes(w.hindi_name.toLowerCase()))
      );

      if (matchedWorker) {
        const workerLots = lots.filter((l: any) => 
          l.worker_id === matchedWorker.id || l.worker_name?.toUpperCase() === matchedWorker.name?.toUpperCase()
        );
        
        const totalPieces = workerLots.reduce((acc: number, l: any) => acc + (Number(l.pieces) || 0), 0);
        const grossEarned = workerLots.reduce((acc: number, l: any) => acc + (Number(l.wage_earned) || 0), 0);
        
        const workerPayments = payments.filter((p: any) => 
          p.worker_id === matchedWorker.id || p.worker_name === matchedWorker.name
        );
        const totalPaid = workerPayments.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
        const pendingBalance = grossEarned - totalPaid;

        reply = `🧵 *Worker Wage Statement for ${matchedWorker.name} (${matchedWorker.hindi_name || ''})*\n\n` +
          `• *Total Pieces Stitched:* ${totalPieces} pcs across ${workerLots.length} lots\n` +
          `• *Gross Wages Earned:* ₹${grossEarned.toLocaleString('en-IN')}\n` +
          `• *Advances / Paid:* ₹${totalPaid.toLocaleString('en-IN')}\n` +
          `• *Net Pending Balance Owed:* *₹${pendingBalance.toLocaleString('en-IN')}*\n\n` +
          `*Lots breakdown:*\n` +
          workerLots.map((l: any) => `• Lot #${l.lot_no}: ${l.pieces} pcs (${l.code}, ${l.colour}) @ ₹${l.stitching_rate}/pc = ₹${l.wage_earned}`).join('\n');
      } else if (q.includes('pending') || q.includes('owe') || q.includes('wages') || q.includes('labour')) {
        let breakdown: any[] = [];
        let totalPending = 0;

        workers.forEach((w: any) => {
          const workerLots = lots.filter((l: any) => 
            l.worker_id === w.id || l.worker_name?.toUpperCase() === w.name?.toUpperCase()
          );
          const gross = workerLots.reduce((acc: number, l: any) => acc + (Number(l.wage_earned) || 0), 0);
          const paid = payments
            .filter((p: any) => p.worker_id === w.id || p.worker_name === w.name)
            .reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
          const pending = gross - paid;
          if (pending > 0) {
            totalPending += pending;
            breakdown.push({ name: w.name, pieces: workerLots.reduce((a: number, b: any) => a + b.pieces, 0), pending });
          }
        });

        breakdown.sort((a, b) => b.pending - a.pending);

        reply = `💰 *Factory Pending Labour Wage Summary*\n\n` +
          `*Total Pending Labour Liability:* ₹${totalPending.toLocaleString('en-IN')}\n\n` +
          `*Worker Breakdown:*\n` +
          breakdown.map((b, i) => `${i + 1}. *${b.name}:* ₹${b.pending.toLocaleString('en-IN')} (${b.pieces} pcs)`).join('\n');
      } else {
        // Specific Lot query (e.g. "who stitched lot 6", "lot 2 details")
        const lotMatch = q.match(/lot\s*(?:no\.?|#)?\s*(\d+)/i);
        if (lotMatch) {
          const lotNum = parseInt(lotMatch[1]);
          const found = lots.find((l: any) => l.lot_no === lotNum);
          if (found) {
            reply = `📦 *Lot #${found.lot_no} Production Record*\n\n` +
              `• *Date:* ${found.date}\n` +
              `• *Design Code:* ${found.code} (Size: ${found.size})\n` +
              `• *Fabric Roll Weight:* ${found.weight} kg\n` +
              `• *Pieces Cut/Stitched:* ${found.pieces} pcs (${found.colour})\n` +
              `• *Stitched By Worker:* *${found.worker_name}*\n` +
              `• *Challan No:* ${found.challan_no || 42}\n` +
              `• *Stitching Rate:* ₹${found.stitching_rate}/pc\n` +
              `• *Labour Wage Earned:* ₹${found.wage_earned}\n` +
              `• *Cutting Master:* ${found.master} (${found.factory} unit)`;
          }
        }
      }

      // Default fallback
      if (!reply) {
        const totalLots = lots.length;
        const totalPcs = lots.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0);
        const totalWeight = lots.reduce((a: number, b: any) => a + (Number(b.weight) || 0), 0);
        const totalWages = lots.reduce((a: number, b: any) => a + (Number(b.wage_earned) || 0), 0);

        reply = `🏭 *LineStitch Factory Production Status*\n\n` +
          `• *Total Lots Recorded:* ${totalLots}\n` +
          `• *Total Finished Production:* ${totalPcs.toLocaleString('en-IN')} pcs\n` +
          `• *Total Fabric Processed:* ${totalWeight.toFixed(2)} kg\n` +
          `• *Total Labour Earnings:* ₹${totalWages.toLocaleString('en-IN')}\n\n` +
          `_Tip: Ask "How much do I owe Sotam this month?", "Pending wages", or "Who stitched Lot 6?"_`;
      }
    }

    // If bot token is configured, send the response via Telegram Bot API
    const botToken = settings.telegram_bot_token || process.env.TELEGRAM_BOT_TOKEN;
    if (botToken) {
      try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: reply,
            parse_mode: 'Markdown'
          })
        });
      } catch (err) {
        console.error('Failed to send Telegram message:', err);
      }
    }

    return NextResponse.json({ ok: true, reply });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
