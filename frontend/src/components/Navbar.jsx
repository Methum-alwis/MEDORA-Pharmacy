import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Upload,
  User,
  Phone,
  ShieldCheck,
  ChevronDown,
  Menu,
  X,
  Grid,
  Sparkles,
  HeartPulse,
  ClipboardList,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';
import { EASE_CLINICAL } from '../utils/motionTokens';

export default function Navbar() {
  const {
    categories,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    totalItems,
    subtotal,
    setIsCartDrawerOpen,
    setIsUploadModalOpen,
    uploadedPrescriptions,
  } = useCart();

  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const scrollToCatalog = () => {
    if (location.pathname !== '/' && location.pathname !== '/shop') {
      navigate('/');
      setTimeout(() => {
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCategoryPick = (catId) => {
    setSelectedCategory(catId);
    setCategoryMenuOpen(false);
    setMobileMenuOpen(false);
    scrollToCatalog();
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    scrollToCatalog();
  };

  const quickCategories = categories.filter((c) => c.id !== 'all').slice(0, 6);

  return (
    <header
      className={`sticky top-0 z-40 bg-white transition-shadow duration-300 ${
        scrolled ? 'shadow-md border-b border-slate-200/90' : 'border-b border-slate-200/70'
      }`}
    >
      {/* Top Clinical Utility Strip */}
      <div className="bg-teal-950 text-teal-100 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-medium text-white truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>NMRA Licensed Dispensary</span>
              <span className="hidden md:inline text-teal-300 font-normal">&bull; Reg #PH-2026-0881</span>
            </span>
            <span className="hidden lg:inline text-teal-700">|</span>
            <span className="hidden lg:inline text-teal-200/90">
              Colombo Main Pharmacy &middot; Daily 08:00 &ndash; 22:00
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <a
              href="tel:0112345678"
              className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pharmacist Line:</span>
              <span>(011) 234-5678</span>
            </a>
            <span className="hidden sm:inline text-teal-700">|</span>
            <a
              href="/login"
              className="hidden sm:inline font-semibold text-teal-100 hover:text-white transition-colors"
            >
              Sign In / Staff Portal
            </a>
          </div>
        </div>
      </div>

      {/* Main Header Row: Logo + Search + Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-3.5">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 text-white flex items-center justify-center shadow-soft group-hover:scale-105 transition-transform duration-200">
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 3v18M3 12h18" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-teal-700 transition-colors">
                  Northstar
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold uppercase tracking-wider">
                  Pharmacy
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                Care, clearly managed
              </p>
            </div>
          </Link>

          {/* Integrated WooCommerce-Style Search Bar (Desktop) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-2xl items-center bg-slate-50 hover:bg-white border border-slate-200 focus-within:bg-white focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10 rounded-2xl overflow-hidden transition-all"
          >
            <select
              aria-label="Filter by medicine category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                scrollToCatalog();
              }}
              className="h-11 pl-3.5 pr-2 bg-transparent border-r border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer max-w-[165px] truncate"
            >
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              ) : (
                <option value="all">All Categories</option>
              )}
            </select>

            <div className="relative flex-1 flex items-center">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicines, generic names, or SKU..."
                className="w-full h-11 pl-4 pr-9 bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
                aria-label="Search medicines"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 transition-colors"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="h-11 px-5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Search</span>
            </button>
          </form>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Upload Rx Button */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 text-emerald-700" />
              <span className="hidden lg:inline">Upload Rx</span>
              {uploadedPrescriptions.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold leading-none">
                  {uploadedPrescriptions.length}
                </span>
              )}
            </motion.button>

            {/* Account Link */}
            <a
              href="/login"
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-slate-700 hover:text-teal-800 hover:bg-teal-50/70 border border-transparent hover:border-teal-100 text-xs sm:text-sm font-semibold transition-colors"
            >
              <User className="w-4 h-4 text-slate-500" />
              <span className="hidden xl:inline">Account</span>
            </a>

            {/* Cart Trigger with Live Count & Subtotal */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              aria-label="Open medicine cart"
              className="inline-flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white shadow-soft transition-colors cursor-pointer"
            >
              <div className="relative">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                <motion.span
                  key={totalItems}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-teal-950 text-[10px] font-extrabold flex items-center justify-center shadow-xs"
                >
                  {totalItems}
                </motion.span>
              </div>
              <div className="hidden sm:flex flex-col items-start leading-none text-left pl-0.5">
                <span className="text-[10px] text-teal-200 font-medium">Cart</span>
                <span className="text-xs font-bold font-mono">{formatLkr(subtotal)}</span>
              </div>
            </motion.button>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Category & Storefront Navigation Bar (Desktop) */}
      <div className="hidden md:block bg-mint-50/70 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-12 gap-4">
          <div className="flex items-center gap-1 min-w-0">
            {/* All Categories Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold tracking-wide transition-colors cursor-pointer mr-2"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>All Categories</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    categoryMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {categoryMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: EASE_CLINICAL }}
                    className="absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-elevated border border-slate-200/90 py-2 z-50 max-h-[70vh] overflow-y-auto"
                  >
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryPick(cat.id)}
                        className={`w-full px-4 py-2.5 text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          selectedCategory === cat.id
                            ? 'bg-teal-50 text-teal-800 font-bold'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-teal-700'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {cat.count}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Top Quick Category Links */}
            <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {quickCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryPick(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-teal-100 text-teal-900 font-bold'
                      : 'text-slate-600 hover:text-teal-800 hover:bg-white'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </nav>
          </div>

          {/* Right Quick Links */}
          <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
            <a
              href="/#how-it-works"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-teal-800 transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5 text-teal-600" />
              <span>Rx Guide</span>
            </a>
            <a
              href="/customer/dashboard"
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-teal-800 transition-colors"
            >
              <HeartPulse className="w-3.5 h-3.5 text-emerald-600" />
              <span>My Orders</span>
            </a>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-teal-800 bg-white px-3 py-1.5 rounded-lg border border-teal-200/80 hover:bg-teal-50 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Staff Workspace</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Search + Collapsible Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_CLINICAL }}
            className="md:hidden overflow-hidden border-t border-slate-200 bg-white"
          >
            <div className="p-4 space-y-4">
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search medicines..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-600"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold"
                >
                  Search
                </button>
              </form>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Medicine Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {categories.slice(0, 10).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryPick(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        selectedCategory === cat.id
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs font-semibold">
                <a
                  href="/login"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-center"
                >
                  Customer Sign In
                </a>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-xl bg-teal-50 text-teal-900 border border-teal-200 text-center"
                >
                  Staff Workspace
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
