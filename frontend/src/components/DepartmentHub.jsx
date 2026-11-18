import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ChevronRight,
  ArrowRight,
  Upload,
  Pill,
  HeartPulse,
  Sun,
  Leaf,
  Stethoscope,
  Bandage,
  Activity,
  Wind,
  Eye,
  Droplets,
  ShieldPlus,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { FadeInSection } from './MotionPrimitives';

function getCatIcon(name = '') {
  const n = name.toLowerCase();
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

export default function DepartmentHub() {
  const {
    categories,
    selectedCategory,
    setSelectedCategory,
    setFilterType,
    setIsUploadModalOpen,
  } = useCart();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const realCategories = categories.filter((c) => c.id !== 'all');

  const openCategoryInShop = (catId, type = 'all') => {
    setSelectedCategory(catId);
    setFilterType(type);
    navigate('/shop');
  };

  return (
    <FadeInSection className="py-10 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Vertical Category Navigation Panel (Matches Screenshot 4!) */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border-2 border-[#93D2FD] shadow-soft overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F2F9FF] border-b border-[#E5ECF4]">
              <button
                type="button"
                onClick={() => openCategoryInShop('all', 'all')}
                className="block w-full text-left text-xs font-extrabold text-[#292B31] hover:text-[#35ADFA] py-1 cursor-pointer"
              >
                All Medicines &amp; Supplies
              </button>
              <button
                type="button"
                onClick={() => openCategoryInShop('all', 'in-stock')}
                className="block w-full text-left text-xs font-extrabold text-[#292B31] hover:text-[#35ADFA] py-1 cursor-pointer"
              >
                In Stock Right Now
              </button>
              <button
                type="button"
                onClick={() => openCategoryInShop('all', 'rx')}
                className="block w-full text-left text-xs font-extrabold text-[#35ADFA] hover:text-[#1D96E8] py-1 cursor-pointer"
              >
                Prescription Care (Rx)
              </button>
            </div>

            <nav aria-label="Medicine departments" className="divide-y divide-[#F3F6FA] max-h-[380px] overflow-y-auto">
              {realCategories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCategoryInShop(cat.id, 'all')}
                    className={`w-full px-5 py-2.5 text-left text-[13px] flex items-center justify-between transition-colors cursor-pointer group ${
                      isActive
                        ? 'bg-[#E8F4FF] text-[#35ADFA] font-bold'
                        : 'text-[#555B66] hover:bg-[#F8FBFF] hover:text-[#35ADFA] font-medium'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C1CBD8] group-hover:text-[#35ADFA] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Side: Dual Promo Banners + Circular Category Strip (Screenshots 4 & 5!) */}
          <div className="lg:col-span-9 space-y-6">
            {/* Dual Side-by-Side Promo Cards (Screenshot 4 rhythm) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Promo 1: Pale Ice-Blue Medical Equipment Card */}
              <motion.div
                whileHover={prefersReduced ? undefined : { y: -3 }}
                transition={{ duration: 0.2 }}
                className="relative rounded-2xl bg-[#E8F4FF] border border-[#D4EAFE] p-6 flex items-center justify-between gap-4 overflow-hidden min-h-[175px]"
              >
                <div className="relative z-10 max-w-[60%]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#35ADFA]">
                    Clinical Diagnostics
                  </span>
                  <h3 className="text-xl font-extrabold text-[#292B31] mt-1 leading-tight">
                    Medical Supplies &amp; Devices
                  </h3>
                  <p className="text-xs text-[#666C78] mt-1.5">
                    Home care thermometers, inhalers &amp; first-aid kits.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const match = realCategories.find((c) =>
                        c.name.toLowerCase().includes('device') ||
                        c.name.toLowerCase().includes('first aid')
                      );
                      openCategoryInShop(match ? match.id : 'all');
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold shadow-soft transition-colors cursor-pointer"
                  >
                    <span>Shop All</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <img
                  src="/images/products/thermometer.jpg"
                  alt="Medical Devices"
                  className="w-28 h-28 sm:w-32 sm:h-32 object-contain rounded-2xl bg-white/90 p-2.5 shadow-soft shrink-0"
                />
              </motion.div>

              {/* Promo 2: Warm Soft-Blush Prescription Care Card */}
              <motion.div
                whileHover={prefersReduced ? undefined : { y: -3 }}
                transition={{ duration: 0.2 }}
                className="relative rounded-2xl bg-[#FFF4F2] border border-[#FDE2DD] p-6 flex items-center justify-between gap-4 overflow-hidden min-h-[175px]"
              >
                <div className="relative z-10 max-w-[60%]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#E11D48]">
                    Pharmacist Verified
                  </span>
                  <h3 className="text-xl font-extrabold text-[#292B31] mt-1 leading-tight">
                    Upload Doctor&apos;s Prescription
                  </h3>
                  <p className="text-xs text-[#666C78] mt-1.5">
                    Fast clinical validation &amp; express counter collection.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(true)}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold shadow-soft transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Rx</span>
                  </button>
                </div>
                <img
                  src="/images/products/amoxicillin.jpg"
                  alt="Prescription Medications"
                  className="w-28 h-28 sm:w-32 sm:h-32 object-contain rounded-2xl bg-white/90 p-2.5 shadow-soft shrink-0"
                />
              </motion.div>
            </div>

            {/* Circular Icon "Shop By Categories" Showcase (Matches Screenshot 5!) */}
            <div className="bg-white rounded-2xl border border-[#EAECEF] p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-extrabold text-[#292B31]">Shop By Categories</h2>
                <button
                  type="button"
                  onClick={() => openCategoryInShop('all')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#666C78] hover:text-[#35ADFA] transition-colors cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
                {realCategories.slice(0, 12).map((cat) => {
                  const Icon = getCatIcon(cat.name);
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -3 }}
                      onClick={() => openCategoryInShop(cat.id)}
                      className="group flex flex-col items-center text-center cursor-pointer"
                    >
                      <div className="w-16 h-16 rounded-full bg-[#E8F4FF] group-hover:bg-[#35ADFA] text-[#35ADFA] group-hover:text-white border-2 border-transparent group-hover:border-[#93D2FD] flex items-center justify-center transition-all duration-200 shadow-2xs">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="mt-2.5 text-xs font-bold text-[#292B31] group-hover:text-[#35ADFA] line-clamp-1">
                        {cat.name}
                      </span>
                      <span className="text-[10px] text-[#949BA8] font-medium">
                        {cat.count} {cat.count === 1 ? 'Product' : 'Products'}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </FadeInSection>
  );
}
