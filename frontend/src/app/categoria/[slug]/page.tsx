'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter, usePathname } from 'next/navigation';
import { getCategories } from '@/lib/api/woocommerce';
import { searchProducts, type SearchFilters, type SearchResult } from '@/lib/api/search';
import { ProductCardOptimized } from '@/components/products/ProductCardOptimized';
import { ProductGridSkeleton } from '@/components/products/ProductGridSkeleton';
import { TechnicalFilters } from '@/components/filters/TechnicalFilters';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import Link from 'next/link';
import type { Category } from '@/types/woocommerce';

export default function CategoryPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const slug = params.slug as string;
  
  const [category, setCategory] = useState<Category | null>(null);
  const [results, setResults] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Parse filters from URL
  const getFiltersFromUrl = useCallback((): SearchFilters => {
    const filters: SearchFilters = {
      page: parseInt(searchParams.get('page') || '1'),
      per_page: 12,
      category: slug, // Pre-set category from URL slug
    };
    
    if (searchParams.get('q')) filters.q = searchParams.get('q')!;
    if (searchParams.get('min_price')) filters.min_price = parseFloat(searchParams.get('min_price')!);
    if (searchParams.get('max_price')) filters.max_price = parseFloat(searchParams.get('max_price')!);
    if (searchParams.get('in_stock') === 'true') filters.in_stock = true;
    
    // Technical attributes
    const techAttrs = ['voltaje', 'amperaje', 'potencia', 'torque', 'material', 'tipo_rosca', 'diametro', 'longitud', 'capacidad', 'grado_resistencia'] as const;
    techAttrs.forEach(attr => {
      const value = searchParams.get(attr);
      if (value) (filters as Record<string, any>)[attr] = value;
    });
    
    return filters;
  }, [searchParams, slug]);

  const [filters, setFilters] = useState<SearchFilters>(getFiltersFromUrl);

  // Update URL when filters change
  const updateUrl = useCallback((newFilters: SearchFilters) => {
    const params = new URLSearchParams();
    
    Object.entries(newFilters).forEach(([key, value]) => {
      // Don't include category in URL params since it's in the path
      if (key !== 'category' && value !== undefined && value !== '' && value !== false) {
        params.set(key, String(value));
      }
    });
    
    const queryString = params.toString();
    router.push(`${pathname}${queryString ? `?${queryString}` : ''}`, { scroll: false });
  }, [router, pathname]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: SearchFilters) => {
    // Preserve the category from slug
    const updatedFilters = { ...newFilters, category: slug };
    setFilters(updatedFilters);
    updateUrl(updatedFilters);
  }, [updateUrl, slug]);

  // Fetch category info
  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const categories = await getCategories();
        const foundCategory = categories.find(c => c.slug === slug);
        if (foundCategory) {
          setCategory(foundCategory);
        } else {
          setError('Categoría no encontrada');
        }
      } catch (err) {
        console.error('Error fetching category:', err);
      }
    };
    fetchCategory();
  }, [slug]);

  // Fetch results when filters change
  useEffect(() => {
    const fetchResults = async () => {
      setIsLoading(true);
      try {
        // Use category name for Elasticsearch search
        const searchFilters = { ...filters };
        if (category) {
          searchFilters.category = category.name;
        }
        const data = await searchProducts(searchFilters);
        setResults(data);
        setError(null);
      } catch (err) {
        console.error('Search error:', err);
        setError('Error al cargar los productos');
      } finally {
        setIsLoading(false);
      }
    };

    if (category || slug) {
      fetchResults();
    }
  }, [filters, category, slug]);

  // Update filters when URL changes
  useEffect(() => {
    setFilters(getFiltersFromUrl());
  }, [searchParams, getFiltersFromUrl]);

  const handlePageChange = (page: number) => {
    handleFilterChange({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (error === 'Categoría no encontrada') {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-secondary-900 mb-4">Categoría no encontrada</h1>
          <p className="text-secondary-500 mb-8">
            La categoría "{slug}" no existe.
          </p>
          <Link 
            href="/categorias"
            className="inline-block px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Ver todas las categorías
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-700 to-primary-900 text-white py-12">
        <div className="container mx-auto px-4">
          <nav className="text-sm mb-4">
            <Link href="/" className="text-primary-200 hover:text-white">Inicio</Link>
            <span className="mx-2 text-primary-300">/</span>
            <Link href="/categorias" className="text-primary-200 hover:text-white">Categorías</Link>
            <span className="mx-2 text-primary-300">/</span>
            <span>{category?.name || slug}</span>
          </nav>
          
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            {category?.name || 'Cargando...'}
          </h1>
          
          {category?.description && (
            <p className="text-primary-100 text-lg max-w-2xl">
              {category.description}
            </p>
          )}
        </div>
      </section>

      {/* Products Section with Filters */}
      <section className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-64 flex-shrink-0">
            <TechnicalFilters 
              filters={filters} 
              onFilterChange={handleFilterChange}
            />
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Results Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                {results && (
                  <p className="text-secondary-600">
                    {results.total > 0 ? (
                      <>
                        <span className="font-semibold text-secondary-900">{results.total}</span> productos en {category?.name}
                      </>
                    ) : (
                      'No se encontraron productos'
                    )}
                  </p>
                )}
                {results?.took_ms !== undefined && results.took_ms > 0 && (
                  <p className="text-xs text-secondary-400 flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3" />
                    Búsqueda en {results.took_ms}ms
                  </p>
                )}
              </div>
            </div>

            {/* Products Grid */}
            {isLoading ? (
              <ProductGridSkeleton count={12} />
            ) : results && results.products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {results.products.map((product, index) => (
                  <ProductCardOptimized 
                    key={product.id} 
                    product={product}
                    priority={index < 4}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-secondary-500 text-lg">No hay productos en esta categoría</p>
                <Link 
                  href="/catalogo"
                  className="inline-block mt-4 text-primary-600 hover:text-primary-700"
                >
                  Ver todo el catálogo
                </Link>
              </div>
            )}

            {/* Pagination */}
            {results && results.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => handlePageChange(results.page - 1)}
                  disabled={results.page <= 1}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, results.totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (results.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (results.page <= 3) {
                      pageNum = i + 1;
                    } else if (results.page >= results.totalPages - 2) {
                      pageNum = results.totalPages - 4 + i;
                    } else {
                      pageNum = results.page - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-10 h-10 rounded-lg font-medium transition-colors
                          ${results.page === pageNum 
                            ? 'bg-primary-600 text-white' 
                            : 'hover:bg-gray-100 text-secondary-700'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => handlePageChange(results.page + 1)}
                  disabled={results.page >= results.totalPages}
                  className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
