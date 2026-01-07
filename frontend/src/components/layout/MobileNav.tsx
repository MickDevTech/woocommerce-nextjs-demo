'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Search, Home, Grid3X3, Tag, Phone } from 'lucide-react';
import { InstantSearch } from '@/components/search/InstantSearch';

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const navLinks = [
    { href: '/', label: 'Inicio', icon: Home },
    { href: '/catalogo', label: 'Catálogo', icon: Grid3X3 },
    { href: '/categorias', label: 'Categorías', icon: Tag },
    { href: '/contacto', label: 'Contacto', icon: Phone },
  ];

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-4 h-14">
          <button
            onClick={() => setIsOpen(true)}
            className="p-2 -ml-2 hover:bg-gray-100 rounded-lg"
            aria-label="Abrir menú"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link href="/" className="font-bold text-xl text-primary-600">
            Ferretero
          </Link>

          <button
            onClick={() => setShowSearch(!showSearch)}
            className="p-2 -mr-2 hover:bg-gray-100 rounded-lg"
            aria-label="Buscar"
          >
            <Search className="w-6 h-6" />
          </button>
        </div>

        {/* Search Bar Dropdown */}
        {showSearch && (
          <div className="px-4 pb-4 bg-white border-b border-gray-200">
            <InstantSearch 
              placeholder="Buscar productos..."
              className="w-full"
            />
          </div>
        )}
      </header>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div 
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsOpen(false)}
          />
          
          <nav className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <span className="font-bold text-xl text-primary-600">Ferretero</span>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ul className="py-4">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-secondary-700 hover:text-primary-600 transition-colors"
                  >
                    <link.icon className="w-5 h-5" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Categories Quick Links */}
            <div className="px-4 py-4 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-secondary-500 uppercase tracking-wider mb-3">
                Categorías Populares
              </h3>
              <ul className="space-y-2">
                <li>
                  <Link 
                    href="/catalogo?category=herramientas-electricas"
                    onClick={() => setIsOpen(false)}
                    className="text-secondary-600 hover:text-primary-600 text-sm"
                  >
                    Herramientas Eléctricas
                  </Link>
                </li>
                <li>
                  <Link 
                    href="/catalogo?category=tornilleria"
                    onClick={() => setIsOpen(false)}
                    className="text-secondary-600 hover:text-primary-600 text-sm"
                  >
                    Tornillería
                  </Link>
                </li>
                <li>
                  <Link 
                    href="/catalogo?category=herramientas-manuales"
                    onClick={() => setIsOpen(false)}
                    className="text-secondary-600 hover:text-primary-600 text-sm"
                  >
                    Herramientas Manuales
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      )}

      {/* Bottom Navigation (Mobile) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 safe-area-pb">
        <ul className="flex items-center justify-around h-16">
          {navLinks.slice(0, 4).map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-secondary-500 hover:text-primary-600 transition-colors"
              >
                <link.icon className="w-5 h-5" />
                <span className="text-xs">{link.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
