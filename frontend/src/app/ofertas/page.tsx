import { ProductGrid } from '@/components/products/ProductGrid';

export const metadata = {
  title: 'Ofertas | Ferretero MVP',
  description: 'Productos en oferta y promociones especiales',
};

export default function OfertasPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-secondary-900 mb-6">
        🔥 Ofertas Especiales
      </h1>

      <section>
        <ProductGrid limit={24} />
      </section>
    </div>
  );
}
