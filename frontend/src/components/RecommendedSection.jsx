import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import MedicineCard from './MedicineCard';
import { FadeInSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

const TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'otc', label: 'Over-The-Counter' },
  { id: 'rx', label: 'Prescription (Rx)' },
  { id: 'in-stock', label: 'Highest Availability' },
];

export default function RecommendedSection() {
  const { medicines, catalogLoading } = useCart();
  const [activeTab, setActiveTab] = useState('all');

  const items = useMemo(() => {
    let list = [...medicines];
    if (activeTab === 'otc') list = list.filter((m) => !m.requiresPrescription);
    if (activeTab === 'rx') list = list.filter((m) => m.requiresPrescription);
    if (activeTab === 'in-stock') {
      list = list.filter((m) => m.stock > 0).sort((a, b) => b.stock - a.stock);
    }
    return list.slice(0, 8);
  }, [medicines, activeTab]);

  return (
    <FadeInSection className="py-10 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Right-Aligned Tabs (Matches Screenshot 3 "Recommended For You") */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6 border-b border-[#EAECEF]">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#292B31] tracking-tight">
            Recommended For You
          </h2>

          <div className="flex flex-wrap items-center gap-2 sm:gap-5">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-xs sm:text-[13px] font-bold pb-1 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#35ADFA] border-[#35ADFA]'
                      : 'text-[#666C78] border-transparent hover:text-[#292B31]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {catalogLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#F4F9FF] animate-pulse" />
            ))}
          </div>
        ) : (
          <StaggerGrid
            key={activeTab}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5"
          >
            {items.map((med) => (
              <StaggerItem key={med.id}>
                <MedicineCard medicine={med} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}

        <div className="mt-8 text-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#E8F4FF] hover:bg-[#35ADFA] text-[#107AC8] hover:text-white text-xs sm:text-sm font-bold transition-colors"
          >
            <span>Browse Full Pharmacy Catalogue ({medicines.length} Products)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </FadeInSection>
  );
}
