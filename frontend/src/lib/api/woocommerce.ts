import type { Product, Category, ProductAttribute } from '@/types/woocommerce';

interface ApiResponse<T> {
  data: T;
  meta: {
    total: number;
    totalPages: number;
  };
}

// Get base URL for API calls - absolute URL needed for server-side rendering
function getBaseUrl(): string {
  // Server-side: use localhost
  if (typeof window === 'undefined') {
    return 'http://localhost:3000';
  }
  // Client-side: use relative URL
  return '';
}

export async function getProducts(params?: {
  page?: number;
  per_page?: number;
  category?: number;
  search?: string;
  orderby?: string;
  order?: 'asc' | 'desc';
}): Promise<{ products: Product[]; total: number; totalPages: number }> {
  const queryParams = new URLSearchParams({
    page: String(params?.page || 1),
    per_page: String(params?.per_page || 12),
  });
  
  if (params?.category) queryParams.set('category', String(params.category));
  if (params?.search) queryParams.set('search', params.search);
  if (params?.orderby) queryParams.set('orderby', params.orderby);
  if (params?.order) queryParams.set('order', params.order);

  const response = await fetch(`${getBaseUrl()}/api/products?${queryParams.toString()}`);
  const result: ApiResponse<Product[]> = await response.json();

  return {
    products: result.data || [],
    total: result.meta?.total || 0,
    totalPages: result.meta?.totalPages || 0,
  };
}

export async function getProduct(idOrSlug: string | number): Promise<Product> {
  const response = await fetch(`${getBaseUrl()}/api/products?slug=${idOrSlug}`);
  const result: ApiResponse<Product[]> = await response.json();
  return result.data?.[0] || null;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const response = await fetch(`${getBaseUrl()}/api/products?slug=${slug}`);
  const result: ApiResponse<Product[]> = await response.json();
  return result.data?.[0] || null;
}

export async function getCategories(): Promise<Category[]> {
  const response = await fetch(`${getBaseUrl()}/api/categories?per_page=100&hide_empty=true`);
  const result: ApiResponse<Category[]> = await response.json();
  return result.data || [];
}

export async function getProductAttributes(): Promise<ProductAttribute[]> {
  // Return empty array for now - can implement later if needed
  return [];
}

export async function getAttributeTerms(
  attributeId: number
): Promise<{ id: number; name: string; slug: string }[]> {
  // Return empty array for now - can implement later if needed
  return [];
}

export async function searchProducts(
  query: string,
  params?: { page?: number; per_page?: number; category?: string; min_price?: number; max_price?: number }
): Promise<{ products: Product[]; total: number; took_ms?: number }> {
  const queryParams = new URLSearchParams({
    q: query,
    page: String(params?.page || 1),
    per_page: String(params?.per_page || 12),
  });

  if (params?.category) queryParams.set('category', params.category);
  if (params?.min_price) queryParams.set('min_price', String(params.min_price));
  if (params?.max_price) queryParams.set('max_price', String(params.max_price));

  // Usar endpoint de Elasticsearch para búsqueda fuzzy rápida
  const response = await fetch(`${getBaseUrl()}/api/search?${queryParams.toString()}`);
  const result = await response.json();

  return {
    products: result.data || [],
    total: result.meta?.total || 0,
    took_ms: result.meta?.took_ms || 0,
  };
}
