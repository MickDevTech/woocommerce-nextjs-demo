'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { getCategories } from '@/lib/api/woocommerce';
import { ChevronRight } from 'lucide-react';

export function CategoryNav() {
  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-10 w-32 bg-gray-200 rounded-lg animate-pulse flex-shrink-0"
          />
        ))}
      </div>
    );
  }

  if (!categories?.length) {
    return null;
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
      {categories.slice(0, 8).map((category) => (
        <Link
          key={category.id}
          href={`/categoria/${category.slug}`}
          className="flex items-center gap-1 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:border-primary-500 hover:text-primary-600 transition-colors whitespace-nowrap text-sm font-medium text-secondary-700 flex-shrink-0"
        >
          {category.name}
          <ChevronRight className="w-4 h-4" />
        </Link>
      ))}
      <Link
        href="/categorias"
        className="flex items-center gap-1 px-4 py-2 bg-primary-50 border border-primary-200 rounded-lg hover:bg-primary-100 transition-colors whitespace-nowrap text-sm font-medium text-primary-700 flex-shrink-0"
      >
        Ver todas
        <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
