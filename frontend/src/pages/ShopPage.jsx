import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ArrowUpDown,
  RotateCcw,
  Heart,
  SlidersHorizontal,
  SearchX,
  Upload,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import TrustFooter from '../components/TrustFooter';
import MedicineCard from '../components/MedicineCard';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import { useCart } from '../context/CartContext';
import { AnimatedPage } from '../components/MotionPrimitives';

export default function ShopPage() {
  const {
    medicines,
    categories,
    catalogLoading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    filterType,
    setFilterType,
    priceRange,
    setPriceRange,
    sortBy,
    setSortBy,
    resetAllFilters,
    wishlistIds,
    setIsUploadModalOpen,
    toastMessage,
  } = useCart();

  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [catSearch, setCatSearch] = useState('');

  const visibleCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, catSearch]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = medicines.filter((item) => {
      if (wishlistOnly && !wishlistIds.includes(item.id)) return false;
      if (selectedCategory !== 'all' && String(item.categoryId) !== String(selectedCategory)) {
        return false;
      }
      if (filterType === 'rx' && !item.requiresPrescription) return false;
      if (filterType === 'otc' && item.requiresPrescription) return false;
      if (filterType === 'in-stock' && item.stock <= 0) return false;

      if (priceRange === 'under-300' && item.price >= 300) return false;
      if (priceRange === '300-600' && (item.price < 300 || item.price > 600)) return false;
      if (priceRange === 'above-600' && item.price <= 600) return false;

      if (q) {
        const hay = `${item.name} ${item.genericName} ${item.description} ${item.sku} ${item.categoryName}`.toLowerCase();
        if (!hay.includes(q)) return false;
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
  }, [medicines, selectedCategory, filterType, priceRange, searchQuery, sortBy, wishlistOnly, wishlistIds]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);
  const hasFilters =
    selectedCategory !== 'all' ||
    filterType !== 'all' ||
    priceRange !== 'all' ||
    searchQuery.trim() !== '' ||
    wishlistOnly;

  const handleReset = () => {
    resetAllFilters();
    setWishlistOnly(false);
    setCatSearch('');
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#292B31] antialiased overflow-x-hidden">
      <Navbar />

      {/* Reference Light-Blue Centered Page Banner (Screenshot 1 Style!) */}
      <div className="bg-[#E8F4FF] py-10 px-4 text-center border-b border-[#D8ECFE]">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#292B31] tracking-tight">
          {activeCategoryObj && selectedCategory !== 'all' ? activeCategoryObj.name : 'Shop Medicines'}
        </h1>
        <nav aria-label="Breadcrumb" className="mt-2 flex items-center justify-center gap-2 text-xs text-[#666C78]">
          <Link to="/" className="hover:text-[#35ADFA] transition-colors">
            Home
          </Link>
          <span>&rsaquo;</span>
          <span className="font-bold text-[#292B31]">Shop</span>
          {activeCategoryObj && selectedCategory !== 'all' && (
            <>
              <span>&rsaquo;</span>
              <span className="font-bold text-[#35ADFA]">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>
      </div>

      <main className="flex-1 py-10">
        <AnimatedPage className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Sidebar Filters (3 cols) */}
            <aside className="lg:col-span-3 space-y-6">
              {/* Categories Panel */}
              <div className="rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-soft">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-extrabold text-[#292B31] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#35ADFA]" />
                    <span>Categories</span>
                  </h2>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#35ADFA] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                </div>

                <div className="relative mb-3">
                  <Search className="w-3.5 h-3.5 text-[#949BA8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catSearch}
                    onChange={(e) => setCatSearch(e.target.value)}
                    placeholder="Filter categories..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E5ECF4] text-xs focus:outline-none focus:border-[#35ADFA]"
                  />
                </div>

                <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                  {visibleCategories.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#35ADFA] text-white font-bold'
                            : 'text-[#555B66] hover:bg-[#F2F9FF] hover:text-[#35ADFA]'
                        }`}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            active ? 'bg-white/20 text-white' : 'bg-[#F2F6FA] text-[#666C78]'
                          }`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dispensation & Availability Filter */}
              <div className="rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-soft space-y-3">
                <h3 className="text-sm font-extrabold text-[#292B31]">Dispensation &amp; Stock</h3>
                <div className="space-y-1.5">
                  {[
                    { id: 'all', label: 'All Products' },
                    { id: 'otc', label: 'Over-The-Counter (OTC)' },
                    { id: 'rx', label: 'Prescription Only (Rx)' },
                    { id: 'in-stock', label: 'In Stock Only' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFilterType(opt.id)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                        filterType === opt.id
                          ? 'bg-[#E8F4FF] text-[#107AC8] font-bold'
                          : 'text-[#555B66] hover:bg-[#F8FBFF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter (LKR) */}
              <div className="rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-soft space-y-3">
                <h3 className="text-sm font-extrabold text-[#292B31]">Price Range (LKR)</h3>
                <div className="space-y-1.5">
                  {[
                    { id: 'all', label: 'Any Price' },
                    { id: 'under-300', label: 'Under Rs. 300' },
                    { id: '300-600', label: 'Rs. 300 – Rs. 600' },
                    { id: 'above-600', label: 'Above Rs. 600' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPriceRange(opt.id)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${
                        priceRange === opt.id
                          ? 'bg-[#E8F4FF] text-[#107AC8] font-bold'
                          : 'text-[#555B66] hover:bg-[#F8FBFF]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    onClick={() => setWishlistOnly((v) => !v)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between border transition-colors cursor-pointer ${
                      wishlistOnly
                        ? 'bg-[#FEF2F2] border-rose-200 text-rose-700'
                        : 'bg-[#F8FBFF] border-[#E5ECF4] text-[#292B31] hover:border-[#35ADFA]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-current' : ''}`} />
                      Saved Wishlist Only
                    </span>
                    <span className="text-[11px]">{wishlistIds.length}</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Right Product Grid (9 cols) */}
            <div className="lg:col-span-9">
              {/* Top Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b border-[#EAECEF]">
                <p className="text-xs sm:text-sm text-[#666C78]">
                  Showing <strong className="text-[#292B31]">{filtered.length}</strong> of{' '}
                  <strong className="text-[#292B31]">{medicines.length}</strong> products
                  {searchQuery.trim() && (
                    <>
                      {' '}
                      for <strong className="text-[#35ADFA]">&ldquo;{searchQuery}&rdquo;</strong>
                    </>
                  )}
                </p>

                <div className="flex items-center gap-2.5">
                  <label htmlFor="shop-sort" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#666C78]">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#35ADFA]" />
                    <span>Sort by:</span>
                  </label>
                  <select
                    id="shop-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3.5 py-2 rounded-full border border-[#E5ECF4] bg-[#F8FBFF] text-xs font-bold text-[#292B31] focus:outline-none focus:border-[#35ADFA] cursor-pointer"
                  >
                    <option value="name_asc">Alphabetical (A – Z)</option>
                    <option value="name_desc">Alphabetical (Z – A)</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="availability">Highest Stock</option>
                  </select>
                </div>
              </div>

              {catalogLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-80 rounded-2xl bg-[#F4F9FF] animate-pulse" />
                  ))}
                </div>
              ) : filtered.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filtered.map((med) => (
                    <MedicineCard key={med.id} medicine={med} />
                  ))}
                </div>
              ) : (
                <div className="rounded-3xl border border-[#E5ECF4] bg-[#F8FBFF] p-12 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center mx-auto mb-4">
                    <SearchX className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-extrabold text-[#292B31]">No Products Found</h3>
                  <p className="text-xs sm:text-sm text-[#666C78] mt-1.5 max-w-md mx-auto">
                    Try clearing your active filters or upload a doctor&apos;s prescription for assistance from a licensed pharmacist.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-5 py-2.5 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsUploadModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-[#93D2FD] text-[#107AC8] text-xs font-bold cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Prescription</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </AnimatedPage>
      </main>

      <TrustFooter />

      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <WishlistDrawer />
      <CheckoutModal />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#292B31] text-white shadow-xl text-xs sm:text-sm font-semibold">
              <span className="w-5 h-5 rounded-full bg-[#35ADFA] text-white flex items-center justify-center text-xs font-bold">
                ✓
              </span>
              <span>{toastMessage.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
