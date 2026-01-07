import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/types/woocommerce';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const hasDiscount = product.on_sale && product.sale_price;
  const primaryImage = product.images[0];

  return (
    <Link
      href={`/producto/${product.slug}`}
      className="group bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-square relative bg-gray-100">
        {primaryImage ? (
          <Image
            src={primaryImage.src}
            alt={primaryImage.alt || product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">
            Sin imagen
          </div>
        )}
        {hasDiscount && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-semibold px-2 py-1 rounded">
            Oferta
          </span>
        )}
        <span
          className={cn(
            'absolute top-2 right-2 text-xs font-medium px-2 py-1 rounded',
            product.stock_status === 'instock'
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          )}
        >
          {product.stock_status === 'instock' ? 'En stock' : 'Agotado'}
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-medium text-secondary-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
          {product.name}
        </h3>

        {product.categories?.length > 0 && (
          <p className="text-xs text-secondary-500 mt-1">
            {product.categories[0].name}
          </p>
        )}

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-primary-600">
            ${product.price}
          </span>
          {hasDiscount && (
            <span className="text-sm text-secondary-400 line-through">
              ${product.regular_price}
            </span>
          )}
        </div>

        {product.attributes?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {product.attributes.slice(0, 2).map((attr) => (
              <span
                key={attr.id}
                className="text-xs bg-gray-100 text-secondary-600 px-2 py-0.5 rounded"
              >
                {attr.name}: {attr.options[0]}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
