'use client';

import { useQuery } from '@tanstack/react-query';
import { getCategories } from '@/lib/api/woocommerce';
import Link from 'next/link';

export default function CategoriasPage() {
  const { data: categories, isLoading, error } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-secondary-900 mb-8">Categorías</h1>
        <div className="text-center py-12">
          <p className="text-red-500">Error al cargar categorías</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-secondary-900 mb-8">Categorías</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!categories?.length) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-secondary-900 mb-8">Categorías</h1>
        <div className="text-center py-12">
          <p className="text-secondary-500">No se encontraron categorías</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-secondary-900 mb-8">Categorías</h1>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/productos?category=${category.id}`}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <h2 className="text-xl font-semibold text-secondary-800 mb-2">
              {category.name}
            </h2>
            {category.description && (
              <p className="text-secondary-500 text-sm line-clamp-2">
                {category.description}
              </p>
            )}
            <p className="text-primary-600 text-sm mt-2">
              {category.count} productos
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
