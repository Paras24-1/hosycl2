'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ALL_PRODUCTS, CATEGORIES } from '@/data/products';
import ProductCard from '@/components/ProductCard';
import { 
  Search, 
  Filter, 
  Layers, 
  Sparkles, 
  Check, 
  X,
  SlidersHorizontal
} from 'lucide-react';

function CatalogContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('cat') || 'all';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGsm, setSelectedGsm] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const gsmOptions = [
    { label: 'All GSM & Fabrics', value: 'all' },
    { label: 'Heavy (270 GSM)', value: '270 GSM' },
    { label: 'Halka (230 GSM)', value: '230 GSM' },
    { label: 'Heavy Fleece (280+ GSM)', value: 'Fleece' },
    { label: 'TPU Windproof Shell', value: 'TPU' },
    { label: 'Hair Touch Knit Wool', value: 'Hair' },
  ];

  const filteredProducts = useMemo(() => {
    return ALL_PRODUCTS.filter((product) => {
      // Category filter
      if (selectedCategory !== 'all' && product.category_slug !== selectedCategory) {
        return false;
      }

      // GSM / Fabric filter
      if (selectedGsm !== 'all') {
        if (selectedGsm === '270 GSM' && !product.gsm.includes('270')) return false;
        if (selectedGsm === '230 GSM' && !product.gsm.includes('230')) return false;
        if (selectedGsm === 'Fleece' && !product.fabric.toLowerCase().includes('fleece') && !product.gsm.toLowerCase().includes('fleece')) return false;
        if (selectedGsm === 'TPU' && !product.fabric.toLowerCase().includes('tpu') && !product.title.toLowerCase().includes('tpu')) return false;
        if (selectedGsm === 'Hair' && !product.fabric.toLowerCase().includes('hair') && !product.title.toLowerCase().includes('hair')) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = product.title.toLowerCase().includes(q);
        const matchesFabric = product.fabric.toLowerCase().includes(q);
        const matchesDesc = product.description.toLowerCase().includes(q);
        const matchesGsm = product.gsm.toLowerCase().includes(q);
        if (!matchesTitle && !matchesFabric && !matchesDesc && !matchesGsm) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') return a.min_price - b.min_price;
      if (sortBy === 'price-desc') return b.min_price - a.min_price;
      return 0; // default order
    });
  }, [selectedCategory, selectedGsm, searchQuery, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-2">
          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full">
            Official 2026/27 Winter Range
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mt-2">
            Complete Digital Wholesale Catalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Browse our backward-integrated winter garments manufactured directly in Ludhiana. 
            All products feature authentic photos, verified GSM weights, and transparent wholesale piece rates.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        {/* Search input & Sort */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by product name, fabric (e.g. Foma, Fleece, Cardigan), or GSM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
            >
              <option value="featured">Catalog Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`whitespace-nowrap px-4 py-2 rounded-xl transition border flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isActive ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 text-slate-600'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* GSM / Fabric Quick Filter Pills */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 overflow-x-auto text-[11px] font-semibold text-slate-600">
          <span className="text-slate-400 font-bold whitespace-nowrap">Fabric/GSM:</span>
          {gsmOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSelectedGsm(opt.value)}
              className={`whitespace-nowrap px-2.5 py-1 rounded-lg transition ${
                selectedGsm === opt.value
                  ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product Results Counter */}
      <div className="flex justify-between items-center text-xs text-slate-500 font-medium px-1">
        <span>Showing <strong>{filteredProducts.length}</strong> confirmed wholesale products</span>
        {(searchQuery || selectedCategory !== 'all' || selectedGsm !== 'all') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedGsm('all');
            }}
            className="text-amber-600 hover:text-amber-700 font-bold underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">No matching products found.</p>
          <p className="text-xs text-slate-500">
            Try adjusting your search keyword or clearing the GSM/category filters.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedGsm('all');
            }}
            className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
          >
            Show All Products
          </button>
        </div>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading wholesale catalog...</div>}>
      <CatalogContent />
    </Suspense>
  );
}
