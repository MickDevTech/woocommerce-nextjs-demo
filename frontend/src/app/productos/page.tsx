import { SearchBar } from '@/components/search/SearchBar';
import { CategoryNav } from '@/components/navigation/CategoryNav';
import { ProductGrid } from '@/components/products/ProductGrid';

export const metadata = {
  title: 'Productos | Ferretero MVP',
  description: 'Catálogo completo de productos de ferretería',
};

export default function ProductosPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-secondary-900 mb-8">
        Todos los Productos
      </h1>

      <div className="mb-8">
        <SearchBar />
      </div>

      <div className="mb-8">
        <CategoryNav />
      </div>

      <section>
        <ProductGrid limit={24} />
      </section>
    </div>
  );
}
