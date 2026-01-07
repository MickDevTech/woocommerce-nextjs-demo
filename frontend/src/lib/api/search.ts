import type { Product } from '@/types/woocommerce';

const ES_API_URL = '/api/search';

export interface SearchFilters {
  q?: string;
  page?: number;
  per_page?: number;
  category?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  // Atributos técnicos
  voltaje?: string;
  amperaje?: string;
  potencia?: string;
  torque?: string;
  material?: string;
  tipo_rosca?: string;
  diametro?: string;
  longitud?: string;
  capacidad?: string;
  grado_resistencia?: string;
}

export interface SearchResult {
  products: Product[];
  total: number;
  totalPages: number;
  page: number;
  perPage: number;
  took_ms: number;
}

export interface SearchSuggestion {
  id: number;
  name: string;
  slug: string;
  price: string;
  image?: string;
  category?: string;
}

function getBaseUrl(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost:3000';
  }
  return '';
}

export async function searchProducts(filters: SearchFilters): Promise<SearchResult> {
  const params = new URLSearchParams();
  
  if (filters.q) params.set('q', filters.q);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.per_page) params.set('per_page', String(filters.per_page));
  if (filters.category) params.set('category', filters.category);
  if (filters.min_price !== undefined) params.set('min_price', String(filters.min_price));
  if (filters.max_price !== undefined) params.set('max_price', String(filters.max_price));
  if (filters.in_stock) params.set('in_stock', 'true');
  
  // Atributos técnicos
  if (filters.voltaje) params.set('voltaje', filters.voltaje);
  if (filters.amperaje) params.set('amperaje', filters.amperaje);
  if (filters.potencia) params.set('potencia', filters.potencia);
  if (filters.torque) params.set('torque', filters.torque);
  if (filters.material) params.set('material', filters.material);
  if (filters.tipo_rosca) params.set('tipo_rosca', filters.tipo_rosca);
  if (filters.diametro) params.set('diametro', filters.diametro);
  if (filters.longitud) params.set('longitud', filters.longitud);
  if (filters.capacidad) params.set('capacidad', filters.capacidad);
  if (filters.grado_resistencia) params.set('grado_resistencia', filters.grado_resistencia);

  const response = await fetch(`${getBaseUrl()}${ES_API_URL}?${params.toString()}`);
  const result = await response.json();

  return {
    products: result.data || [],
    total: result.meta?.total || 0,
    totalPages: result.meta?.totalPages || 0,
    page: result.meta?.page || 1,
    perPage: result.meta?.perPage || 12,
    took_ms: result.meta?.took_ms || 0,
  };
}

export async function getSearchSuggestions(query: string, limit = 5): Promise<SearchSuggestion[]> {
  if (!query || query.length < 2) return [];
  
  const response = await fetch(`${getBaseUrl()}${ES_API_URL}?q=${encodeURIComponent(query)}&per_page=${limit}`);
  const result = await response.json();
  
  return (result.data || []).map((product: Product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    image: product.images?.[0]?.src,
    category: product.categories?.[0]?.name,
  }));
}

export const TECHNICAL_ATTRIBUTES = [
  { slug: 'voltaje', name: 'Voltaje', options: ['12V', '18V', '20V', '110V', '220V'] },
  { slug: 'amperaje', name: 'Amperaje', options: ['2A', '3A', '5A', '10A', '15A'] },
  { slug: 'potencia', name: 'Potencia', options: ['500W', '750W', '1000W', '1200W', '1500W', '2000W'] },
  { slug: 'torque', name: 'Torque', options: ['20Nm', '30Nm', '40Nm', '50Nm', '60Nm', '80Nm'] },
  { slug: 'material', name: 'Material', options: ['Acero Inoxidable', 'Acero al Carbono', 'Aluminio', 'Zinc', 'Hierro'] },
  { slug: 'tipo_rosca', name: 'Tipo de Rosca', options: ['Métrica M4', 'Métrica M5', 'Métrica M6', 'Métrica M8', 'Métrica M10', 'Métrica M12'] },
  { slug: 'diametro', name: 'Diámetro', options: ['4mm', '5mm', '6mm', '8mm', '10mm', '12mm', '115mm', '125mm'] },
  { slug: 'longitud', name: 'Longitud', options: ['20mm', '25mm', '30mm', '40mm', '50mm', '60mm', '80mm', '100mm'] },
  { slug: 'capacidad', name: 'Capacidad', options: ['2Ah', '4Ah', '5Ah', '6Ah'] },
  { slug: 'grado_resistencia', name: 'Grado de Resistencia', options: ['Grado 5', 'Grado 8', 'Grado 10.9', 'Grado 12.9', 'A2-70'] },
];
