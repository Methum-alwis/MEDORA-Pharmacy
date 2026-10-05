import React from 'react';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { totalItems, setIsCartDrawerOpen, setIsUploadModalOpen, uploadedPrescriptions } = useCart();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-all">
      {/* Top micro-banner */}
      <div className="bg-gradient-to-r from-medical-900 via-medical-800 to-slate-900 text-white text-xs py-1.5 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-[10px] text-white">✓</span>
            <span className="font-medium text-slate-200">Licensed NMRA Pharmacy Reg #PH-2026-0881</span>
            <span className="hidden md:inline text-slate-400">·</span>
            <span className="hidden md:inline text-slate-300">Fast In-Store Counter Pick-up</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>24/7 Pharmacist Hotline: <strong>(011) 234-5678</strong></span>
            </div>
            <a href="/login" className="hover:text-medical-200 transition-colors hidden sm:inline">
              Staff Portal →
            </a>
          </div>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Brand Identity */}
          <a href="/" className="flex items-center gap-3 group focus:outline-hidden">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-medical-700 via-medical-600 to-medical-500 text-white flex items-center justify-center shadow-md shadow-medical-500/25 group-hover:scale-105 transition-transform">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M2 12h20" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-medical-700 transition-colors">
                  Northstar
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-medical-50 text-medical-700 border border-medical-200 font-semibold tracking-wide uppercase">
                  Pharmacy
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">Trusted Healthcare & Digital Prescriptions</p>
            </div>
          </a>

          {/* Central Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 text-xs sm:text-sm font-semibold text-slate-600">
            <a
              href="/#catalog"
              className="px-3 py-2 rounded-xl hover:text-medical-700 hover:bg-slate-100 transition-colors"
            >
              Medicines
            </a>
            <a
              href="/epics"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-700 hover:text-medical-700 hover:bg-medical-50/70 transition-colors"
            >
              <span>All Epics</span>
              <span className="px-1.5 py-0.2 rounded-md bg-medical-100 text-medical-800 text-[10px] font-bold border border-medical-200">
                E01–E05
              </span>
            </a>
            <a
              href="/billing"
              className="px-3 py-2 rounded-xl hover:text-medical-700 hover:bg-slate-100 transition-colors"
            >
              Billing POS
            </a>
            <a
              href="/profile"
              className="px-3 py-2 rounded-xl hover:text-medical-700 hover:bg-slate-100 transition-colors"
            >
              Profile
            </a>
          </nav>

          {/* Quick Actions */}
          <div className="flex items-center gap-3 sm:gap-4">
            
            {/* Upload Prescription Button */}
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 border border-emerald-200/80 font-semibold text-sm shadow-xs transition-all cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span className="hidden sm:inline">Upload Prescription</span>
              <span className="sm:hidden">Upload Rx</span>
              {uploadedPrescriptions.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                  {uploadedPrescriptions.length}
                </span>
              )}
            </button>

            {/* Shopping Cart Button */}
            <button
              onClick={() => setIsCartDrawerOpen(true)}
              className="relative inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-semibold text-sm shadow-md shadow-medical-600/25 hover:shadow-lg hover:shadow-medical-600/30 transition-all cursor-pointer active:scale-95"
              aria-label="View Cart"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span className="hidden md:inline">Cart</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white text-medical-800 text-xs font-extrabold">
                {totalItems}
              </span>
            </button>

            {/* Customer Portal Link */}
            <a
              href="/login"
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-slate-700 hover:text-medical-700 hover:bg-slate-100 font-medium text-sm transition-colors"
            >
              <svg className="w-4 h-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>Sign In</span>
            </a>

          </div>
        </div>
      </div>
    </header>
  );
}
