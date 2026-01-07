'use client';

import { useState, useCallback } from 'react';
import { ChevronDown, ChevronUp, X, Filter, SlidersHorizontal } from 'lucide-react';
import { TECHNICAL_ATTRIBUTES, type SearchFilters } from '@/lib/api/search';

interface TechnicalFiltersProps {
  filters: SearchFilters;
  onFilterChange: (filters: SearchFilters) => void;
  className?: string;
}

interface FilterSectionProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function FilterSection({ title, isOpen, onToggle, children }: FilterSectionProps) {
  return (
    <div className="border-b border-gray-200 py-4">
      <button
        onClick={onToggle}
        className="flex items-center justify-between w-full text-left font-medium text-secondary-900 hover:text-primary-600 transition-colors"
      >
        {title}
        {isOpen ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>
      {isOpen && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function TechnicalFilters({ filters, onFilterChange, className = '' }: TechnicalFiltersProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    price: true,
    stock: true,
    voltaje: false,
    potencia: false,
    material: false,
  });

  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleFilterChange = useCallback((key: keyof SearchFilters, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    // Remove empty values
    Object.keys(newFilters).forEach(k => {
      if (newFilters[k as keyof SearchFilters] === '' || newFilters[k as keyof SearchFilters] === undefined) {
        delete newFilters[k as keyof SearchFilters];
      }
    });
    onFilterChange(newFilters);
  }, [filters, onFilterChange]);

  const clearAllFilters = useCallback(() => {
    onFilterChange({ q: filters.q, page: 1, per_page: filters.per_page });
  }, [filters.q, filters.per_page, onFilterChange]);

  const activeFiltersCount = Object.keys(filters).filter(
    k => !['q', 'page', 'per_page'].includes(k) && filters[k as keyof SearchFilters]
  ).length;

  const FilterContent = () => (
    <>
      {/* Active Filters */}
      {activeFiltersCount > 0 && (
        <div className="pb-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-secondary-700">
              Filtros activos ({activeFiltersCount})
            </span>
            <button
              onClick={clearAllFilters}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              Limpiar todo
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {filters.min_price && (
              <FilterTag
                label={`Desde $${filters.min_price}`}
                onRemove={() => handleFilterChange('min_price', undefined)}
              />
            )}
            {filters.max_price && (
              <FilterTag
                label={`Hasta $${filters.max_price}`}
                onRemove={() => handleFilterChange('max_price', undefined)}
              />
            )}
            {filters.in_stock && (
              <FilterTag
                label="En stock"
                onRemove={() => handleFilterChange('in_stock', undefined)}
              />
            )}
            {TECHNICAL_ATTRIBUTES.map(attr => {
              const value = filters[attr.slug as keyof SearchFilters];
              if (!value) return null;
              return (
                <FilterTag
                  key={attr.slug}
                  label={`${attr.name}: ${value}`}
                  onRemove={() => handleFilterChange(attr.slug as keyof SearchFilters, undefined)}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Price Range */}
      <FilterSection
        title="Precio"
        isOpen={openSections.price}
        onToggle={() => toggleSection('price')}
      >
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.min_price || ''}
            onChange={(e) => handleFilterChange('min_price', e.target.value ? Number(e.target.value) : undefined)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-primary-500 focus:border-primary-500"
          />
          <span className="text-secondary-400">-</span>
          <input
            type="number"
            placeholder="Max"
            value={filters.max_price || ''}
            onChange={(e) => handleFilterChange('max_price', e.target.value ? Number(e.target.value) : undefined)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
      </FilterSection>

      {/* Stock */}
      <FilterSection
        title="Disponibilidad"
        isOpen={openSections.stock}
        onToggle={() => toggleSection('stock')}
      >
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.in_stock || false}
            onChange={(e) => handleFilterChange('in_stock', e.target.checked || undefined)}
            className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm text-secondary-700">Solo productos en stock</span>
        </label>
      </FilterSection>

      {/* Technical Attributes */}
      {TECHNICAL_ATTRIBUTES.map(attr => (
        <FilterSection
          key={attr.slug}
          title={attr.name}
          isOpen={openSections[attr.slug] || false}
          onToggle={() => toggleSection(attr.slug)}
        >
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {attr.options.map(option => (
              <label key={option} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={attr.slug}
                  checked={filters[attr.slug as keyof SearchFilters] === option}
                  onChange={() => handleFilterChange(attr.slug as keyof SearchFilters, option)}
                  className="w-4 h-4 border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-secondary-700">{option}</span>
              </label>
            ))}
            {filters[attr.slug as keyof SearchFilters] && (
              <button
                onClick={() => handleFilterChange(attr.slug as keyof SearchFilters, undefined)}
                className="text-sm text-primary-600 hover:text-primary-700 mt-1"
              >
                Quitar filtro
              </button>
            )}
          </div>
        </FilterSection>
      ))}
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block ${className}`}>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-200 mb-4">
            <SlidersHorizontal className="w-5 h-5 text-secondary-700" />
            <h2 className="font-semibold text-secondary-900">Filtros</h2>
          </div>
          <FilterContent />
        </div>
      </aside>

      {/* Mobile Filter Button */}
      <div className="lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-secondary-700 hover:bg-gray-50"
        >
          <Filter className="w-4 h-4" />
          Filtros
          {activeFiltersCount > 0 && (
            <span className="bg-primary-600 text-white text-xs px-2 py-0.5 rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Filter Modal */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-full max-w-sm bg-white shadow-xl overflow-y-auto">
            <div className="sticky top-0 flex items-center justify-between p-4 bg-white border-b border-gray-200">
              <h2 className="font-semibold text-secondary-900">Filtros</h2>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <FilterContent />
            </div>
            <div className="sticky bottom-0 p-4 bg-white border-t border-gray-200">
              <button
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors"
              >
                Ver resultados
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 text-sm rounded-md">
      {label}
      <button onClick={onRemove} className="hover:text-primary-900">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}
