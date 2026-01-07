'use client';

import { useSearchParams } from 'next/navigation';
import { CategoryNav } from '@/components/navigation/CategoryNav';
import { ProductGrid } from '@/components/products/ProductGrid';

export default function ProductosPage() {
  const searchParams = useSearchParams();
  const categoryId = searchParams.get('category');

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-secondary-900 mb-6">
        {categoryId ? 'Productos de la Categoría' : 'Todos los Productos'}
      </h1>

      <div className="mb-8">
        <CategoryNav />
      </div>

      <section>
        <ProductGrid 
          categoryId={categoryId ? parseInt(categoryId) : undefined} 
          limit={24} 
        />
      </section>
    </div>
  );
}
