import React from 'react';
import { useCart } from '../context/CartContext';

export default function TrustFooter() {
  const { setIsUploadModalOpen } = useCart();

  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      
      {/* Upper Trust Badges Bar */}
      <div className="border-b border-slate-800/80 bg-slate-950/60 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* Trust Item 1 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-950 border border-teal-800/50 text-teal-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">NMRA Licensed</h4>
                <p className="text-[11px] text-slate-400">Reg #PH-2026-0881 certified dispensary</p>
              </div>
            </div>

            {/* Trust Item 2 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-950 border border-teal-800/50 text-teal-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                </svg>
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Cold-Chain Assured</h4>
                <p className="text-[11px] text-slate-400">2&deg;C &ndash; 8&deg;C monitored climate storage</p>
              </div>
            </div>

            {/* Trust Item 3 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-950 border border-teal-800/50 text-teal-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Licensed Pharmacists</h4>
                <p className="text-[11px] text-slate-400">Every prescription clinically verified</p>
              </div>
            </div>

            {/* Trust Item 4 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-950 border border-teal-800/50 text-teal-400 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="5" width="20" height="14" rx="2" />
                  <line x1="2" y1="10" x2="22" y2="10" />
                </svg>
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Secure Payment Options</h4>
                <p className="text-[11px] text-slate-400">Cash on Collection &amp; SSL Card checkout</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Main Footer Links & Physical Pharmacy Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          
          {/* Brand & Hotline summary */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-black text-lg shadow-soft">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M2 12h20" />
                </svg>
              </div>
              <div>
                <span className="font-extrabold text-lg text-white tracking-tight">Northstar</span>
                <span className="ml-1.5 text-xs text-teal-400 font-bold uppercase tracking-wider">Pharmacy</span>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Dedicated to dispensing genuine pharmaceuticals, clinical consultation, and fast counter collections under strict Sri Lankan healthcare standards.
            </p>

            {/* Pharmacist Consultation Hotline Badge */}
            <div className="p-3.5 rounded-2xl bg-slate-800/90 border border-slate-700 inline-block">
              <span className="text-[11px] text-slate-400 font-semibold block mb-1">
                24/7 Pharmacist Support Helpdesk:
              </span>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <a href="tel:0112345678" className="text-white font-extrabold text-base tracking-wide hover:text-teal-300 transition-colors">
                  (011) 234-5678
                </a>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold uppercase">
                  Available
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Healthcare Services */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Healthcare</h5>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Upload Prescription
                </button>
              </li>
              <li><a href="/#catalog" className="hover:text-white transition-colors">Medicine Catalogue</a></li>
              <li><a href="/#how-it-works" className="hover:text-white transition-colors">Prescription Process</a></li>
              <li><a href="/epics" className="hover:text-white transition-colors">Digital Pharmacy Epics</a></li>
            </ul>
          </div>

          {/* Column 3: Patient Care */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Patient Portal</h5>
            <ul className="space-y-2">
              <li><a href="/login" className="hover:text-white transition-colors">Customer Sign In</a></li>
              <li><a href="/register" className="hover:text-white transition-colors">Register Account</a></li>
              <li><a href="/customer/orders" className="hover:text-white transition-colors">Order History</a></li>
              <li><a href="/customer/prescriptions" className="hover:text-white transition-colors">Prescription Files</a></li>
              <li><a href="/customer/profile" className="hover:text-white transition-colors">Profile Details</a></li>
            </ul>
          </div>

          {/* Column 4: Dispensary Information */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Dispensary Location</h5>
            <div className="space-y-2 text-slate-400">
              <p className="text-xs text-slate-300 font-semibold">
                Northstar Main Pharmacy
              </p>
              <p className="text-[11px] leading-relaxed">
                Galle Road, Colombo 03, Western Province, Sri Lanka
              </p>
              <div className="pt-2 text-[11px]">
                <strong className="text-white block">Operating Hours:</strong>
                <span>Monday &ndash; Sunday: 7:00 AM &ndash; 10:00 PM</span>
              </div>
            </div>
          </div>

        </div>

        {/* Medical Disclaimer Banner */}
        <div className="mt-10 pt-6 border-t border-slate-800 text-[11px] text-slate-500 leading-relaxed">
          <p className="mb-2">
            <strong>Medical Notice:</strong> Information presented on this platform is for patient guidance and order convenience only and does not substitute professional clinical diagnosis or consultation. Prescription medications are dispensed exclusively upon presentation of a valid registered physician&apos;s prescription.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-400">
            <span>&copy; 2026 Northstar Pharmacy Ltd. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <span>NMRA Certification #PH-2026-0881</span>
              <span>&bull;</span>
              <span>Colombo Main Dispensary</span>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
