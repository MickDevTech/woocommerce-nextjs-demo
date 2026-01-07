import { getProductBySlug, getProducts } from '@/lib/api/woocommerce';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Metadata } from 'next';

interface ProductPageProps {
  params: { slug: string };
}

export async function generateStaticParams() {
  const { products } = await getProducts({ per_page: 100 });
  return products.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: 'Producto no encontrado' };

  return {
    title: `${product.name} | Ferretero`,
    description: product.short_description || product.description,
  };
}

export const revalidate = 60;

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductBySlug(params.slug);

  if (!product) {
    notFound();
  }

  const primaryImage = product.images[0];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        <div className="aspect-square relative bg-gray-100 rounded-lg overflow-hidden">
          {primaryImage ? (
            <Image
              src={primaryImage.src}
              alt={primaryImage.alt || product.name}
              fill
              className="object-cover"
              priority
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              Sin imagen
            </div>
          )}
        </div>

        <div className="flex flex-col">
          <h1 className="text-3xl font-bold text-secondary-900">
            {product.name}
          </h1>

          {product.categories?.length > 0 && (
            <p className="text-secondary-500 mt-2">
              {product.categories.map((c) => c.name).join(' > ')}
            </p>
          )}

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-primary-600">
              ${product.price}
            </span>
            {product.on_sale && product.sale_price && (
              <span className="text-xl text-secondary-400 line-through">
                ${product.regular_price}
              </span>
            )}
          </div>

          <div
            className={`mt-4 inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium w-fit ${
              product.stock_status === 'instock'
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'
            }`}
          >
            {product.stock_status === 'instock' ? 'En stock' : 'Agotado'}
            {product.stock_quantity && ` (${product.stock_quantity} unidades)`}
          </div>

          {product.attributes?.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold text-secondary-800 mb-3">
                Especificaciones Técnicas
              </h3>
              <dl className="grid grid-cols-2 gap-2">
                {product.attributes.map((attr) => (
                  <div
                    key={attr.id}
                    className="bg-gray-50 px-3 py-2 rounded"
                  >
                    <dt className="text-xs text-secondary-500">{attr.name}</dt>
                    <dd className="text-sm font-medium text-secondary-800">
                      {attr.options.join(', ')}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {product.short_description && (
            <div
              className="mt-6 prose prose-sm text-secondary-600"
              dangerouslySetInnerHTML={{ __html: product.short_description }}
            />
          )}
        </div>
      </div>

      {product.description && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-secondary-800 mb-4">
            Descripción
          </h2>
          <div
            className="prose max-w-none text-secondary-600"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        </div>
      )}
    </div>
  );
}
