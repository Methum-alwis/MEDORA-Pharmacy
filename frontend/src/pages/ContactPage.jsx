import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, MapPin, Clock, ShieldCheck, Upload, User } from 'lucide-react';
import Navbar from '../components/Navbar';
import TrustFooter from '../components/TrustFooter';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import { useCart } from '../context/CartContext';
import { AnimatedPage } from '../components/MotionPrimitives';

export default function ContactPage() {
  const { setIsUploadModalOpen } = useCart();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#292B31] antialiased overflow-x-hidden">
      <Navbar />

      <div className="bg-[#E8F4FF] py-10 px-4 text-center border-b border-[#D8ECFE]">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#292B31]">Contact Us</h1>
        <nav className="mt-2 flex items-center justify-center gap-2 text-xs text-[#666C78]">
          <Link to="/" className="hover:text-[#35ADFA]">Home</Link>
          <span>&rsaquo;</span>
          <span className="font-bold text-[#292B31]">Contact Us</span>
        </nav>
      </div>

      <main className="flex-1 py-12">
        <AnimatedPage className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#EAECEF] bg-white p-6 shadow-soft text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center mx-auto mb-4">
                <Phone className="w-5 h-5" />
              </div>
              <h2 className="text-base font-extrabold text-[#292B31]">Pharmacist Hotline</h2>
              <p className="text-xs text-[#666C78] mt-1">Direct clinical assistance &amp; order help</p>
              <a
                href="tel:0112345678"
                className="inline-block mt-3 text-base font-extrabold text-[#35ADFA] hover:underline"
              >
                (011) 234-5678
              </a>
            </div>

            <div className="rounded-2xl border border-[#EAECEF] bg-white p-6 shadow-soft text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-5 h-5" />
              </div>
              <h2 className="text-base font-extrabold text-[#292B31]">Main Dispensary</h2>
              <p className="text-xs text-[#666C78] mt-1">Colombo Counter Pick-Up &amp; Consultation</p>
              <p className="mt-3 text-xs font-bold text-[#202C39]">
                MEDORA Pharmacy, Colombo, Sri Lanka
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAECEF] bg-white p-6 shadow-soft text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center mx-auto mb-4">
                <Clock className="w-5 h-5" />
              </div>
              <h2 className="text-base font-extrabold text-[#292B31]">Dispensary Hours</h2>
              <p className="text-xs text-[#666C78] mt-1">NMRA License #PH-2026-0881</p>
              <p className="mt-3 text-xs font-bold text-[#292B31]">
                Open Daily: 08:00 AM &ndash; 10:00 PM
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-[#F2F9FF] border border-[#D8ECFE] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#35ADFA]">
                <ShieldCheck className="w-4 h-4" />
                Patient Support
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-[#292B31] mt-1">
                Need to Submit a Prescription or Check an Order?
              </h3>
              <p className="text-sm text-[#666C78] mt-1.5 max-w-xl">
                Upload your doctor&apos;s prescription directly or sign in to your MEDORA Customer Account to view order approvals, receipts, and pharmacist comments.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold shadow-soft cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Prescription</span>
              </button>
              <a
                href="/login"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#D8ECFE] hover:border-[#35ADFA] text-[#292B31] text-xs font-bold"
              >
                <User className="w-4 h-4 text-[#35ADFA]" />
                <span>Customer Sign In</span>
              </a>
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
    </div>
  );
}
