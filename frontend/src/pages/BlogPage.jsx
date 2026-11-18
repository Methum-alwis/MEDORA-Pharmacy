import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Thermometer, FileCheck2, Pill } from 'lucide-react';
import Navbar from '../components/Navbar';
import TrustFooter from '../components/TrustFooter';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import { AnimatedPage } from '../components/MotionPrimitives';

const ARTICLES = [
  {
    tag: 'Prescription Safety',
    title: 'How Pharmacist Prescription Verification Protects Patients',
    excerpt:
      'Every prescription uploaded to MEDORA Pharmacy is reviewed by a registered pharmacist for valid dosage strength, prescribing details, and safe dispensing intervals.',
    icon: FileCheck2,
    actionLabel: 'Browse Medicines',
    to: '/shop',
  },
  {
    tag: 'Storage Standards',
    title: 'Why Cold-Chain & FEFO Batch Rotation Matter for Medications',
    excerpt:
      'First-Expired, First-Out (FEFO) inventory tracking and 2°C–8°C temperature monitoring ensure every dispensed bottle maintains full therapeutic potency.',
    icon: Thermometer,
    actionLabel: 'Explore Vitamins',
    to: '/shop',
  },
  {
    tag: 'Medication Guide',
    title: 'Understanding Over-The-Counter (OTC) vs Prescription (Rx) Medicines',
    excerpt:
      'Learn which everyday relief products can be purchased directly and which clinical formulations require a valid medical script under Sri Lankan NMRA rules.',
    icon: Pill,
    actionLabel: 'Visit Shop',
    to: '/shop',
  },
  {
    tag: 'Dispensary Care',
    title: 'Preparing for Express Counter Pick-Up in Colombo',
    excerpt:
      'Keep your booking reference and original prescription ready when collecting Rx orders at MEDORA Main Dispensary for smooth handoff.',
    icon: ShieldCheck,
    actionLabel: 'Contact Dispensary',
    to: '/contact',
  },
];

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#292B31] antialiased overflow-x-hidden">
      <Navbar />

      <div className="bg-[#E8F4FF] py-10 px-4 text-center border-b border-[#D8ECFE]">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#292B31]">
          Pharmacy Health Journal
        </h1>
        <nav className="mt-2 flex items-center justify-center gap-2 text-xs text-[#666C78]">
          <Link to="/" className="hover:text-[#35ADFA]">Home</Link>
          <span>&rsaquo;</span>
          <span className="font-bold text-[#292B31]">Blog</span>
        </nav>
      </div>

      <main className="flex-1 py-12">
        <AnimatedPage className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ARTICLES.map((post) => {
              const Icon = post.icon;
              return (
                <article
                  key={post.title}
                  className="bg-white rounded-2xl border border-[#EAECEF] hover:border-[#93D2FD] p-7 shadow-soft hover:shadow-card transition-all flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-11 h-11 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#35ADFA]">
                        {post.tag}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#292B31] leading-snug">
                      {post.title}
                    </h2>
                    <p className="text-sm text-[#666C78] mt-2.5 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                  <Link
                    to={post.to}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#35ADFA] hover:text-[#1D96E8]"
                  >
                    <span>{post.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </article>
              );
            })}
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
