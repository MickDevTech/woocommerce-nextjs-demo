'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { searchProducts, type SearchFilters, type SearchResult } from '@/lib/api/search';
import { ProductCardOptimized } from '@/components/products/ProductCardOptimized';
import { ProductGridSkeleton } from '@/components/products/ProductGridSkeleton';
import { TechnicalFilters } from '@/components/filters/TechnicalFilters';
import { InstantSearch } from '@/components/search/InstantSearch';
import { ChevronLeft, ChevronRight, Grid3X3, List, Clock } from 'lucide-react';

interface CatalogResultsProps {
  initialData?: SearchResult;
}

export function CatalogResults({ initialData }: CatalogResultsProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  
  const [results, setResults] = useState<SearchResult | null>(initialData || null);
  const [isLoading, setIsLoading] = useState(!initialData);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Parse filters from URL
  const getFiltersFromUrl = useCallback((): SearchFilters => {
    const filters: SearchFilters = {
      page: parseInt(searchParams.get('page') || '1'),
      per_page: parseInt(searchParams.get('per_page') || '12'),
    };
    
    if (searchParams.get('q')) filters.q = searchParams.get('q')!;
    if (searchParams.get('category')) filters.category = searchParams.get('category')!;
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
  }, [searchParams]);

  const [filters, setFilters] = useState<SearchFilters>(getFiltersFromUrl);

  // Update URL when filters change
  const updateUrl = useCallback((newFilters: SearchFilters) => {
    const params = new URLSearchParams();
    
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        params.set(key, String(value));
      }
    });
    
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname]);

  // Handle filter changes
  const handleFilterChange = useCallback((newFilters: SearchFilters) => {
    setFilters(newFilters);
    updateUrl(newFilters);
  }, [updateUrl]);

  // Fetch results when filters change
  useEffect(() => {
    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const data = await searchProducts(filters);
        setResults(data);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
  }, [filters]);

  // Update filters when URL changes
  useEffect(() => {
    setFilters(getFiltersFromUrl());
  }, [searchParams, getFiltersFromUrl]);

  const handlePageChange = (page: number) => {
    handleFilterChange({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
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
        {/* Search Bar (Mobile) */}
        <div className="mb-6 lg:hidden">
          <InstantSearch className="w-full" />
        </div>

        {/* Results Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            {results && (
              <p className="text-secondary-600">
                {results.total > 0 ? (
                  <>
                    <span className="font-semibold text-secondary-900">{results.total}</span> productos encontrados
                    {filters.q && <span> para "{filters.q}"</span>}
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

          <div className="flex items-center gap-4">
            {/* View Mode Toggle */}
            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-secondary-500 hover:bg-gray-50'}`}
                aria-label="Vista de cuadrícula"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-primary-50 text-primary-600' : 'text-secondary-500 hover:bg-gray-50'}`}
                aria-label="Vista de lista"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Sort Select */}
            <select
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-secondary-700 focus:ring-primary-500 focus:border-primary-500"
              onChange={(e) => handleFilterChange({ ...filters, ...JSON.parse(e.target.value) })}
            >
              <option value='{}'>Ordenar por</option>
              <option value='{"orderby":"date","order":"desc"}'>Más recientes</option>
              <option value='{"orderby":"price","order":"asc"}'>Menor precio</option>
              <option value='{"orderby":"price","order":"desc"}'>Mayor precio</option>
              <option value='{"orderby":"popularity","order":"desc"}'>Más populares</option>
            </select>
          </div>
        </div>

        {/* Products Grid */}
        {isLoading ? (
          <ProductGridSkeleton count={12} />
        ) : results && results.products.length > 0 ? (
          <div className={
            viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'flex flex-col gap-4'
          }>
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
            <p className="text-secondary-500 text-lg">No se encontraron productos</p>
            <p className="text-secondary-400 mt-2">Intenta con otros filtros o términos de búsqueda</p>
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
                let page: number;
                if (results.totalPages <= 5) {
                  page = i + 1;
                } else if (results.page <= 3) {
                  page = i + 1;
                } else if (results.page >= results.totalPages - 2) {
                  page = results.totalPages - 4 + i;
                } else {
                  page = results.page - 2 + i;
                }
                
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-10 h-10 rounded-lg font-medium transition-colors
                      ${results.page === page 
                        ? 'bg-primary-600 text-white' 
                        : 'hover:bg-gray-100 text-secondary-700'
                      }`}
                  >
                    {page}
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
  );
}
