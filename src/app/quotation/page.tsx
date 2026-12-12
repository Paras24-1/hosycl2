'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { COMPANY_INFO } from '@/data/company';
import { 
  ShoppingBag, 
  Trash2, 
  ArrowRight, 
  MessageSquare, 
  CheckCircle2, 
  Package, 
  Truck, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

export default function QuotationPage() {
  const { items, updateQuantity, removeItem, clearCart, totalItems, totalEstimatedValue } = useCart();

  const [buyerName, setBuyerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [refNumber, setRefNumber] = useState('');

  const moqDiff = COMPANY_INFO.moq - totalEstimatedValue;
  const isMoqMet = totalEstimatedValue >= COMPANY_INFO.moq;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      alert('Please enter your mobile phone number.');
      return;
    }

    const generatedRef = `DSB-QT-${Math.floor(100000 + Math.random() * 900000)}`;
    setRefNumber(generatedRef);

    // Save to local admin CRM storage
    try {
      const existing = JSON.parse(localStorage.getItem('dsb_enquiries') || '[]');
      const newEnquiry = {
        id: generatedRef,
        date: new Date().toISOString(),
        buyerName: buyerName || 'Direct Buyer',
        businessName: businessName || 'Retail Shop',
        phone,
        city: city || 'Unspecified',
        items,
        totalEstimatedValue,
        notes,
        status: 'New',
        source: 'Website Quotation Basket',
      };
      localStorage.setItem('dsb_enquiries', JSON.stringify([newEnquiry, ...existing]));
    } catch (e) {
      console.error('Failed to store enquiry', e);
    }

    // Format WhatsApp message
    let lines = items.map((item, idx) => 
      `${idx + 1}. ${item.title} (${item.gsm})\n   Size: ${item.selectedSize} | Qty: ${item.quantity} pcs @ ₹${item.price}/pc = ₹${item.price * item.quantity}`
    ).join('\n');

    const whatsappMessage = `*WHOLESALE QUOTATION ENQUIRY [${generatedRef}]*
*LineStitch Factory — Ludhiana*

*Buyer Details:*
• Name: ${buyerName || 'Not specified'}
• Shop/Firm: ${businessName || 'Not specified'}
• Mobile: ${phone}
• City/State: ${city || 'Not specified'}

*Selected Items:*
${lines}

*Summary:*
• Total Pieces: ${totalItems} pcs
• Estimated Amount: ₹${totalEstimatedValue.toLocaleString('en-IN')}
• Notes: ${notes || 'None'}

Please confirm ready stock, color sets, and dispatch timeframe.`;

    const waUrl = `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(waUrl, '_blank');
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="bg-amber-100 text-amber-900 font-mono text-xs px-3 py-1 rounded-full font-bold">
            Ref: {refNumber}
          </span>
          <h2 className="text-3xl font-black text-slate-900 mt-2">
            Quotation Submitted Successfully!
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your quotation details have been dispatched to the LineStitch Factory sales desk via WhatsApp. Our team will verify ready stock and share the proforma invoice promptly.
          </p>
        </div>

        <div className="pt-4 flex justify-center gap-3">
          <button
            onClick={() => {
              clearCart();
              setSubmitted(false);
            }}
            className="px-6 py-3 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
          >
            Start New Quotation
          </button>
          <Link
            href="/catalog"
            className="px-6 py-3 bg-amber-500 text-slate-950 rounded-xl text-xs font-bold hover:bg-amber-400 transition"
          >
            Continue Browsing Catalog
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Your Quotation Basket is Empty</h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          Explore our confirmed 2026/27 winterwear collections and add your desired items to submit a consolidated wholesale quotation.
        </p>
        <div className="pt-2">
          <Link
            href="/catalog"
            className="inline-flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-xl transition"
          >
            <span>Explore 2026/27 Catalog</span>
            <ArrowRight className="w-4 h-4 ml-1 text-amber-400" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Consolidated Wholesale Quotation Basket
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Review your selected styles, adjust quantities, and submit your consolidated wholesale inquiry directly to our sales office.
        </p>
      </div>

      {/* MOQ Status Banner */}
      <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
        isMoqMet 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}>
        <div className="flex items-center space-x-3 text-xs sm:text-sm font-semibold">
          {isMoqMet ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          )}
          <div>
            <strong>Wholesale MOQ: ₹30,000</strong>
            <p className="text-xs opacity-90 mt-0.5">
              {isMoqMet
                ? 'Your order qualifies for full wholesale transport dispatch and free packing.'
                : `Add approximately ₹${moqDiff.toLocaleString('en-IN')} more to satisfy the standard ₹30,000 wholesale parcel limit.`}
            </p>
          </div>
        </div>
        <Link
          href="/catalog"
          className="text-xs font-bold underline whitespace-nowrap"
        >
          Add More Items
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Items List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center text-xs font-bold text-slate-500 px-1">
            <span>{items.length} Selected Catalog Styles</span>
            <button
              onClick={clearCart}
              className="text-red-500 hover:text-red-700 underline text-xs"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.selectedSize}`}
                className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-16 h-20 object-cover rounded-xl bg-slate-100 flex-shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-black uppercase text-amber-600">
                    {item.gsm}
                  </span>
                  <h4 className="font-extrabold text-slate-900 text-sm truncate">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                    <span className="bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-800">
                      Size: {item.selectedSize}
                    </span>
                    <span>•</span>
                    <span className="font-bold text-slate-900">₹{item.price} / pc</span>
                  </div>
                </div>

                {/* Quantity Controls */}
                <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                  <button
                    onClick={() => updateQuantity(item.productId, item.selectedSize, item.quantity - 1)}
                    className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 font-bold text-xs"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-xs font-extrabold text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.selectedSize, item.quantity + 1)}
                    className="px-2.5 py-1 text-slate-600 hover:bg-slate-200 font-bold text-xs"
                  >
                    +
                  </button>
                </div>

                {/* Line Total */}
                <div className="text-right w-20">
                  <p className="font-black text-slate-900 text-sm">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </p>
                  <button
                    onClick={() => removeItem(item.productId, item.selectedSize)}
                    className="text-slate-400 hover:text-red-500 p-1 mt-1"
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-blue-600" />
              <span>Free Wholesale Parcel Packing Included</span>
            </p>
            <p>
              LineStitch Factory is responsible for parcel delivery up to the Ludhiana transport booking office. Destination freight payable on delivery.
            </p>
          </div>
        </div>

        {/* Right Column: Buyer Details & WhatsApp Submission */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-md space-y-6">
          <h3 className="text-lg font-black text-slate-900">
            Submit Wholesale Quotation
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Your Name
              </label>
              <input
                type="text"
                placeholder="e.g. Ramesh Kumar"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Shop / Firm / Business Name
              </label>
              <input
                type="text"
                placeholder="e.g. Kumar Garments & Hosiery"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="10-digit mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  City / State
                </label>
                <input
                  type="text"
                  placeholder="e.g. Delhi / Kanpur"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Special Customisation or Packing Notes
              </label>
              <textarea
                rows={2}
                placeholder="Preferred transport name, color preferences, etc."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              ></textarea>
            </div>

            {/* Total Box */}
            <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Total Pieces:</span>
                <span className="font-bold text-slate-900">{totalItems} pcs</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Wholesale Parcel Packing:</span>
                <span className="font-bold text-emerald-600">FREE</span>
              </div>
              <div className="flex justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-100">
                <span>Estimated Value:</span>
                <span>₹{totalEstimatedValue.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-4 rounded-xl shadow-lg transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Submit & Send to WhatsApp</span>
            </button>
            <p className="text-[11px] text-slate-400 text-center">
              A prefilled quotation will automatically open on WhatsApp with your selected line items.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
