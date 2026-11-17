import React from 'react';
import { useCart } from '../context/CartContext';

export default function HeroSection() {
  const { searchQuery, setSearchQuery, setIsUploadModalOpen } = useCart();

  const quickSearchTags = [
    'Amoxicillin',
    'Panadol Extra',
    'Vitamin C + Zinc',
    'Omega-3 Fish Oil',
    'Ventolin Inhaler',
    'First Aid'
  ];

  const handleShopMedicinesClick = (e) => {
    e.preventDefault();
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-mint-50/80 via-white to-mint-50/30 pt-10 pb-16 border-b border-slate-200/80">
      
      {/* Decorative background clinical glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-teal-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-mint-200/30 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          
          {/* Eyebrow badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold uppercase tracking-wider mb-5 shadow-soft">
            <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse"></span>
            Certified Clinical Dispensary &bull; Colombo, Sri Lanka
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight sm:leading-none mb-4">
            Safe, Accurate Medications <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-600 bg-clip-text text-transparent">
              Direct from Licensed Pharmacists
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed">
            Order certified prescription drugs, daily vitamins, and emergency first aid supplies with verified dosage safety and express 15-minute counter pick-up.
          </p>

          {/* Primary Action Buttons (Hero Actions) */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-8">
            <a
              href="#catalog"
              onClick={handleShopMedicinesClick}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-soft hover:shadow-card-hover transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span>Shop Medicines</span>
            </a>

            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-sm shadow-soft transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <svg className="w-4 h-4 text-emerald-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              <span>Upload Prescription</span>
            </button>
          </div>

          {/* Prominent Search Bar */}
          <div className="bg-white p-2.5 sm:p-3 rounded-2xl sm:rounded-3xl shadow-card hover:shadow-card-hover border border-slate-200 max-w-2xl mx-auto mb-5 transition-all focus-within:ring-4 focus-within:ring-teal-500/20 focus-within:border-teal-600">
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <svg className="w-5 h-5 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medication by brand, generic name, or health category..."
                className="w-full pl-11 pr-9 py-3 text-slate-800 text-sm sm:text-base placeholder-slate-400 font-medium bg-transparent border-0 focus:outline-hidden"
                aria-label="Search medications"
              />

              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Clear search"
                  aria-label="Clear search"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Quick Search Tag Pills */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-500 mb-8">
            <span className="font-semibold text-slate-700 mr-1">Trending Searches:</span>
            {quickSearchTags.map(tag => (
              <button
                key={tag}
                onClick={() => setSearchQuery(tag)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200/90 font-medium transition-colors cursor-pointer shadow-soft"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Clinical Hero Showcase Image Banner */}
          <div className="relative my-6 rounded-3xl overflow-hidden shadow-card border border-slate-200/90 group">
            <img
              src="/images/hero-banner.jpg"
              alt="Licensed Pharmacy Interior with Pharmacist Consultation"
              className="w-full h-56 sm:h-72 md:h-80 object-cover object-center group-hover:scale-[1.02] transition-transform duration-700"
            />
            {/* Gradient Overlay & Information Badges */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col justify-end p-5 sm:p-7 text-left pointer-events-none">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-emerald-600/90 text-white text-xs font-bold backdrop-blur-xs shadow-soft flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                  Licensed NMRA Dispensary
                </span>
                <span className="px-3 py-1 rounded-full bg-white/95 text-slate-800 text-xs font-semibold backdrop-blur-xs shadow-soft">
                  Cold-Chain Monitored 2&deg;C &ndash; 8&deg;C
                </span>
                <span className="px-3 py-1 rounded-full bg-teal-900/90 text-teal-100 text-xs font-medium backdrop-blur-xs border border-teal-700/50">
                  FEFO Batch Rotation Active
                </span>
              </div>
              <h3 className="text-white text-lg sm:text-2xl font-bold drop-shadow-sm">
                Certified Pharmacists Standing By for Prescription Review & Care
              </h3>
              <p className="text-slate-200 text-xs sm:text-sm mt-1 max-w-2xl drop-shadow-xs hidden sm:block">
                All prescription orders are individually validated by registered clinical pharmacists prior to counter packaging and express handoff.
              </p>
            </div>
          </div>

          {/* Clinical Trust Points */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200/80">
            <div className="flex items-center justify-center sm:justify-start gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-lg font-bold">
                <svg className="w-5 h-5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">100% Genuine</h4>
                <p className="text-xs text-slate-500">Direct manufacturer sourcing</p>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-lg font-bold">
                <svg className="w-5 h-5 text-teal-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M2 12h20" />
                </svg>
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Pharmacist Verified</h4>
                <p className="text-xs text-slate-500">Every prescription double-checked</p>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-soft">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-lg font-bold">
                <svg className="w-5 h-5 text-teal-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Express Pick-up</h4>
                <p className="text-xs text-slate-500">Ready in 15 mins at dispensary counter</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
