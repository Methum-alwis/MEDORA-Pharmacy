import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import MedicineCard from './MedicineCard';
import { FadeInSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

export default function FeaturedOffersSection() {
  const { medicines, catalogLoading } = useCart();

  // Select up to 5 real well-stocked medicines across distinct categories
  const featured = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const m of medicines) {
      if (m.stock > 0 && !seen.has(m.categoryId)) {
        seen.add(m.categoryId);
        list.push(m);
      }
      if (list.length === 5) break;
    }
    return list.length > 0 ? list : medicines.slice(0, 5);
  }, [medicines]);

  return (
    <FadeInSection className="py-8 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#292B31] tracking-tight">
              Featured Pharmacy Essentials
            </h2>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#666C78] hover:text-[#35ADFA] transition-colors shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Signature Reference Blue-Bordered Framed Container (Screenshots 3 & 4!) */}
        <div className="rounded-2xl border-2 border-[#93D2FD] bg-white p-4 sm:p-5 shadow-soft">
          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-80 rounded-2xl bg-[#F4F9FF] animate-pulse" />
              ))}
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {featured.map((med) => (
                <StaggerItem key={med.id}>
                  <MedicineCard medicine={med} compact />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </div>
      </div>
    </FadeInSection>
  );
}
