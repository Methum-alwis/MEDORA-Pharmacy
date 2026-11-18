import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { FadeInSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

const CARE_COLLECTIONS = [
  {
    label: 'Pain & Fever',
    sub: 'Fast Head & Body Relief',
    match: 'pain',
    bgHex: '#FDECE4',
    image: '/images/collections/cartoon-pain-relief.jpg',
    alt: 'Cartoon character reacting with relief from headache',
  },
  {
    label: 'Vitamins',
    sub: 'Daily Energy & Immunity',
    match: 'vitamin',
    bgHex: '#DDF5F0',
    image: '/images/collections/cartoon-vitamins.jpg',
    alt: 'Energetic cartoon character flexing with vitamins',
  },
  {
    label: 'Heart Care',
    sub: 'Cardiovascular Wellness',
    match: 'cardio',
    bgHex: '#FCE8F3',
    image: '/images/collections/cartoon-heart-care.jpg',
    alt: 'Happy cartoon character expressing heart care',
  },
  {
    label: 'First Aid',
    sub: 'Quick Wound & Skin Care',
    match: 'first aid',
    bgHex: '#FEF3D9',
    image: '/images/collections/cartoon-first-aid.jpg',
    alt: 'Cheerful cartoon character giving thumbs-up with bandage',
  },
  {
    label: 'Respiratory',
    sub: 'Clear, Easy Breathing',
    match: 'respiratory',
    bgHex: '#E2F3FE',
    image: '/images/collections/cartoon-respiratory.jpg',
    alt: 'Refreshed cartoon character breathing fresh air',
  },
];

export default function TrustedDepartmentsStrip() {
  const { categories, setSelectedCategory, setFilterType } = useCart();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const handleTileClick = (matchKey) => {
    const found = categories.find((c) => c.name.toLowerCase().includes(matchKey));
    setSelectedCategory(found ? found.id : 'all');
    setFilterType('all');
    navigate('/shop');
  };

  return (
    <FadeInSection className="pt-10 pb-8 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#292B31] tracking-tight">
              Popular Care Collections
            </h2>
            <p className="text-xs text-[#666C78] mt-0.5">
              Choose a health goal to explore pharmacist-verified medicines
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleTileClick('')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#666C78] hover:text-[#35ADFA] transition-colors cursor-pointer shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 5 Expressive Cartoon Reaction Collection Cards — Clean Full-Bleed Image Framing */}
        <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {CARE_COLLECTIONS.map((tile) => (
            <StaggerItem key={tile.label}>
              <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { y: -5 }}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                transition={{ duration: 0.22 }}
                onClick={() => handleTileClick(tile.match)}
                style={{ backgroundColor: tile.bgHex }}
                className="group w-full rounded-3xl overflow-hidden text-left cursor-pointer border border-black/[0.05] shadow-soft hover:shadow-card-hover transition-shadow flex flex-col"
              >
                {/* Perfectly Framed Full-Bleed Cartoon Human Reaction Portrait */}
                <div
                  className="relative w-full aspect-square overflow-hidden flex items-center justify-center"
                  style={{ backgroundColor: tile.bgHex }}
                >
                  <img
                    src={tile.image}
                    alt={tile.alt}
                    loading="lazy"
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                </div>

                {/* Clean Card Footer Strip */}
                <div className="w-full bg-white/95 backdrop-blur-xs px-4 py-3.5 flex items-center justify-between gap-2 border-t border-black/[0.04]">
                  <div className="min-w-0">
                    <span className="block text-sm font-extrabold text-[#292B31] group-hover:text-[#35ADFA] transition-colors truncate">
                      {tile.label}
                    </span>
                    <span className="block text-[11px] font-medium text-[#666C78] truncate">
                      {tile.sub}
                    </span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#E8F4FF] group-hover:bg-[#35ADFA] text-[#35ADFA] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </motion.button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </FadeInSection>
  );
}
