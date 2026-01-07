import { Suspense } from 'react';
import { Metadata } from 'next';
import { CatalogResults } from '@/components/catalog/CatalogResults';
import { ProductGridSkeleton } from '@/components/products/ProductGridSkeleton';

export const metadata: Metadata = {
  title: 'Catálogo de Productos | Ferretero',
  description: 'Explora nuestro catálogo completo de herramientas, tornillería y materiales de construcción. Filtros técnicos avanzados y búsqueda instantánea.',
  openGraph: {
    title: 'Catálogo de Productos | Ferretero',
    description: 'Herramientas eléctricas, tornillería y más. Búsqueda rápida con filtros técnicos.',
  },
};

export const dynamic = 'force-dynamic';

export default function CatalogoPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-700 to-primary-900 text-white py-8">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Catálogo de Productos
          </h1>
          <p className="text-primary-100 text-lg max-w-2xl">
            Encuentra las mejores herramientas y materiales para tu proyecto. 
            Usa nuestros filtros técnicos para encontrar exactamente lo que necesitas.
          </p>
        </div>
      </section>

      {/* Catalog Content */}
      <section className="container mx-auto px-4 py-8">
        <Suspense fallback={
          <div className="flex gap-8">
            <div className="hidden lg:block w-64 flex-shrink-0">
              <div className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-24 mb-4" />
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-4 border-b border-gray-200">
                    <div className="h-4 bg-gray-200 rounded w-20 mb-2" />
                    <div className="h-8 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <ProductGridSkeleton count={12} />
            </div>
          </div>
        }>
          <CatalogResults />
        </Suspense>
      </section>
    </main>
  );
}
