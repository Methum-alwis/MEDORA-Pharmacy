import React from 'react';
import { useCart } from '../context/CartContext';

export default function HeroSection() {
  const { searchQuery, setSearchQuery, totalItems, setIsCartDrawerOpen } = useCart();

  const quickSearchTags = [
    'Amoxicillin',
    'Panadol Extra',
    'Vitamin C + Zinc',
    'Omega-3 Fish Oil',
    'Ventolin Inhaler',
    'First Aid'
  ];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-medical-50/60 via-slate-50 to-white pt-8 pb-14 border-b border-slate-200/60">
      
      {/* Decorative background clinical glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-medical-200/30 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          
          {/* Eyebrow badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-medical-100/80 border border-medical-200 text-medical-800 text-xs font-semibold uppercase tracking-wider mb-5 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-medical-600 animate-pulse"></span>
            Modern Digital Pharmacy & Prescription Care
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight sm:leading-none mb-4">
            Safe, Accurate Medications <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-medical-700 via-medical-600 to-emerald-600 bg-clip-text text-transparent">
              Direct from Licensed Pharmacists
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 mb-8 leading-relaxed">
            Order certified prescription drugs, daily vitamins, and emergency first aid supplies with verified dosage safety and express counter pick-up.
          </p>

          {/* Prominent Search Bar */}
          <div className="bg-white p-2.5 sm:p-3 rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/70 border border-slate-200/80 max-w-2xl mx-auto mb-6 transition-all focus-within:ring-4 focus-within:ring-medical-500/20 focus-within:border-medical-500">
            <div className="relative flex items-center">
              <div className="absolute left-3.5 pointer-events-none text-slate-400">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </div>
              
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medication by brand, generic name, or condition..."
                className="w-full pl-11 pr-9 py-3 text-slate-800 text-sm sm:text-base placeholder-slate-400 font-medium bg-transparent border-0 focus:outline-hidden"
                aria-label="Search medications"
              />

              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Clear search"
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
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-slate-500 mb-6">
            <span className="font-semibold text-slate-600 mr-1">Trending Searches:</span>
            {quickSearchTags.map(tag => (
              <button
                key={tag}
                onClick={() => setSearchQuery(tag)}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-medical-50 text-slate-600 hover:text-medical-700 border border-slate-200/90 font-medium transition-colors cursor-pointer shadow-2xs"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Clinical Hero Banner Image Showcase */}
          <div className="relative my-6 rounded-3xl overflow-hidden shadow-2xl border border-slate-200/90 group">
            <img
              src="/images/hero-banner.jpg"
              alt="Licensed Pharmacy Interior with Pharmacist Consultation"
              className="w-full h-56 sm:h-72 md:h-80 object-cover object-center group-hover:scale-[1.02] transition-transform duration-700"
            />
            {/* Gradient Overlay & Information Badges */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-5 sm:p-7 text-left pointer-events-none">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-emerald-500/90 text-white text-xs font-bold backdrop-blur-xs shadow-xs">
                  ● State-of-the-Art Dispensary
                </span>
                <span className="px-3 py-1 rounded-full bg-white/90 text-slate-800 text-xs font-semibold backdrop-blur-xs shadow-xs">
                  Cold-Chain Monitored 2°C – 8°C
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-medium backdrop-blur-xs">
                  FEFO Batch Rotation Active
                </span>
              </div>
              <h3 className="text-white text-lg sm:text-2xl font-bold drop-shadow-sm">
                Clinical Pharmacists Standing By for Prescription Care & Handoff
              </h3>
              <p className="text-slate-200 text-xs sm:text-sm mt-1 max-w-2xl drop-shadow-xs hidden sm:block">
                All prescription orders are individually validated by certified pharmacists prior to counter packaging and immediate pickup.
              </p>
            </div>
          </div>

          {/* Clinical Trust Points */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200/80">
            <div className="flex items-center justify-center sm:justify-start gap-3 p-3 rounded-xl bg-white/70 border border-slate-100 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg font-bold">
                ✓
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">100% Genuine</h4>
                <p className="text-xs text-slate-500">Tamper-proof batch tracking</p>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3 p-3 rounded-xl bg-white/70 border border-slate-100 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-medical-50 text-medical-600 flex items-center justify-center text-lg font-bold">
                ℞
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Pharmacist Verified</h4>
                <p className="text-xs text-slate-500">Every script double-checked</p>
              </div>
            </div>

            <div className="flex items-center justify-center sm:justify-start gap-3 p-3 rounded-xl bg-white/70 border border-slate-100 shadow-2xs">
              <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center text-lg font-bold">
                ⚡
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Express Pick-up</h4>
                <p className="text-xs text-slate-500">Ready in 15 mins at counter</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
