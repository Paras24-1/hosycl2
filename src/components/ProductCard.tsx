'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { COMPANY_INFO } from '@/data/company';
import { 
  MessageSquare, 
  ShoppingBag, 
  Check, 
  ChevronRight,
  Eye,
  Tag
} from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  
  // Default to first size and its exact rate
  const initialSizeObj = product.size_rates && product.size_rates.length > 0 
    ? product.size_rates[0] 
    : { size: product.sizes[0] || 'Standard', price: product.min_price };
    
  const [selectedSizeObj, setSelectedSizeObj] = useState(initialSizeObj);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product.id,
      title: product.title,
      image: product.featured_image,
      gsm: product.gsm,
      selectedSize: selectedSizeObj.size,
      price: selectedSizeObj.price,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const whatsappMessage = `Hello LineStitch Factory! I am viewing "${product.title}" on your digital showroom.
• Size: ${selectedSizeObj.size}
• Exact Wholesale Rate: ₹${selectedSizeObj.price} / pc
• GSM / Spec: ${product.gsm}
• Catalogue Page: ${product.catalog_page || 1} (${product.catalog_source || '2026/27 Catalog'})
Please confirm ready stock and booking details for my shop.`;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between card-hover-effect">
      {/* Top Image Container */}
      <Link href={`/product/${product.id}`} className="relative block aspect-[4/5] bg-slate-100 overflow-hidden">
        <img
          src={product.featured_image}
          alt={product.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* GSM & Category Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
          <span className="bg-slate-900/90 text-amber-300 backdrop-blur-md text-[11px] font-black px-2.5 py-0.5 rounded-md shadow-xs border border-slate-700">
            {product.gsm}
          </span>
          {product.artNo && (
            <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded shadow-xs uppercase tracking-wider">
              Art: {product.artNo}
            </span>
          )}
        </div>

        {/* Page / Source Badge */}
        {product.catalog_page && (
          <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
            <span>Page {product.catalog_page}</span>
          </div>
        )}
      </Link>

      {/* Content Area */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Fabric Type */}
          <div className="flex justify-between items-center text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
            <span className="text-amber-600 truncate">{product.fabric}</span>
            <span className="text-slate-500 uppercase">{product.category_slug}</span>
          </div>

          {/* Product Title */}
          <Link href={`/product/${product.id}`}>
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-amber-600 transition line-clamp-2">
              {product.title}
            </h3>
          </Link>

          {/* EXACT Rate Display */}
          <div className="mt-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-baseline justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">
                Wholesale Rate ({selectedSizeObj.size}):
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xl font-black text-slate-950">
                  ₹{selectedSizeObj.price}
                </span>
                <span className="text-xs font-semibold text-slate-500">/ piece</span>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              Exact PDF Rate
            </span>
          </div>

          {/* Size Selectors with Live Rates */}
          {product.size_rates && product.size_rates.length > 1 && (
            <div className="mt-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Select Size:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {product.size_rates.map((sr) => (
                  <button
                    key={sr.size}
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedSizeObj(sr);
                    }}
                    className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border transition ${
                      selectedSizeObj.size === sr.size
                        ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <span>{sr.size}</span>
                    <span className="ml-1 opacity-80 text-[10px]">₹{sr.price}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
          {/* Direct WhatsApp Order with Exact Rate */}
          <a
            href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-2 rounded-xl text-xs transition shadow-xs"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Order</span>
          </a>

          {/* Quick Add to Quote Basket */}
          <button
            onClick={handleQuickAdd}
            className={`flex items-center justify-center space-x-1 font-extrabold py-2.5 px-2 rounded-xl text-xs transition shadow-xs ${
              added
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                <span>+ Quote</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
