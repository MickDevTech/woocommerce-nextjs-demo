'use client';

import Link from 'next/link';
import { Menu, X, Search } from 'lucide-react';
import { useState } from 'react';
import { InstantSearch } from '@/components/search/InstantSearch';

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
            <span className="text-2xl font-bold text-primary-600">Ferretero</span>
          </Link>

          {/* Desktop Search */}
          <div className="hidden lg:block flex-1 max-w-xl mx-4">
            <InstantSearch placeholder="Buscar herramientas, materiales..." />
          </div>

          <nav className="hidden md:flex items-center space-x-6">
            <Link
              href="/catalogo"
              className="text-secondary-600 hover:text-primary-600 transition-colors font-medium"
            >
              Catálogo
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

          <div className="flex items-center space-x-2">
            {/* Mobile/Tablet Search Toggle */}
            <button
              className="lg:hidden p-2 text-secondary-600 hover:text-primary-600 transition-colors"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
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

        {/* Mobile Search Bar */}
        {isSearchOpen && (
          <div className="lg:hidden py-3 border-t border-gray-100">
            <InstantSearch placeholder="Buscar herramientas..." />
          </div>
        )}

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/catalogo"
                className="text-secondary-600 hover:text-primary-600 transition-colors font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Catálogo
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
