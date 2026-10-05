import React from 'react';
import Navbar from '../components/Navbar';
import SystemEpicsHub from '../components/SystemEpicsHub';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import CheckoutModal from '../components/CheckoutModal';
import TrustFooter from '../components/TrustFooter';
import { useCart } from '../context/CartContext';

/**
 * Dedicated System Epics Hub Page (/epics).
 * Showcases all 5 interconnected core pharmacy epics (E01-E05) with live endpoints,
 * acceptance criteria, user stories, and operational links, cleanly separated from the customer shop.
 */
export default function EpicsPage() {
  const { toastMessage } = useCart();

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col font-sans text-slate-100 antialiased selection:bg-medical-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar />

      {/* Breadcrumb / Return to Store Strip */}
      <div className="bg-slate-800/90 border-b border-slate-700/80 px-4 sm:px-8 py-2.5 text-xs text-slate-300">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <a href="/" className="hover:text-medical-400 font-semibold transition-colors">
              Pharmacy Store
            </a>
            <span className="text-slate-500">/</span>
            <span className="text-white font-bold">System Architecture Epics (E01–E05)</span>
          </div>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold transition-colors"
          >
            <span>←</span>
            <span>Back to Store</span>
          </a>
        </div>
      </div>

      {/* Main Epics Hub */}
      <main className="flex-1">
        <SystemEpicsHub />
      </main>

      {/* Compliance & Trust Accreditation Footer */}
      <TrustFooter />

      {/* Modals & Slide-Over Drawer */}
      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <CheckoutModal />

      {/* Floating Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 text-xs sm:text-sm font-semibold">
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs">
              ✓
            </span>
            <span>{toastMessage.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
