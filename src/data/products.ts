import productsData from './products.json';
import { Product } from '@/types';

export const ALL_PRODUCTS: Product[] = (productsData as Product[]).map((p, idx) => ({
  ...p,
  is_featured: idx < 8
}));

export const CATEGORIES = [
  {
    slug: 'all',
    name: 'All Winterwear',
    shortName: 'All',
    count: ALL_PRODUCTS.length,
    description: 'Complete 2026/27 Winter Wholesale Range'
  },
  {
    slug: 'gents',
    name: 'Gents Collection',
    shortName: 'Gents',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'gents').length,
    description: 'Heavy & Halka Foma, Fleece, Windcheaters & Jackets'
  },
  {
    slug: 'ladies',
    name: 'Ladies Collection',
    shortName: 'Ladies',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'ladies').length,
    description: 'Cardigans, Hair Knits, Heavy Foma, Fleece & TPU'
  },
  {
    slug: 'kids',
    name: 'Kids & Boys Wear',
    shortName: 'Kids & Boys',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'kids').length,
    description: 'Boys Foma Heavy, Windcheaters, Bhalu Rompers & Sets'
  }
];

export function getProductById(id: string): Product | undefined {
  return ALL_PRODUCTS.find(p => p.id === id);
}

export function getProductsByCategory(categorySlug: string): Product[] {
  if (categorySlug === 'all') return ALL_PRODUCTS;
  return ALL_PRODUCTS.filter(p => p.category_slug === categorySlug);
}
