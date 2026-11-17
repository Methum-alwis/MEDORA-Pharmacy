import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Thermometer, Users, CreditCard, Phone, MapPin, Clock } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function TrustFooter() {
  const { setIsUploadModalOpen, categories, setSelectedCategory } = useCart();

  const handleCategoryClick = (catId) => {
    setSelectedCategory(catId);
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-400 text-xs border-t border-slate-800">
      {/* Upper Trust Strip */}
      <div className="border-b border-slate-800/80 bg-teal-950/60 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-900/70 border border-teal-700/50 text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">NMRA Licensed</h4>
                <p className="text-[11px] text-slate-400">Reg #PH-2026-0881 certified dispensary</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-900/70 border border-teal-700/50 text-emerald-400 flex items-center justify-center shrink-0">
                <Thermometer className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Cold-Chain Monitored</h4>
                <p className="text-[11px] text-slate-400">2&deg;C &ndash; 8&deg;C controlled pharmacy storage</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-900/70 border border-teal-700/50 text-emerald-400 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Pharmacist Checked</h4>
                <p className="text-[11px] text-slate-400">Strict validation on every Rx order</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-teal-900/70 border border-teal-700/50 text-emerald-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-xs uppercase tracking-wider">Verified Checkout</h4>
                <p className="text-[11px] text-slate-400">PayHere LKR &amp; counter settlement</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-700 to-emerald-600 text-white flex items-center justify-center shadow-soft">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v18M3 12h18" />
                </svg>
              </div>
              <div>
                <span className="font-extrabold text-lg text-white tracking-tight">Northstar</span>
                <span className="ml-1.5 text-xs text-emerald-400 font-bold uppercase tracking-wider">Pharmacy</span>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              Trusted clinical dispensing, transparent Sri Lankan Rupee (LKR) pricing, and batch-tracked medication inventory managed by licensed pharmacists.
            </p>

            <div className="space-y-2 text-xs text-slate-300 pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Northstar Main Dispensary, Colombo, Sri Lanka</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Open Daily: 08:00 AM &ndash; 10:00 PM</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <a href="tel:0112345678" className="font-bold text-white hover:text-emerald-300 transition-colors">
                  (011) 234-5678 (Pharmacist Helpdesk)
                </a>
              </div>
            </div>
          </div>

          {/* Categories Column */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5">
              Departments
            </h5>
            <ul className="space-y-2">
              {categories
                .filter((c) => c.id !== 'all')
                .slice(0, 6)
                .map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryClick(cat.id)}
                      className="hover:text-emerald-300 transition-colors cursor-pointer text-left"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Customer Account Column */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5">
              Patient Services
            </h5>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Upload Prescription
                </button>
              </li>
              <li>
                <a href="/customer/dashboard" className="hover:text-emerald-300 transition-colors">
                  Customer Dashboard
                </a>
              </li>
              <li>
                <a href="/customer/orders" className="hover:text-emerald-300 transition-colors">
                  Order History &amp; Receipts
                </a>
              </li>
              <li>
                <a href="/customer/prescriptions" className="hover:text-emerald-300 transition-colors">
                  My Prescriptions
                </a>
              </li>
              <li>
                <a href="/login" className="hover:text-emerald-300 transition-colors">
                  Customer Sign In
                </a>
              </li>
            </ul>
          </div>

          {/* Staff & Operations Column */}
          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-3.5">
              Pharmacy Operations
            </h5>
            <ul className="space-y-2">
              <li>
                <Link to="/dashboard" className="hover:text-emerald-300 transition-colors">
                  Staff Workspace
                </Link>
              </li>
              <li>
                <Link to="/inventory" className="hover:text-emerald-300 transition-colors">
                  Inventory Ledger
                </Link>
              </li>
              <li>
                <Link to="/prescriptions" className="hover:text-emerald-300 transition-colors">
                  Prescription Queue
                </Link>
              </li>
              <li>
                <Link to="/billing" className="hover:text-emerald-300 transition-colors">
                  Billing &amp; POS
                </Link>
              </li>
              <li>
                <Link to="/reports" className="hover:text-emerald-300 transition-colors">
                  Reports &amp; Analytics
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <p>&copy; {new Date().getFullYear()} Northstar Pharmacy Management System. All rights reserved.</p>
          <p>NMRA License #PH-2026-0881 &middot; Care, clearly managed.</p>
        </div>
      </div>
    </footer>
  );
}
