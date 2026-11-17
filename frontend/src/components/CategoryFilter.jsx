import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Pill,
  HeartPulse,
  Sparkles,
  Stethoscope,
  ShieldPlus,
  Droplets,
  Wind,
  Eye,
  Sun,
  Activity,
  Bandage,
  Leaf,
  LayoutGrid,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useCart } from '../context/CartContext';

function getCategoryIcon(name = '') {
  const n = name.toLowerCase();
  if (n.includes('all')) return LayoutGrid;
  if (n.includes('cardio')) return HeartPulse;
  if (n.includes('vitamin')) return Sun;
  if (n.includes('supplement')) return Leaf;
  if (n.includes('device')) return Stethoscope;
  if (n.includes('first aid')) return Bandage;
  if (n.includes('diabetes')) return Activity;
  if (n.includes('respiratory') || n.includes('cold') || n.includes('flu')) return Wind;
  if (n.includes('eye')) return Eye;
  if (n.includes('skin') || n.includes('allergy')) return Droplets;
  if (n.includes('antibiotic')) return ShieldPlus;
  if (n.includes('digestive') || n.includes('oral')) return Sparkles;
  return Pill;
}

const DISPENSATION_FILTERS = [
  { id: 'all', label: 'All Items' },
  { id: 'otc', label: 'Over-The-Counter (OTC)' },
  { id: 'rx', label: 'Prescription Only (Rx)' },
  { id: 'in-stock', label: 'In Stock Only' },
];

const PRICE_FILTERS = [
  { id: 'all', label: 'Any Price' },
  { id: 'under-300', label: 'Under Rs. 300' },
  { id: '300-600', label: 'Rs. 300 – Rs. 600' },
  { id: 'above-600', label: 'Above Rs. 600' },
];

export default function CategoryFilter() {
  const {
    categories,
    selectedCategory,
    setSelectedCategory,
    filterType,
    setFilterType,
    priceRange,
    setPriceRange,
    searchQuery,
    resetAllFilters,
    catalogLoading,
  } = useCart();

  const prefersReduced = useReducedMotion();

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    filterType !== 'all' ||
    priceRange !== 'all' ||
    searchQuery.trim() !== '';

  return (
    <section className="py-10 bg-mint-50/40 border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
              Shop By Department
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Medicine &amp; Healthcare Categories
            </h2>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-4 py-2 rounded-xl bg-white hover:bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold shadow-soft transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>

        {/* Category Cards Grid */}
        {catalogLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-white border border-slate-200/80 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.map((cat) => {
              const Icon = getCategoryIcon(cat.name);
              const isSelected = selectedCategory === cat.id;
              return (
                <motion.button
                  key={cat.id}
                  type="button"
                  whileHover={prefersReduced ? undefined : { y: -3 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`group text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-teal-700 text-white border-teal-700 shadow-card-hover'
                      : 'bg-white text-slate-800 border-slate-200/90 hover:border-teal-300 shadow-soft hover:shadow-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-white/15 text-emerald-300'
                          : 'bg-teal-50 text-teal-700 group-hover:bg-teal-100'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isSelected
                          ? 'bg-teal-900/80 text-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-sm font-bold truncate">
                      {cat.name}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Secondary Filter Ribbon: Dispensation & Price Range */}
        <div className="mt-6 pt-5 border-t border-slate-200/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
              Type:
            </span>
            {DISPENSATION_FILTERS.map((opt) => {
              const active = filterType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterType(opt.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-soft'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-teal-300 hover:text-teal-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Price:
            </span>
            {PRICE_FILTERS.map((opt) => {
              const active = priceRange === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPriceRange(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700 shadow-soft'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300 hover:text-teal-800'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
