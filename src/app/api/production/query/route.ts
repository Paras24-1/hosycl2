import { NextResponse } from 'next/server';
import { readStore } from '@/lib/storage';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawQuery = body.query || body.question || '';
    const q = rawQuery.toLowerCase().trim();

    const [workers, lots, payments, salesData] = await Promise.all([
      readStore<any[]>('jobwork:workers', 'workers.json', []),
      readStore<any[]>('jobwork:lots', 'lots.json', []),
      readStore<any[]>('jobwork:payments', 'payments.json', []),
      readStore<any>('jobwork:sales', 'sales_dispatch.json', {
        orders: [],
        challans: [],
        parties: [],
        accounting_ledger: [],
      }),
    ]);

    const sendReply = (reply: string, extra: Record<string, any> = {}) =>
      NextResponse.json({ success: true, response: reply, reply, ...extra });

    // ── 1. Specific Job-Work Contractor Query ──────────────────────────────
    const matchedWorker = workers.find(
      (w: any) =>
        (w.name && q.includes(w.name.toLowerCase())) ||
        (w.name && q.includes(w.name.split(' ')[0].toLowerCase())) ||
        (w.hindi_name && q.includes(w.hindi_name.toLowerCase()))
    );

    if (matchedWorker) {
      const workerLots = lots.filter(
        (l: any) =>
          l.worker_id === matchedWorker.id ||
          l.worker_name?.toUpperCase() === matchedWorker.name?.toUpperCase()
      );
      const totalGiven = workerLots.reduce((acc: number, l: any) => acc + (Number(l.given_qty ?? l.pieces) || 0), 0);
      const totalReceived = workerLots.reduce((acc: number, l: any) => acc + (Number(l.received_qty ?? l.pieces) || 0), 0);
      const totalPendingPcs = Math.max(0, totalGiven - totalReceived);
      const grossEarned = workerLots.reduce((acc: number, l: any) => acc + (Number(l.wage_earned) || 0), 0);
      const workerPayments = payments.filter(
        (p: any) => p.worker_id === matchedWorker.id || p.worker_name === matchedWorker.name
      );
      const totalPaid = workerPayments.reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
      const pendingBalance = grossEarned - totalPaid;

      const lotLines = workerLots
        .slice(0, 8)
        .map((l: any) => {
          const g = Number(l.given_qty ?? l.pieces) || 0;
          const r = Number(l.received_qty ?? l.pieces) || 0;
          const p = Math.max(0, g - r);
          return `• Lot #${l.lot_no} (${l.code}) — Given: ${g} | Recd: ${r} | Pending: ${p} pcs | Payable: ₹${l.wage_earned}`;
        })
        .join('\n');

      const reply =
        `🏭 Job-Work Contractor: ${matchedWorker.name} (${matchedWorker.hindi_name || matchedWorker.role})\n\n` +
        `• Pieces Given: ${totalGiven.toLocaleString('en-IN')} pcs (${workerLots.length} lots)\n` +
        `• Pieces Received Back: ${totalReceived.toLocaleString('en-IN')} pcs\n` +
        `• Pending with Contractor: ${totalPendingPcs.toLocaleString('en-IN')} pcs\n` +
        `• Gross Payable (on Received): ₹${grossEarned.toLocaleString('en-IN')}\n` +
        `• Paid / Advances: ₹${totalPaid.toLocaleString('en-IN')}\n` +
        `• Net Payment Due: ₹${pendingBalance.toLocaleString('en-IN')}\n\n` +
        (workerLots.length > 0 ? `Lots Breakdown:\n${lotLines}` : 'No lots issued yet.');

      return sendReply(reply, { worker: matchedWorker, balance: pendingBalance, pendingPcs: totalPendingPcs });
    }

    // ── 2. Specific Wholesale Party Query (Dispatch & Accounts) ─────────────
    const matchedParty = (salesData.parties || []).find(
      (p: any) => p.name && q.includes(p.name.toLowerCase())
    );

    if (matchedParty) {
      const partyOrders = (salesData.orders || []).filter(
        (o: any) => o.party_name?.toLowerCase() === matchedParty.name.toLowerCase()
      );
      const partyChallans = (salesData.challans || []).filter(
        (c: any) => c.party_name?.toLowerCase() === matchedParty.name.toLowerCase()
      );
      const partyTxns = (salesData.accounting_ledger || []).filter(
        (t: any) => t.party_name?.toLowerCase() === matchedParty.name.toLowerCase()
      );
      const totalDispatched = partyTxns.reduce((s: number, t: any) => s + (Number(t.debit) || 0), 0);
      const totalReceived = partyTxns.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);
      const balanceDue = Math.max(0, totalDispatched - totalReceived);
      const totalOrdered = partyOrders.reduce((s: number, o: any) => s + (Number(o.total_amount) || 0), 0);
      const pendingDispatchValue = Math.max(0, totalOrdered - totalDispatched);

      const reply =
        `📒 Party Account: ${matchedParty.name} (${matchedParty.city})\n\n` +
        `• Total Ordered Value: ₹${totalOrdered.toLocaleString('en-IN')} (${partyOrders.length} order${partyOrders.length === 1 ? '' : 's'})\n` +
        `• Dispatched via Challans: ₹${totalDispatched.toLocaleString('en-IN')} (${partyChallans.length} bags)\n` +
        `• Pending to Dispatch: ₹${pendingDispatchValue.toLocaleString('en-IN')}\n` +
        `• Payments Received: ₹${totalReceived.toLocaleString('en-IN')}\n` +
        `• Net Balance Receivable: ₹${balanceDue.toLocaleString('en-IN')}\n` +
        `• Transport: ${matchedParty.transport}`;

      return sendReply(reply, { party: matchedParty, balanceDue });
    }

    // ── 3. Pending Dispatch / Wholesale Orders / Receivables Query ─────────
    if (
      q.includes('dispatch') ||
      q.includes('challan') ||
      q.includes('receivable') ||
      q.includes('party') ||
      q.includes('order') ||
      q.includes('bagging') ||
      q.includes('ledger')
    ) {
      const orders = salesData.orders || [];
      const challans = salesData.challans || [];
      const parties = salesData.parties || [];
      const ledger = salesData.accounting_ledger || [];

      const totalOrdered = orders.reduce((s: number, o: any) => s + (Number(o.total_amount) || 0), 0);
      const totalDispatched = ledger.reduce((s: number, t: any) => s + (Number(t.debit) || 0), 0);
      const totalReceived = ledger.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);
      const totalReceivable = Math.max(0, totalDispatched - totalReceived);

      const pendingOrders = orders.filter((o: any) => o.status !== 'Fully Dispatched');
      const partyLines = parties
        .map((p: any) => {
          const txns = ledger.filter((t: any) => t.party_name === p.name);
          const deb = txns.reduce((s: number, t: any) => s + (Number(t.debit) || 0), 0);
          const cr = txns.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);
          const due = Math.max(0, deb - cr);
          return `• ${p.name} (${p.city}): Dispatched ₹${deb.toLocaleString('en-IN')} | Paid ₹${cr.toLocaleString('en-IN')} | Due ₹${due.toLocaleString('en-IN')}`;
        })
        .join('\n');

      const reply =
        `📦 Dispatch & Sales Ledger Summary\n\n` +
        `• Active Wholesale Orders: ${orders.length} (₹${totalOrdered.toLocaleString('en-IN')})\n` +
        `• Pending / Partial Orders: ${pendingOrders.length}\n` +
        `• Total Dispatched: ₹${totalDispatched.toLocaleString('en-IN')} (${challans.length} Bag Challans)\n` +
        `• Payments Collected: ₹${totalReceived.toLocaleString('en-IN')}\n` +
        `• Total Balance Receivable: ₹${totalReceivable.toLocaleString('en-IN')}\n\n` +
        `Party Balances:\n${partyLines}`;

      return sendReply(reply);
    }

    // ── 4. Specific Lot Query ──────────────────────────────────────────────
    const lotMatch = q.match(/lot\s*(?:no\.?|#)?\s*(\d+)/i);
    if (lotMatch) {
      const lotNum = parseInt(lotMatch[1], 10);
      const matchedLots = lots.filter((l: any) => l.lot_no === lotNum);
      if (matchedLots.length > 0) {
        const reply = matchedLots
          .map(
            (found: any) =>
              `📦 Lot #${found.lot_no}${found.split_part ? ` (${found.split_part})` : ''}\n` +
              `• Date: ${found.date} | Status: ${(found.status || 'verified').toUpperCase()}\n` +
              `• Design Code: ${found.code} (Size: ${found.size})\n` +
              `• Weight: ${found.weight} kg | Pieces: ${found.pieces} pcs (${found.colour})\n` +
              `• Tailor: ${found.worker_name} (Challan #${found.challan_no || 42})\n` +
              `• Rate: ₹${found.stitching_rate}/pc → Wage: ₹${found.wage_earned}\n` +
              `• Master / Unit: ${found.master} (${found.factory})`
          )
          .join('\n\n');
        return sendReply(reply, { lots: matchedLots });
      }
    }

    // ── 5. Split Lots Query ────────────────────────────────────────────────
    if (q.includes('split')) {
      const splits = lots.filter((l: any) => l.split_part || l.is_split);
      if (splits.length > 0) {
        const lines = splits
          .map(
            (l: any) =>
              `• Lot #${l.lot_no} [${l.split_part || 'Split'}]: ${l.worker_name} — ${l.pieces} pcs (${l.code}) → ₹${l.wage_earned}`
          )
          .join('\n');
        return sendReply(`✂️ AI-Detected Split Lots (${splits.length} entries):\n\n${lines}`);
      }
    }

    // ── 6. Top Tailors Query ───────────────────────────────────────────────
    if (q.includes('top') || q.includes('best')) {
      const stats = workers
        .map((w: any) => {
          const wLots = lots.filter(
            (l: any) => l.worker_id === w.id || l.worker_name?.toUpperCase() === w.name?.toUpperCase()
          );
          const pcs = wLots.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0);
          const earned = wLots.reduce((a: number, b: any) => a + (Number(b.wage_earned) || 0), 0);
          return { name: w.name, hindi: w.hindi_name, pcs, earned, lots: wLots.length };
        })
        .sort((a: any, b: any) => b.pcs - a.pcs)
        .slice(0, 5);

      const lines = stats
        .map(
          (s: any, i: number) =>
            `${i + 1}. ${s.name} (${s.hindi || ''}) — ${s.pcs.toLocaleString('en-IN')} pcs across ${s.lots} lots (₹${s.earned.toLocaleString('en-IN')})`
        )
        .join('\n');
      return sendReply(`🏆 Top 5 Tailors by Production Output:\n\n${lines}`);
    }

    // ── 7. Pending Labour Wages Summary ────────────────────────────────────
    if (q.includes('pending') || q.includes('owe') || q.includes('wage') || q.includes('labour') || q.includes('hisaab')) {
      const breakdown: any[] = [];
      let totalPending = 0;

      workers.forEach((w: any) => {
        const workerLots = lots.filter(
          (l: any) => l.worker_id === w.id || l.worker_name?.toUpperCase() === w.name?.toUpperCase()
        );
        const gross = workerLots.reduce((acc: number, l: any) => acc + (Number(l.wage_earned) || 0), 0);
        const paid = payments
          .filter((p: any) => p.worker_id === w.id || p.worker_name === w.name)
          .reduce((acc: number, p: any) => acc + (Number(p.amount) || 0), 0);
        const pending = gross - paid;
        if (pending > 0) {
          totalPending += pending;
          breakdown.push({
            name: w.name,
            pieces: workerLots.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0),
            pending,
          });
        }
      });

      breakdown.sort((a, b) => b.pending - a.pending);

      const reply =
        `💰 Pending Labour Wage Summary\n\n` +
        `Total Pending Labour Liability: ₹${totalPending.toLocaleString('en-IN')}\n\n` +
        `Top Pending Tailors:\n` +
        breakdown
          .slice(0, 12)
          .map((b, i) => `${i + 1}. ${b.name}: ₹${b.pending.toLocaleString('en-IN')} (${b.pieces} pcs)`)
          .join('\n');

      return sendReply(reply, { totalPending, breakdown });
    }

    // ── 8. Status or Factory Unit Filter ───────────────────────────────────
    const statuses = ['cutting', 'stitching', 'verified', 'bagged'];
    const matchedStatus = statuses.find((s) => q.includes(s));
    const factories = ['hn', 'ch-2', 'nf'];
    const matchedFactory = factories.find((f) => q.includes(f));

    if (matchedStatus || matchedFactory) {
      const filtered = lots.filter((l: any) => {
        const okStatus = !matchedStatus || (l.status || 'verified').toLowerCase() === matchedStatus;
        const okFactory = !matchedFactory || (l.factory || '').toLowerCase() === matchedFactory;
        return okStatus && okFactory;
      });
      const pcs = filtered.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0);
      const wages = filtered.reduce((a: number, b: any) => a + (Number(b.wage_earned) || 0), 0);
      const preview = filtered
        .slice(0, 8)
        .map((l: any) => `• Lot #${l.lot_no} — ${l.worker_name} (${l.code}, ${l.pieces} pcs, ${l.factory})`)
        .join('\n');

      return sendReply(
        `📊 Filtered Production (${[matchedStatus?.toUpperCase(), matchedFactory?.toUpperCase()].filter(Boolean).join(' · ')})\n\n` +
          `• Matching Lots: ${filtered.length} (${pcs.toLocaleString('en-IN')} pcs, ₹${wages.toLocaleString('en-IN')} wages)\n\n` +
          (preview || 'No matching lots found.')
      );
    }

    // ── 9. Gemini AI Natural Language Fallback ─────────────────────────────
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && rawQuery.trim().length > 2) {
      try {
        const totalPcs = lots.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0);
        const totalWages = lots.reduce((a: number, b: any) => a + (Number(b.wage_earned) || 0), 0);
        const ledger = salesData.accounting_ledger || [];
        const totalDispatched = ledger.reduce((s: number, t: any) => s + (Number(t.debit) || 0), 0);
        const totalReceived = ledger.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);

        const contextSummary = {
          factory: 'LineStitch Factory, Ludhiana',
          production: {
            total_lots: lots.length,
            total_pieces: totalPcs,
            total_wages_earned: totalWages,
            workers_count: workers.length,
            sample_lots: lots.slice(0, 10),
          },
          dispatch_and_accounts: {
            orders_count: (salesData.orders || []).length,
            challans_count: (salesData.challans || []).length,
            total_dispatched: totalDispatched,
            total_received: totalReceived,
            total_receivable: Math.max(0, totalDispatched - totalReceived),
            parties: salesData.parties || [],
            orders: (salesData.orders || []).map((o: any) => ({
              id: o.id,
              party: o.party_name,
              amount: o.total_amount,
              qty: o.total_qty,
              status: o.status,
            })),
          },
        };

        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text:
                        `You are the production & dispatch AI assistant for LineStitch Factory (Ludhiana garment factory). ` +
                        `Answer concisely and accurately in English or Hinglish using ONLY this live JSON data:\n` +
                        `${JSON.stringify(contextSummary)}\n\nUser Question: ${rawQuery}`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (gemRes.ok) {
          const gemJson = await gemRes.json();
          const aiText = gemJson?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return sendReply(aiText.trim());
          }
        }
      } catch (e) {
        console.error('Gemini fallback error:', e);
      }
    }

    // ── 10. Default Overview ───────────────────────────────────────────────
    const totalLots = lots.length;
    const totalPcs = lots.reduce((a: number, b: any) => a + (Number(b.pieces) || 0), 0);
    const totalWeight = lots.reduce((a: number, b: any) => a + (Number(b.weight) || 0), 0);
    const totalWages = lots.reduce((a: number, b: any) => a + (Number(b.wage_earned) || 0), 0);
    const ledger = salesData.accounting_ledger || [];
    const totalDispatched = ledger.reduce((s: number, t: any) => s + (Number(t.debit) || 0), 0);
    const totalReceived = ledger.reduce((s: number, t: any) => s + (Number(t.credit) || 0), 0);

    const reply =
      `🏭 LineStitch Factory — Live Factory & Dispatch Overview\n\n` +
      `Production:\n` +
      `• ${totalLots} Cutting Lots | ${totalPcs.toLocaleString('en-IN')} pcs | ${totalWeight.toFixed(1)} kg\n` +
      `• Total Labour Wages: ₹${totalWages.toLocaleString('en-IN')}\n\n` +
      `Dispatch & Party Accounts:\n` +
      `• ${(salesData.orders || []).length} Wholesale Orders | ${(salesData.challans || []).length} Bag Challans\n` +
      `• Dispatched: ₹${totalDispatched.toLocaleString('en-IN')} | Collected: ₹${totalReceived.toLocaleString('en-IN')} | Receivable: ₹${Math.max(0, totalDispatched - totalReceived).toLocaleString('en-IN')}\n\n` +
      `Try asking:\n` +
      `• "How much do I owe Sotam?"\n` +
      `• "Gupta Traders balance"\n` +
      `• "Show pending dispatch orders"\n` +
      `• "Who stitched Lot 3258?"`;

    return sendReply(reply);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
