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
    { id: 'all', label: 'All Medicines' },
    { id: 'rx', label: 'Requires Prescription (Rx)' },
    { id: 'otc', label: 'Over-The-Counter (OTC)' },
    { id: 'in-stock', label: 'In Stock Only' }
  ];

  const hasActiveFilters = selectedCategory !== 'all' || filterType !== 'all' || searchQuery !== '';

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setFilterType('all');
    setSearchQuery('');
  };

  return (
    <div className="py-7 border-b border-slate-200/90 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Category Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Explore Pharmacy Catalogue
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Filter certified medications by category and clinical prescription requirements
            </p>
          </div>

          {/* Reset Filters Shortcut */}
          {hasActiveFilters && (
            <button
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-900 bg-teal-50 hover:bg-teal-100 px-3.5 py-1.5 rounded-xl border border-teal-200 transition-colors self-start md:self-auto cursor-pointer"
            >
              <span>&times;</span>
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

        {/* Category Pills List */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-teal-700 text-white shadow-soft scale-[1.02]'
                    : 'bg-slate-50 hover:bg-teal-50/60 text-slate-700 border border-slate-200 hover:border-teal-300'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-extrabold ${
                  isSelected ? 'bg-teal-900 text-teal-100' : 'bg-slate-200/80 text-slate-700'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filter Pills: Rx vs OTC toggle */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
          <span className="font-bold text-slate-500 mr-1 uppercase tracking-wider text-[11px]">
            Dispensation Filter:
          </span>

          {filterOptions.map(option => {
            const isFilterActive = filterType === option.id;
            return (
              <button
                key={option.id}
                onClick={() => setFilterType(option.id)}
                className={`px-3.5 py-1.5 rounded-lg font-bold border transition-all cursor-pointer ${
                  isFilterActive
                    ? 'bg-teal-900 text-white border-teal-900 shadow-soft'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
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
