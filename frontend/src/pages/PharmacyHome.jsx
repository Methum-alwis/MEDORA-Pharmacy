import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import TrustedDepartmentsStrip from '../components/TrustedDepartmentsStrip';
import FeaturedOffersSection from '../components/FeaturedOffersSection';
import RecommendedSection from '../components/RecommendedSection';
import MissionAndPromoSection from '../components/MissionAndPromoSection';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import TrustFooter from '../components/TrustFooter';
import { useCart } from '../context/CartContext';

export default function PharmacyHome() {
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#292B31] antialiased selection:bg-[#35ADFA] selection:text-white overflow-x-hidden">
      <Navbar />

      <main className="flex-1">
        {/* Full-Width Aqua/Blue Medical Hero Carousel */}
        <HeroSection />

        {/* Popular Care Collections with Expressive Cartoon Human Reaction Artwork */}
        <TrustedDepartmentsStrip />

        {/* Blue-Bordered Featured Pharmacy Essentials Box */}
        <FeaturedOffersSection />

        {/* Tabbed Recommended Products Section */}
        <RecommendedSection />

        {/* Blue Promo Strip + Clinical Mission + Popular Categories */}
        <MissionAndPromoSection />
      </main>

      <TrustFooter />

      {/* Interactive Modals & Drawers */}
      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <WishlistDrawer />
      <CheckoutModal />

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#292B31] text-white shadow-xl text-xs sm:text-sm font-semibold">
              <span
                className={`w-5 h-5 rounded-full text-white flex items-center justify-center text-xs font-bold ${
                  toastMessage.type === 'error' ? 'bg-rose-500' : 'bg-[#35ADFA]'
                }`}
              >
                {toastMessage.type === 'error' ? '!' : '✓'}
              </span>
              <span>{toastMessage.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
