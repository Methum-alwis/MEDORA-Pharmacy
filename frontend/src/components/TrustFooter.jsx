import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, MapPin, Clock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import BrandLogoMark from './BrandLogoMark';

export default function TrustFooter() {
  const { setIsUploadModalOpen, categories, setSelectedCategory, setFilterType } = useCart();
  const navigate = useNavigate();

  const handleCategoryClick = (catId) => {
    setSelectedCategory(catId);
    setFilterType('all');
    navigate('/shop');
  };

  return (
    <footer className="bg-white text-[#666C78] text-xs border-t border-[#EAECEF]">
      {/* Main Footer Columns */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Summary */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandLogoMark className="w-10 h-10 shrink-0" />
              <div className="leading-none">
                <span className="font-black text-xl tracking-[0.06em] text-[#202C39]">
                  MEDORA <span className="text-[#35ADFA] font-extrabold tracking-normal text-base">Pharmacy</span>
                </span>
                <span className="block text-[10px] font-semibold text-[#666C78] mt-1">
                  Your Health. Our Priority.
                </span>
              </div>
            </Link>

            <p className="text-[#666C78] text-xs leading-relaxed max-w-sm">
              Your trusted Sri Lankan clinical dispensary for genuine medications, vitamins, and prescription fulfillment backed by licensed pharmacists.
            </p>

            <div className="space-y-2 text-xs text-[#202C39]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#35ADFA] shrink-0" />
                <span>MEDORA Main Dispensary, Colombo, Sri Lanka</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#35ADFA] shrink-0" />
                <span>Open Daily: 08:00 AM &ndash; 10:00 PM</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#35ADFA] shrink-0" />
                <a href="tel:0112345678" className="font-bold hover:text-[#35ADFA] transition-colors">
                  (011) 234-5678
                </a>
              </div>
            </div>
          </div>

          {/* Departments */}
          <div>
            <h5 className="font-extrabold text-[#292B31] text-xs uppercase tracking-wider mb-3.5">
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
                      className="hover:text-[#35ADFA] transition-colors cursor-pointer text-left"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Customer Account */}
          <div>
            <h5 className="font-extrabold text-[#292B31] text-xs uppercase tracking-wider mb-3.5">
              Customer Care
            </h5>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="hover:text-[#35ADFA] transition-colors cursor-pointer"
                >
                  Upload Prescription
                </button>
              </li>
              <li>
                <a href="/customer/dashboard" className="hover:text-[#35ADFA] transition-colors">
                  My Account
                </a>
              </li>
              <li>
                <a href="/customer/orders" className="hover:text-[#35ADFA] transition-colors">
                  Orders &amp; Receipts
                </a>
              </li>
              <li>
                <a href="/customer/prescriptions" className="hover:text-[#35ADFA] transition-colors">
                  My Prescriptions
                </a>
              </li>
              <li>
                <a href="/login" className="hover:text-[#35ADFA] transition-colors">
                  Sign In / Register
                </a>
              </li>
            </ul>
          </div>

          {/* Information */}
          <div>
            <h5 className="font-extrabold text-[#292B31] text-xs uppercase tracking-wider mb-3.5">
              Information
            </h5>
            <ul className="space-y-2">
              <li>
                <Link to="/shop" className="hover:text-[#35ADFA] transition-colors">
                  Shop All Products
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-[#35ADFA] transition-colors">
                  Health Journal
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#35ADFA] transition-colors">
                  Contact Dispensary
                </Link>
              </li>
              <li>
                <a href="/login" className="hover:text-[#35ADFA] transition-colors">
                  Staff Portal Login
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#EAECEF] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#949BA8]">
          <p>&copy; {new Date().getFullYear()} MEDORA Pharmacy. All rights reserved. &middot; Your Health. Our Priority.</p>
          <p>NMRA License #PH-2026-0881 &middot; Colombo, Sri Lanka</p>
        </div>
      </div>
    </footer>
  );
}
