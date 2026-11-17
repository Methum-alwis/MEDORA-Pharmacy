import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import ServiceBenefits from '../components/ServiceBenefits';
import CategoryFilter from '../components/CategoryFilter';
import MedicineCatalog from '../components/MedicineCatalog';
import PromoBanners from '../components/PromoBanners';
import HowItWorks from '../components/HowItWorks';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import CheckoutModal from '../components/CheckoutModal';
import TrustFooter from '../components/TrustFooter';
import { useCart } from '../context/CartContext';

export default function PharmacyHome() {
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-slate-800 antialiased selection:bg-teal-600 selection:text-white">
      {/* Modern Pharmacy Storefront Header */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Large Responsive Hero Slider + Side Action Cards */}
        <HeroSection />

        {/* Service Benefits Ribbon */}
        <ServiceBenefits />

        {/* Interactive Medicine Category Cards & Filters */}
        <div id="catalog">
          <CategoryFilter />
        </div>

        {/* Featured Products & Full Live Medicine Catalog */}
        <MedicineCatalog />

        {/* Editorial Pharmacy Promotional / Service Banners */}
        <PromoBanners />

        {/* How Prescription Ordering Works */}
        <div id="how-it-works">
          <HowItWorks />
        </div>
      </main>

      {/* Professional Pharmacy Footer */}
      <TrustFooter />

      {/* Interactive Modals & Slide-Over Cart Drawer */}
      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <CheckoutModal />

      {/* Animated Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 text-xs sm:text-sm font-semibold">
              <span
                className={`w-5 h-5 rounded-full text-white flex items-center justify-center text-xs font-bold ${
                  toastMessage.type === 'error' ? 'bg-rose-500' : 'bg-emerald-500'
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
