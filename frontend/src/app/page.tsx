import { ProductGrid } from '@/components/products/ProductGrid';
import { SearchBar } from '@/components/search/SearchBar';
import { CategoryNav } from '@/components/navigation/CategoryNav';

export const revalidate = 60;

export default function Home() {
  return (
    <div className="container mx-auto px-4 py-8">
      <section className="mb-8">
        <h1 className="text-3xl font-bold text-secondary-900 mb-4">
          Bienvenido a Ferretero
        </h1>
        <p className="text-secondary-600 mb-6">
          Encuentra las mejores herramientas y materiales para tu proyecto
        </p>
        <SearchBar />
      </section>

      <section className="mb-8">
        <CategoryNav />
      </section>

      <section>
        <h2 className="text-2xl font-semibold text-secondary-800 mb-6">
          Productos Destacados
        </h2>
        <ProductGrid />
      </section>
    </div>
  );
}
