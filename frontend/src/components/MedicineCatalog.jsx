import React, { useMemo } from 'react';
import { ArrowUpDown, SearchX, Sparkles, Upload, RefreshCw } from 'lucide-react';
import { useCart } from '../context/CartContext';
import MedicineCard from './MedicineCard';
import { FadeInSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

export default function MedicineCatalog() {
  const {
    medicines,
    categories,
    catalogLoading,
    catalogError,
    reloadCatalog,
    searchQuery,
    selectedCategory,
    filterType,
    priceRange,
    sortBy,
    setSortBy,
    resetAllFilters,
    setIsUploadModalOpen,
  } = useCart();

  const filteredMedicines = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = medicines.filter((item) => {
      if (selectedCategory !== 'all' && String(item.categoryId) !== String(selectedCategory)) {
        return false;
      }
      if (filterType === 'rx' && !item.requiresPrescription) return false;
      if (filterType === 'otc' && item.requiresPrescription) return false;
      if (filterType === 'in-stock' && item.stock <= 0) return false;

      if (priceRange === 'under-300' && item.price >= 300) return false;
      if (priceRange === '300-600' && (item.price < 300 || item.price > 600)) return false;
      if (priceRange === 'above-600' && item.price <= 600) return false;

      if (query) {
        const hay = `${item.name} ${item.genericName} ${item.description} ${item.sku} ${item.categoryName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name_desc') return b.name.localeCompare(a.name);
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'availability') return b.stock - a.stock;
      return 0;
    });
  }, [medicines, selectedCategory, filterType, priceRange, searchQuery, sortBy]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);
  const isDefaultView =
    selectedCategory === 'all' &&
    filterType === 'all' &&
    priceRange === 'all' &&
    searchQuery.trim() === '';

  // Featured showcase: pick up to 4 well-stocked medicines across distinct categories
  const featuredMedicines = useMemo(() => {
    const seenCats = new Set();
    const picks = [];
    for (const m of medicines) {
      if (m.stock > 10 && !seenCats.has(m.categoryId)) {
        seenCats.add(m.categoryId);
        picks.push(m);
      }
      if (picks.length === 4) break;
    }
    return picks;
  }, [medicines]);

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {catalogError && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between gap-4">
            <span>{catalogError}</span>
            <button
              type="button"
              onClick={reloadCatalog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Featured Pharmacy Highlights (shown on default storefront view) */}
        {isDefaultView && featuredMedicines.length > 0 && !catalogLoading && (
          <FadeInSection>
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                  <Sparkles className="w-3.5 h-3.5" />
                  Dispensary Spotlight
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Featured Essentials In Stock
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                Live stock synced directly with Northstar Inventory
              </span>
            </div>

            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredMedicines.map((med) => (
                <StaggerItem key={`feat-${med.id}`}>
                  <MedicineCard medicine={med} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </FadeInSection>
        )}

        {/* Full Catalog Section */}
        <div>
          {/* Toolbar: Results Count + Sort Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200/80">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {activeCategoryObj && selectedCategory !== 'all'
                  ? activeCategoryObj.name
                  : 'Complete Medicine Catalogue'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Showing{' '}
                <strong className="text-slate-900">{filteredMedicines.length}</strong> of{' '}
                <strong className="text-slate-900">{medicines.length}</strong> verified pharmacy items
                {searchQuery.trim() && (
                  <>
                    {' '}
                    matching <span className="font-bold text-teal-800">&ldquo;{searchQuery}&rdquo;</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <label
                htmlFor="catalog-sort"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-teal-600" />
                <span>Sort:</span>
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-600 cursor-pointer"
              >
                <option value="name_asc">Name (A &ndash; Z)</option>
                <option value="name_desc">Name (Z &ndash; A)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="availability">Stock Availability</option>
              </select>
            </div>
          </div>

          {/* Product Grid / Skeleton / Empty State */}
          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[390px] rounded-2xl border border-slate-200/80 bg-slate-50 animate-pulse"
                />
              ))}
            </div>
          ) : filteredMedicines.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredMedicines.map((medicine) => (
                <MedicineCard key={medicine.id} medicine={medicine} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-mint-50/40 p-10 sm:p-14 text-center max-w-2xl mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 text-teal-700 flex items-center justify-center mx-auto mb-4 shadow-soft">
                <SearchX className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">
                No Matching Medicines Found
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                We couldn&apos;t find any active medicines matching your current search or filter settings. Clear your filters or upload a doctor&apos;s prescription for pharmacist assistance.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-soft transition-colors cursor-pointer"
                >
                  Reset All Filters
                </button>
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Prescription</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
