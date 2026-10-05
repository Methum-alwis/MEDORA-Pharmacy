import React from 'react';
import { useCart } from '../context/CartContext';
import { CATEGORIES } from '../data/medicinesData';

export default function CategoryFilter() {
  const {
    selectedCategory,
    setSelectedCategory,
    filterType,
    setFilterType,
    searchQuery,
    setSearchQuery
  } = useCart();

  const filterOptions = [
    { id: 'all', label: 'All Formats' },
    { id: 'rx', label: 'Requires Rx', badgeColor: 'bg-rose-100 text-rose-800 border-rose-200' },
    { id: 'otc', label: 'Over-The-Counter (OTC)', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    { id: 'in-stock', label: 'In Stock Only' }
  ];

  const hasActiveFilters = selectedCategory !== 'all' || filterType !== 'all' || searchQuery !== '';

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setFilterType('all');
    setSearchQuery('');
  };

  return (
    <div className="py-6 border-b border-slate-200/80 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Category Pills Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Interactive Medicine Catalog
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Filter by pharmaceutical category and clinical dispensation requirement
            </p>
          </div>

          {/* Reset Filters Shortcut */}
          {hasActiveFilters && (
            <button
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-medical-600 hover:text-medical-800 bg-medical-50 hover:bg-medical-100 px-3 py-1.5 rounded-lg border border-medical-200 transition-colors self-start md:self-auto cursor-pointer"
            >
              <span>✕</span>
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

        {/* Category Carousel / Grid */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-medical-700 text-white shadow-md shadow-medical-700/25 scale-[1.02]'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <span className="text-base">{cat.icon}</span>
                <span>{cat.name}</span>
                <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                  isSelected ? 'bg-medical-800 text-medical-100' : 'bg-slate-200/70 text-slate-600'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filter: Rx vs OTC toggle */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
          <span className="font-bold text-slate-500 mr-1 uppercase tracking-wider text-[11px]">
            Filter By Status:
          </span>

          {filterOptions.map(option => {
            const isFilterActive = filterType === option.id;
            return (
              <button
                key={option.id}
                onClick={() => setFilterType(option.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold border transition-all cursor-pointer ${
                  isFilterActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

      </div>
    </div>
  );
}
