'use client';

import Link from 'next/link';
import { Search, Menu, X } from 'lucide-react';
import { useState } from 'react';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold text-primary-600">Ferretero</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-8">
            <Link
              href="/productos"
              className="text-secondary-600 hover:text-primary-600 transition-colors"
            >
              Productos
            </Link>
            <Link
              href="/categorias"
              className="text-secondary-600 hover:text-primary-600 transition-colors"
            >
              Categorías
            </Link>
            <Link
              href="/ofertas"
              className="text-secondary-600 hover:text-primary-600 transition-colors"
            >
              Ofertas
            </Link>
          </nav>

          <div className="flex items-center space-x-4">
            <button
              className="p-2 text-secondary-600 hover:text-primary-600 transition-colors"
              aria-label="Buscar"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              className="md:hidden p-2 text-secondary-600"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label="Menu"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/productos"
                className="text-secondary-600 hover:text-primary-600 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Productos
              </Link>
              <Link
                href="/categorias"
                className="text-secondary-600 hover:text-primary-600 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Categorías
              </Link>
              <Link
                href="/ofertas"
                className="text-secondary-600 hover:text-primary-600 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Ofertas
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
