export interface SizeRate {
  size: string;
  price: number;
}

export interface ProductDesign {
  page: number;
  details: string;
}

export interface Product {
  id: string;
  title: string;
  artNo?: string;
  category: string;
  category_slug: 'gents' | 'ladies' | 'kids';
  fabric: string;
  gsm: string;
  sizes: string[];
  size_rates: SizeRate[];
  min_price: number;
  max_price: number;
  price_display: string;
  featured_image: string;
  gallery: string[];
  description: string;
  catalog_source?: string;
  catalog_page?: number;
  designs?: ProductDesign[];
  is_featured?: boolean;
}

export interface QuotationItem {
  productId: string;
  title: string;
  image: string;
  gsm: string;
  selectedSize: string;
  selectedVariant?: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface EnquirySubmission {
  id: string;
  date: string;
  buyerName: string;
  businessName: string;
  phone: string;
  city: string;
  items: QuotationItem[];
  totalEstimatedValue: number;
  status: 'New' | 'Contacted' | 'Quotation Sent' | 'Dispatched';
  source?: string;
}
