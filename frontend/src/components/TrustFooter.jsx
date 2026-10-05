import React from 'react';

export default function TrustFooter() {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800">
      
      {/* Upper Trust Badges Bar */}
      <div className="border-b border-slate-800/80 bg-slate-950/50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            
            {/* Trust Item 1 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-medical-900/60 border border-medical-700/50 text-medical-400 flex items-center justify-center text-xl shrink-0">
                🏛️
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">NMRA Licensed</h4>
                <p className="text-[11px] text-slate-400">Reg #PH-2026-0881 certified dispensary</p>
              </div>
            </div>

            {/* Trust Item 2 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-900/60 border border-emerald-700/50 text-emerald-400 flex items-center justify-center text-xl shrink-0">
                ❄️
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Cold-Chain Assured</h4>
                <p className="text-[11px] text-slate-400">2°C - 8°C temperature-monitored storage</p>
              </div>
            </div>

            {/* Trust Item 3 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-900/60 border border-blue-700/50 text-blue-400 flex items-center justify-center text-xl shrink-0">
                👨‍⚕️
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Licensed Pharmacists</h4>
                <p className="text-[11px] text-slate-400">Every prescription clinically verified</p>
              </div>
            </div>

            {/* Trust Item 4 */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-900/60 border border-teal-700/50 text-teal-400 flex items-center justify-center text-xl shrink-0">
                🔒
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">PCI-DSS Safe Payments</h4>
                <p className="text-[11px] text-slate-400">Cash on Pick-up & 256-Bit card checkout</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Main Footer Links & Hotline */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          
          {/* Brand & Hotline summary */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-medical-600 text-white flex items-center justify-center font-black text-lg">
                +
              </div>
              <div>
                <span className="font-extrabold text-lg text-white tracking-tight">Northstar</span>
                <span className="ml-1 text-xs text-medical-400 font-semibold uppercase">Pharmacy</span>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Providing patient-centered pharmaceutical care, prescription fulfillment, and quality digital health services across Sri Lanka.
            </p>

            {/* Pharmacist Consultation Hotline Badge */}
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/70 inline-block">
              <span className="text-[11px] text-slate-400 font-semibold block mb-1">
                24/7 Licensed Pharmacist Consultation Hotline:
              </span>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-white font-extrabold text-base tracking-wide">
                  (011) 234-5678
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold uppercase">
                  Toll-Free
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Health Services */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Healthcare</h5>
            <ul className="space-y-2">
              <li><a href="#services" className="hover:text-white transition-colors">Prescription Upload</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Medicine Catalog</a></li>
              <li><a href="#chronic" className="hover:text-white transition-colors">Chronic Disease Care</a></li>
              <li><a href="#vitamins" className="hover:text-white transition-colors">Vitamins & Immunity</a></li>
              <li><a href="#first-aid" className="hover:text-white transition-colors">First Aid Essentials</a></li>
            </ul>
          </div>

          {/* Column 3: Patient Care */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Patient Portal</h5>
            <ul className="space-y-2">
              <li><a href="/login" className="hover:text-white transition-colors">Customer Login</a></li>
              <li><a href="/register" className="hover:text-white transition-colors">Create Account</a></li>
              <li><a href="/customer/orders" className="hover:text-white transition-colors">Track Order History</a></li>
              <li><a href="/customer/prescriptions" className="hover:text-white transition-colors">My Prescriptions</a></li>
              <li><a href="/customer/profile" className="hover:text-white transition-colors">Profile Settings</a></li>
            </ul>
          </div>

          {/* Column 4: Compliance & Payment */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Payment & Safety</h5>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-slate-300 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px]">
                  💵 Cash on Pick-up
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px]">
                  💳 Visa
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px]">
                  💳 Mastercard
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 font-mono text-[11px]">
                  💳 AMEX
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Counter pick-up available immediately during business hours (7:30 AM – 10:00 PM).
              </p>
            </div>
          </div>

        </div>

        {/* Medical Disclaimer Banner */}
        <div className="mt-10 pt-6 border-t border-slate-800/80 text-[11px] text-slate-500 leading-relaxed">
          <p className="mb-2">
            <strong>Medical Disclaimer:</strong> Information provided on Northstar Pharmacy is for educational and shopping convenience only and is not a substitute for professional medical advice, diagnosis, or treatment. Prescription medications (Rx) strictly require clinical validation by our on-duty registered pharmacist prior to dispensation.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-400">
            <span>© 2026 Northstar Pharmacy & Digital Health Ltd. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <a href="#" className="hover:text-slate-300">Privacy Policy</a>
              <span>·</span>
              <a href="#" className="hover:text-slate-300">Terms of Care</a>
              <span>·</span>
              <a href="#" className="hover:text-slate-300">NMRA Compliance</a>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
