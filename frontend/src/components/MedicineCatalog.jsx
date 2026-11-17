import React, { useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import { MEDICINES } from '../data/medicinesData';
import MedicineCard from './MedicineCard';

export default function MedicineCatalog() {
  const {
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    filterType,
    setFilterType,
    setIsUploadModalOpen
  } = useCart();

  const [sortBy, setSortBy] = useState('name_asc');

  // Filter medicines based on category, filterType, and search query
  const filteredMedicines = useMemo(() => {
    let result = MEDICINES.filter(item => {
      // 1. Category Filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }

      // 2. Rx / OTC / In-Stock Filter
      if (filterType === 'rx' && !item.requiresPrescription) {
        return false;
      }
      if (filterType === 'otc' && item.requiresPrescription) {
        return false;
      }
      if (filterType === 'in-stock' && item.stock <= 0) {
        return false;
      }

      // 3. Search Query Filter
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesGeneric = item.genericName.toLowerCase().includes(query);
        const matchesDesc = item.description.toLowerCase().includes(query);
        const matchesDosage = item.dosageForm.toLowerCase().includes(query);
        const matchesIngredient = item.activeIngredients.toLowerCase().includes(query);
        return matchesName || matchesGeneric || matchesDesc || matchesDosage || matchesIngredient;
      }

      return true;
    });

    // Sort result
    return [...result].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'availability') return b.stock - a.stock;
      return 0;
    });
  }, [selectedCategory, filterType, searchQuery, sortBy]);

  return (
    <section className="py-10 bg-mint-50/40 min-h-[500px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Results summary & Toolbar header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-soft">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-sm font-bold text-slate-800">
              Showing <span className="text-teal-800">{filteredMedicines.length}</span> {filteredMedicines.length === 1 ? 'medication' : 'medications'}
            </span>
            {searchQuery && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 font-semibold border border-teal-200">
                Search: &ldquo;{searchQuery}&rdquo;
              </span>
            )}
            {selectedCategory !== 'all' && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                Category: {selectedCategory}
              </span>
            )}
            {filterType !== 'all' && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 font-semibold border border-amber-200">
                Filter: {filterType.toUpperCase()}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort-dropdown" className="text-xs font-bold text-slate-600 whitespace-nowrap">
              Sort By:
            </label>
            <select
              id="sort-dropdown"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="availability">Highest Stock First</option>
            </select>
          </div>
        </div>

        {/* Catalog Grid or Empty State */}
        {filteredMedicines.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredMedicines.map(med => (
              <MedicineCard key={med.id} medicine={med} />
            ))}
          </div>
        ) : (
          /* Functional Empty Search / Filter State */
          <div className="max-w-md mx-auto text-center py-16 px-6 bg-white rounded-3xl border border-slate-200 shadow-card my-6">
            <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center text-2xl mx-auto mb-4 border border-teal-100">
              <svg className="w-8 h-8 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 mb-1.5">
              No matching medications found
            </h3>
            
            <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed">
              We couldn&apos;t find any drugs matching your active keywords or filters. You can clear filters, check spelling, or upload a prescription directly.
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setFilterType('all');
                }}
                className="w-full py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft transition-colors cursor-pointer"
              >
                Clear All Filters &amp; View All Medicines
              </button>

              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
              >
                Upload Prescription Document Instead
              </button>

              <div className="text-[11px] text-slate-400 mt-2">
                Need immediate pharmacist assistance? Call <strong>(011) 234-5678</strong>.
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
