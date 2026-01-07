'use client';

import { memo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart, Eye } from 'lucide-react';
import type { Product } from '@/types/woocommerce';

interface ProductCardOptimizedProps {
  product: Product;
  priority?: boolean;
}

function ProductCardComponent({ product, priority = false }: ProductCardOptimizedProps) {
  const imageUrl = product.images?.[0]?.src || '/placeholder-product.jpg';
  const isOnSale = product.on_sale && product.sale_price;
  const discount = isOnSale 
    ? Math.round((1 - parseFloat(product.sale_price || '0') / parseFloat(product.regular_price || '1')) * 100)
    : 0;

  return (
    <article className="group bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Image Container */}
      <Link href={`/producto/${product.slug}`} className="block relative aspect-square overflow-hidden bg-gray-100">
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          priority={priority}
          loading={priority ? 'eager' : 'lazy'}
        />
        
        {/* Sale Badge */}
        {isOnSale && discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
            -{discount}%
          </span>
        )}

        {/* Stock Badge */}
        {product.stock_status === 'outofstock' && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="bg-white text-secondary-900 px-3 py-1 rounded font-medium text-sm">
              Agotado
            </span>
          </div>
        )}

        {/* Quick Actions */}
        <div className="absolute bottom-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            className="p-2 bg-white rounded-full shadow-md hover:bg-primary-50 transition-colors"
            aria-label="Ver producto"
          >
            <Eye className="w-4 h-4 text-secondary-700" />
          </button>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4">
        {/* Category */}
        {product.categories?.[0] && (
          <Link 
            href={`/catalogo?category=${product.categories[0].slug}`}
            className="text-xs text-secondary-500 hover:text-primary-600 transition-colors"
          >
            {product.categories[0].name}
          </Link>
        )}

        {/* Title */}
        <h3 className="mt-1">
          <Link 
            href={`/producto/${product.slug}`}
            className="font-medium text-secondary-900 hover:text-primary-600 transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
        </h3>

        {/* Attributes Preview */}
        {product.attributes && product.attributes.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {product.attributes.slice(0, 2).map((attr, idx) => (
              <span 
                key={idx}
                className="text-xs bg-gray-100 text-secondary-600 px-2 py-0.5 rounded"
              >
                {attr.options?.[0] || attr.name}
              </span>
            ))}
          </div>
        )}

        {/* Price */}
        <div className="mt-3 flex items-center gap-2">
          {isOnSale ? (
            <>
              <span className="text-lg font-bold text-primary-600">
                ${parseFloat(product.sale_price || '0').toFixed(2)}
              </span>
              <span className="text-sm text-secondary-400 line-through">
                ${parseFloat(product.regular_price || '0').toFixed(2)}
              </span>
            </>
          ) : (
            <span className="text-lg font-bold text-secondary-900">
              ${parseFloat(product.price || '0').toFixed(2)}
            </span>
          )}
        </div>

        {/* Stock Status */}
        <div className="mt-2">
          {product.stock_status === 'instock' ? (
            <span className="text-xs text-green-600 font-medium">✓ En stock</span>
          ) : product.stock_status === 'onbackorder' ? (
            <span className="text-xs text-yellow-600 font-medium">⏱ Bajo pedido</span>
          ) : (
            <span className="text-xs text-red-600 font-medium">✕ Agotado</span>
          )}
        </div>
      </div>
    </article>
  );
}

export const ProductCardOptimized = memo(ProductCardComponent);
