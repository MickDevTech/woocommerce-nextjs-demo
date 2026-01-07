'use client';

import { useQuery } from '@tanstack/react-query';
import { getProducts } from '@/lib/api/woocommerce';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './ProductCardSkeleton';

interface ProductGridProps {
  categoryId?: number;
  search?: string;
  limit?: number;
}

export function ProductGrid({ categoryId, search, limit = 12 }: ProductGridProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['products', { categoryId, search, limit }],
    queryFn: () =>
      getProducts({
        category: categoryId,
        search,
        per_page: limit,
      }),
  });

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Error al cargar productos</p>
        <p className="text-secondary-500 text-sm mt-2">
          Verifica que el backend esté corriendo
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: limit }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (!data?.products?.length) {
    return (
      <div className="text-center py-12">
        <p className="text-secondary-500">No se encontraron productos</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {data.products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
