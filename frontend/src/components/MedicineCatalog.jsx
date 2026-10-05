import React, { useMemo } from 'react';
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
    setFilterType
  } = useCart();

  // Filter medicines based on category, filterType, and search query
  const filteredMedicines = useMemo(() => {
    return MEDICINES.filter(item => {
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
  }, [selectedCategory, filterType, searchQuery]);

  return (
    <section className="py-8 bg-slate-50/60 min-h-[500px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Results summary header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-700">
              Showing <strong className="text-slate-900">{filteredMedicines.length}</strong> {filteredMedicines.length === 1 ? 'medication' : 'medications'}
            </span>
            {searchQuery && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-medical-100 text-medical-800 font-medium">
                Query: "{searchQuery}"
              </span>
            )}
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
          <div className="max-w-md mx-auto text-center py-16 px-4 bg-white rounded-3xl border border-slate-200 shadow-sm my-6">
            <div className="w-16 h-16 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center text-3xl mx-auto mb-4">
              🔍
            </div>
            
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              No matching medications found
            </h3>
            
            <p className="text-xs text-slate-500 mb-6">
              We couldn't find any medications matching your active search or filters. You can upload a prescription directly or try different keywords.
            </p>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setFilterType('all');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                Clear Filters & Show All Medications
              </button>

              <div className="text-[11px] text-slate-400 mt-2">
                Need help finding a specific drug? Call our 24/7 hotline at <strong>(011) 234-5678</strong>.
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
