'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getProductById, ALL_PRODUCTS } from '@/data/products';
import { COMPANY_INFO } from '@/data/company';
import { useCart } from '@/context/CartContext';
import ProductCard from '@/components/ProductCard';
import { 
  ShieldCheck, 
  Package, 
  Truck, 
  MessageSquare, 
  ShoppingBag, 
  Check, 
  Share2, 
  ChevronRight,
  Layers,
  Sparkles,
  Tag
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params?.id as string;
  const product = getProductById(productId);

  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState<string>(product?.featured_image || '');
  
  const initialSizeObj = product?.size_rates && product.size_rates.length > 0 
    ? product.size_rates[0] 
    : { size: product?.sizes[0] || 'Standard', price: product?.min_price || 0 };

  const [selectedSizeObj, setSelectedSizeObj] = useState(initialSizeObj);
  const [quantity, setQuantity] = useState<number>(1);
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-black text-slate-800">Product Not Found</h2>
        <p className="text-sm text-slate-500">The requested catalog item does not exist or has been moved.</p>
        <Link href="/catalog" className="inline-block px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const relatedProducts = ALL_PRODUCTS
    .filter((p) => p.category_slug === product.category_slug && p.id !== product.id)
    .slice(0, 4);

  const handleAddToCart = () => {
    addItem({
      productId: product.id,
      title: product.title,
      image: product.featured_image,
      gsm: product.gsm,
      selectedSize: selectedSizeObj.size,
      price: selectedSizeObj.price,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.title,
        text: `Check out ${product.title} (Wholesale: ₹${selectedSizeObj.price} / pc) from LineStitch Factory:`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const whatsappMessage = `Hello LineStitch Factory! I want to book wholesale stock for "${product.title}".
• Selected Size: ${selectedSizeObj.size}
• Exact Wholesale Rate: ₹${selectedSizeObj.price} / piece
• Order Quantity: ${quantity} pcs (Est: ₹${(selectedSizeObj.price * quantity).toLocaleString('en-IN')})
• Fabric / GSM: ${product.gsm} (${product.fabric})
• Catalogue Page: ${product.catalog_page || 1} (${product.catalog_source || '2026/27 Catalog'})
• URL: ${typeof window !== 'undefined' ? window.location.href : ''}
Please confirm color breakdown and parcel dispatch timeframe.`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      {/* Breadcrumbs */}
      <div className="flex items-center text-xs text-slate-500 font-semibold space-x-2">
        <Link href="/" className="hover:text-slate-900">Showroom</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <Link href={`/catalog?cat=${product.category_slug}`} className="hover:text-slate-900 capitalize">
          {product.category}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-bold truncate max-w-xs">{product.title}</span>
      </div>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left Column: Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-slate-100 border border-slate-200 shadow-md">
            <img
              src={selectedImage || product.featured_image}
              alt={product.title}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              <span className="bg-slate-900/90 text-amber-300 backdrop-blur-md text-xs font-black px-3 py-1 rounded-lg border border-slate-700">
                {product.gsm}
              </span>
              {product.artNo && (
                <span className="bg-amber-500 text-slate-950 text-xs font-black px-3 py-1 rounded-lg shadow-sm">
                  Art No: {product.artNo}
                </span>
              )}
            </div>
            {product.catalog_page && (
              <div className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-lg">
                Catalogue Page {product.catalog_page}
              </div>
            )}
          </div>

          {/* Thumbnails Strip */}
          {product.gallery.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`relative flex-shrink-0 w-16 sm:w-20 aspect-[4/5] rounded-xl overflow-hidden border-2 transition ${
                    (selectedImage || product.featured_image) === img
                      ? 'border-amber-500 ring-2 ring-amber-500/20'
                      : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Specifications & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                {product.category}
              </span>
              {product.catalog_source && (
                <span className="text-[11px] text-slate-500 font-semibold">
                  Source: {product.catalog_source}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight mt-3">
              {product.title}
            </h1>
            <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">
              Fabric: {product.fabric}
            </p>
          </div>

          {/* Pricing Highlight Box with EXACT RATE */}
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-amber-900 uppercase">
                Exact Wholesale Rate ({selectedSizeObj.size}):
              </span>
              <div className="text-4xl font-black text-slate-900 mt-0.5">
                ₹{selectedSizeObj.price}
                <span className="text-xs font-semibold text-slate-500 ml-1.5">/ piece</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded">
                Direct Mill Rate
              </span>
              <p className="text-[11px] text-slate-500 mt-1 font-medium">Free wholesale parcel packing</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-600 leading-relaxed">
            {product.description}
          </p>

          {/* Exact Rate Breakdown Table */}
          {product.size_rates && product.size_rates.length > 0 && (
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="bg-slate-900 text-amber-300 px-4 py-2.5 text-xs font-black uppercase tracking-wider flex justify-between">
                <span>Size</span>
                <span>Exact Wholesale Rate</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                {product.size_rates.map((sr) => (
                  <div 
                    key={sr.size} 
                    onClick={() => setSelectedSizeObj(sr)}
                    className={`px-4 py-2.5 flex justify-between items-center cursor-pointer transition ${
                      selectedSizeObj.size === sr.size ? 'bg-amber-100/60 font-bold' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full border ${
                        selectedSizeObj.size === sr.size ? 'bg-amber-500 border-amber-600' : 'bg-white border-slate-300'
                      }`}></span>
                      <span>Size {sr.size}</span>
                    </span>
                    <span className="font-black text-slate-900 text-sm">₹{sr.price} / pc</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector Buttons */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              Select Size for Booking / Quotation:
            </label>
            <div className="flex flex-wrap gap-2">
              {product.size_rates.map((sr) => (
                <button
                  key={sr.size}
                  onClick={() => setSelectedSizeObj(sr)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
                    selectedSizeObj.size === sr.size
                      ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span>{sr.size}</span>
                  <span className="ml-1 opacity-80 text-[10px]">₹{sr.price}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Controls & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-600">Quantity (pcs):</span>
                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 5))}
                    className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 text-center text-sm font-bold focus:outline-none"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 5)}
                    className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="text-right text-xs">
                <span className="text-slate-400">Total Estimate:</span>
                <p className="font-black text-slate-900 text-sm">
                  ₹{(selectedSizeObj.price * quantity).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Main Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {/* WhatsApp Order Direct */}
              <a
                href={`https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm py-3.5 px-4 rounded-xl shadow-md transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Order on WhatsApp (₹{selectedSizeObj.price})</span>
              </a>

              {/* Add to Quotation Basket */}
              <button
                onClick={handleAddToCart}
                className={`flex items-center justify-center space-x-2 font-extrabold text-sm py-3.5 px-4 rounded-xl shadow-md transition ${
                  added
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Quote Basket!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 text-amber-400" />
                    <span>Add to Quote Basket</span>
                  </>
                )}
              </button>
            </div>

            {/* Share Product Link Button */}
            <button
              onClick={handleShare}
              className="w-full flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs py-2.5 rounded-xl border border-slate-200 transition"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <span>{copied ? 'Link Copied to Clipboard!' : 'Share Product Link on WhatsApp'}</span>
            </button>
          </div>

          {/* Dispatch Notice Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 space-y-1.5">
            <p className="flex items-center gap-1.5 font-bold text-slate-800">
              <Truck className="w-4 h-4 text-blue-600" />
              <span>Nationwide Wholesale Transport Dispatch</span>
            </p>
            <p>
              Free parcel packing included. We deliver directly to the Ludhiana transport booking office. Minimum order value across catalog is <strong>₹30,000</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-slate-200">
          <div className="flex justify-between items-center">
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">
              More in {product.category}
            </h3>
            <Link
              href={`/catalog?cat=${product.category_slug}`}
              className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4 ml-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
