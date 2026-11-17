import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Upload, UserCheck, Shield } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { FadeInSection } from './MotionPrimitives';

export default function PromoBanners() {
  const { setIsUploadModalOpen } = useCart();
  const prefersReduced = useReducedMotion();

  return (
    <FadeInSection className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Promo Banner 1: Prescription Fulfillment */}
          <motion.div
            whileHover={prefersReduced ? undefined : { y: -4 }}
            transition={{ duration: 0.25 }}
            className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-800 text-white p-7 sm:p-9 shadow-card flex flex-col justify-between min-h-[240px]"
          >
            <div className="absolute right-0 bottom-0 w-48 h-48 bg-emerald-400/15 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 max-w-md">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-emerald-200 text-[11px] font-bold uppercase tracking-wider mb-3">
                <Shield className="w-3.5 h-3.5" />
                Prescription Safety
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Digital Prescription Verification
              </h3>
              <p className="text-sm text-teal-100/90 mt-2 leading-relaxed">
                Submit your doctor&apos;s prescription securely. Rejected or expired scripts are flagged with clear pharmacist guidance before any payment or dispensing.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-teal-900 hover:bg-emerald-50 font-bold text-xs sm:text-sm shadow-soft transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Prescription</span>
              </button>
              <a
                href="/customer/prescriptions"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-sm transition-colors"
              >
                <span>View My Prescriptions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </motion.div>

          {/* Promo Banner 2: Customer Health Account */}
          <motion.div
            whileHover={prefersReduced ? undefined : { y: -4 }}
            transition={{ duration: 0.25 }}
            className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-mint-50 via-teal-50/70 to-white border border-teal-200/80 text-slate-900 p-7 sm:p-9 shadow-card flex flex-col justify-between min-h-[240px]"
          >
            <div className="absolute right-0 bottom-0 w-48 h-48 bg-teal-300/20 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 max-w-md">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-[11px] font-bold uppercase tracking-wider mb-3">
                <UserCheck className="w-3.5 h-3.5" />
                Patient Portal
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-slate-900">
                Manage Orders, Prescriptions &amp; Receipts
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Sign in to your Northstar customer account to track order approvals, review pharmacist feedback, access printable receipts, and manage saved checkout preferences.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex flex-wrap gap-3">
              <a
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs sm:text-sm shadow-soft transition-colors"
              >
                <span>Sign In to Account</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-teal-900 border border-teal-200 font-bold text-xs sm:text-sm transition-colors"
              >
                <span>Create Patient Account</span>
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </FadeInSection>
  );
}
