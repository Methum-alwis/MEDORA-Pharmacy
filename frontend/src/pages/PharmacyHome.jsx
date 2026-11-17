import React from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import HowItWorks from '../components/HowItWorks';
import CategoryFilter from '../components/CategoryFilter';
import MedicineCatalog from '../components/MedicineCatalog';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import CheckoutModal from '../components/CheckoutModal';
import TrustFooter from '../components/TrustFooter';
import { useCart } from '../context/CartContext';

export default function PharmacyHome() {
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen bg-mint-50/30 flex flex-col font-sans text-slate-800 antialiased selection:bg-teal-600 selection:text-white">
      
      {/* Top Clinical Navigation Bar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Hero with Instant Search & Primary CTAs */}
        <HeroSection />

        {/* How Prescription Ordering Works: 3-step Guide */}
        <div id="how-it-works">
          <HowItWorks />
        </div>

        {/* Filter Controls: Categories, Rx/OTC, In-Stock */}
        <div id="catalog">
          <CategoryFilter />
        </div>

        {/* Interactive Medicine Catalog Grid */}
        <MedicineCatalog />
      </main>

      {/* Compliance & Trust Accreditation Footer */}
      <TrustFooter />

      {/* Interactive Modals & Slide-Over Drawer */}
      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <CheckoutModal />

      {/* Floating Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 text-xs sm:text-sm font-semibold">
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
              &#10003;
            </span>
            <span>{toastMessage.message}</span>
          </div>
        </div>
      )}

    </div>
  );
}
