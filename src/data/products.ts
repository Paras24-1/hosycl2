import productsData from './products.json';
import { Product } from '@/types';

export const ALL_PRODUCTS: Product[] = (productsData as Product[]).map((p, idx) => ({
  ...p,
  is_featured: idx < 8
}));

export const CATEGORIES = [
  {
    slug: 'all',
    name: 'All Products',
    shortName: 'All',
    count: ALL_PRODUCTS.length,
    description: 'Complete Product Catalog'
  },
  {
    slug: 'gents',
    name: 'Category 1',
    shortName: 'Category 1',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'gents').length,
    description: 'Custom Product Line 1'
  },
  {
    slug: 'ladies',
    name: 'Category 2',
    shortName: 'Category 2',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'ladies').length,
    description: 'Custom Product Line 2'
  },
  {
    slug: 'kids',
    name: 'Category 3',
    shortName: 'Category 3',
    count: ALL_PRODUCTS.filter(p => p.category_slug === 'kids').length,
    description: 'Custom Product Line 3'
  }
];

export function getProductById(id: string): Product | undefined {
  return ALL_PRODUCTS.find(p => p.id === id);
}

export function getProductsByCategory(categorySlug: string): Product[] {
  if (categorySlug === 'all') return ALL_PRODUCTS;
  return ALL_PRODUCTS.filter(p => p.category_slug === categorySlug);
}
