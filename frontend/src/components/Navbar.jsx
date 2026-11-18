import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBasket,
  Heart,
  User,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  Globe,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';
import { EASE_CLINICAL } from '../utils/motionTokens';
import BrandLogoMark from './BrandLogoMark';

export default function Navbar() {
  const {
    medicines,
    categories,
    searchQuery,
    setSearchQuery,
    setSelectedCategory,
    setFilterType,
    totalItems,
    subtotal,
    wishlistIds,
    setIsCartDrawerOpen,
    setIsWishlistDrawerOpen,
    setIsUploadModalOpen,
  } = useCart();

  const [openMenu, setOpenMenu] = useState(null); // 'shop' | 'pages' | null
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navRef = useRef(null);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    setSearchFocused(false);
  }, [location.pathname]);

  // Live product suggestions backed by real backend inventory
  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return medicines
      .filter((m) =>
        `${m.name} ${m.genericName} ${m.categoryName} ${m.sku}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [medicines, searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchFocused(false);
    setMobileOpen(false);
    if (location.pathname !== '/shop') {
      navigate('/shop');
    }
  };

  const handleCategoryNavigate = (catId, type = 'all') => {
    setSelectedCategory(catId);
    setFilterType(type);
    setOpenMenu(null);
    setMobileOpen(false);
    navigate('/shop');
  };

  const isHome = location.pathname === '/';
  const isShop = location.pathname === '/shop' || location.pathname.startsWith('/medicine/');

  return (
    <header
      className={`sticky top-0 z-40 bg-white transition-shadow duration-200 ${
        scrolled ? 'shadow-md' : 'border-b border-[#EAECEF]'
      }`}
    >
      {/* 1. Top Utility Bar (matches Reference Screenshot 2) */}
      <div className="bg-[#F8FBFF] border-b border-[#EAECEF] text-[12px] text-[#666C78]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between gap-3">
          {/* Left: Language & Currency */}
          <div className="hidden sm:flex items-center gap-4 shrink-0">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#292B31]">
              <Globe className="w-3.5 h-3.5 text-[#35ADFA]" />
              <span>ENGLISH</span>
            </span>
            <span className="text-[#D8E1EC]">|</span>
            <span className="font-semibold text-[#292B31]">Rs. LKR</span>
          </div>

          {/* Right: Login / Register & My Wishlist */}
          <div className="hidden md:flex items-center gap-5 shrink-0">
            <a
              href="/login"
              className="inline-flex items-center gap-1.5 font-medium text-[#292B31] hover:text-[#35ADFA] transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#666C78]" />
              <span>Login / Register</span>
            </a>
            <span className="text-[#D8E1EC]">|</span>
            <button
              type="button"
              onClick={() => setIsWishlistDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-[#292B31] hover:text-[#35ADFA] transition-colors cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 text-[#666C78]" />
              <span>My Wishlist</span>
              {wishlistIds.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#35ADFA] text-white text-[10px] font-bold leading-none">
                  {wishlistIds.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Desktop Header Grid (Logo Left | Nav + Search & Blue Cart Right) */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8" ref={navRef}>
        {/* Desktop Structure */}
        <div className="hidden lg:grid lg:grid-cols-12 items-stretch">
          {/* Left Logo Block (3 cols) */}
          <div className="lg:col-span-3 flex items-center pr-6 py-4 border-r border-[#EEF2F7]">
            <Link to="/" className="flex items-center gap-3 group">
              <BrandLogoMark className="w-11 h-11 shrink-0 group-hover:scale-105 transition-transform duration-200" />
              <div className="leading-none">
                <span className="flex items-baseline gap-1.5">
                  <span className="text-[22px] font-black tracking-[0.06em] text-[#202C39] group-hover:text-[#35ADFA] transition-colors">
                    MEDORA
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#35ADFA]">
                    Pharmacy
                  </span>
                </span>
                <span className="block text-[10px] font-semibold tracking-wide text-[#666C78] mt-1">
                  Your Health. Our Priority.
                </span>
              </div>
            </Link>
          </div>

          {/* Right Navigation + Search/Cart Dock (9 cols) */}
          <div className="lg:col-span-9 flex flex-col">
            {/* Upper Row: Navigation Menu + Upload Rx */}
            <div className="flex items-center justify-between pl-8 h-14 border-b border-[#EEF2F7]">
              <nav className="flex items-center gap-7 text-[14px] font-semibold text-[#292B31]" aria-label="Main navigation">
                <Link
                  to="/"
                  className={`transition-colors ${
                    isHome ? 'text-[#35ADFA]' : 'hover:text-[#35ADFA]'
                  }`}
                >
                  Home
                </Link>

                {/* Shop Dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenMenu('shop')}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    onClick={() => handleCategoryNavigate('all')}
                    className={`inline-flex items-center gap-1 py-2 transition-colors cursor-pointer ${
                      isShop ? 'text-[#35ADFA]' : 'hover:text-[#35ADFA]'
                    }`}
                  >
                    <span>Shop</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  <AnimatePresence>
                    {openMenu === 'shop' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16, ease: EASE_CLINICAL }}
                        className="absolute left-0 top-full w-64 bg-white rounded-2xl shadow-elevated border border-[#E5ECF4] py-2 z-50"
                      >
                        <button
                          type="button"
                          onClick={() => handleCategoryNavigate('all', 'all')}
                          className="w-full px-4 py-2 text-left text-xs font-bold text-[#35ADFA] hover:bg-[#F2F9FF] flex items-center justify-between cursor-pointer"
                        >
                          <span>All Medicines</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCategoryNavigate('all', 'otc')}
                          className="w-full px-4 py-2 text-left text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA] cursor-pointer"
                        >
                          Over-The-Counter (OTC)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCategoryNavigate('all', 'rx')}
                          className="w-full px-4 py-2 text-left text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA] cursor-pointer"
                        >
                          Prescription Medicines (Rx)
                        </button>
                        <div className="my-1.5 border-t border-[#EEF2F7]" />
                        <div className="max-h-56 overflow-y-auto">
                          {categories
                            .filter((c) => c.id !== 'all')
                            .map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => handleCategoryNavigate(cat.id, 'all')}
                                className="w-full px-4 py-1.5 text-left text-xs text-[#555B66] hover:bg-[#F2F9FF] hover:text-[#35ADFA] flex items-center justify-between cursor-pointer"
                              >
                                <span>{cat.name}</span>
                                <span className="text-[10px] font-bold text-[#949BA8]">
                                  {cat.count}
                                </span>
                              </button>
                            ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Pages Dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenMenu('pages')}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenMenu((m) => (m === 'pages' ? null : 'pages'))}
                    className="inline-flex items-center gap-1 py-2 hover:text-[#35ADFA] transition-colors cursor-pointer"
                  >
                    <span>Pages</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  <AnimatePresence>
                    {openMenu === 'pages' && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16, ease: EASE_CLINICAL }}
                        className="absolute left-0 top-full w-56 bg-white rounded-2xl shadow-elevated border border-[#E5ECF4] py-2 z-50"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            setIsUploadModalOpen(true);
                          }}
                          className="w-full px-4 py-2 text-left text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA] cursor-pointer"
                        >
                          Upload Prescription
                        </button>
                        <a
                          href="/customer/dashboard"
                          className="block px-4 py-2 text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA]"
                        >
                          Customer Account
                        </a>
                        <a
                          href="/customer/orders"
                          className="block px-4 py-2 text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA]"
                        >
                          Order History &amp; Receipts
                        </a>
                        <a
                          href="/customer/prescriptions"
                          className="block px-4 py-2 text-xs font-semibold text-[#292B31] hover:bg-[#F2F9FF] hover:text-[#35ADFA]"
                        >
                          My Prescriptions
                        </a>
                        <a
                          href="/login"
                          className="block px-4 py-2 text-xs font-semibold text-[#666C78] hover:bg-[#F2F9FF] hover:text-[#35ADFA] border-t border-[#EEF2F7] mt-1 pt-2.5"
                        >
                          Sign In / Staff Login
                        </a>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <Link
                  to="/blog"
                  className={`transition-colors ${
                    location.pathname === '/blog' ? 'text-[#35ADFA]' : 'hover:text-[#35ADFA]'
                  }`}
                >
                  Blog
                </Link>

                <Link
                  to="/contact"
                  className={`transition-colors ${
                    location.pathname === '/contact' ? 'text-[#35ADFA]' : 'hover:text-[#35ADFA]'
                  }`}
                >
                  Contact Us
                </Link>
              </nav>
            </div>

            {/* Lower Row: Full Search Input + Signature #35ADFA Cart Block (Screenshot 2!) */}
            <div className="flex items-stretch h-12">
              <div className="relative flex-1 flex items-center" ref={searchRef}>
                <form onSubmit={handleSearchSubmit} className="w-full h-full flex items-center">
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Search for products, generic names, or SKU..."
                    aria-label="Search for products"
                    className="w-full h-full pl-8 pr-12 text-sm text-[#292B31] placeholder-[#949BA8] bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-11 p-1 text-[#949BA8] hover:text-[#292B31] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    aria-label="Search"
                    className="absolute right-4 text-[#292B31] hover:text-[#35ADFA] transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </form>

                {/* Live Autocomplete Suggestions Dropdown */}
                <AnimatePresence>
                  {searchFocused && searchQuery.trim().length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl shadow-elevated border border-[#E5ECF4] overflow-hidden z-50"
                    >
                      {suggestions.length > 0 ? (
                        <div className="divide-y divide-[#F1F5F9]">
                          {suggestions.map((item) => (
                            <Link
                              key={item.id}
                              to={`/medicine/${item.id}`}
                              onClick={() => setSearchFocused(false)}
                              className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F2F9FF] transition-colors"
                            >
                              <img
                                src={item.image}
                                alt={item.name}
                                onError={(e) => {
                                  e.currentTarget.src = '/images/medicines/generic-medicine.png';
                                }}
                                className="w-10 h-10 rounded-lg object-contain bg-[#F8FBFF] border border-[#EEF2F7] p-1 shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-[#292B31] truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-[#666C78] truncate">
                                  {item.categoryName} &middot;{' '}
                                  {item.stock > 0 ? 'In Stock' : 'Out of Stock'}
                                </p>
                              </div>
                              <span className="text-xs font-extrabold text-[#35ADFA] font-mono shrink-0">
                                {formatLkr(item.price)}
                              </span>
                            </Link>
                          ))}
                          <button
                            type="button"
                            onClick={handleSearchSubmit}
                            className="w-full px-4 py-2.5 text-center text-xs font-bold text-[#35ADFA] bg-[#F8FBFF] hover:bg-[#E8F4FF] transition-colors cursor-pointer"
                          >
                            View all results for &ldquo;{searchQuery}&rdquo; &rarr;
                          </button>
                        </div>
                      ) : (
                        <div className="p-4 text-center text-xs text-[#666C78]">
                          No products matching &ldquo;{searchQuery}&rdquo;
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Bright Blue Cart Block (Exact Screenshot 2!) */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setIsCartDrawerOpen(true)}
                aria-label="Open shopping cart"
                className="px-6 bg-[#35ADFA] hover:bg-[#1D96E8] text-white font-bold text-xs uppercase tracking-wide flex items-center gap-2.5 transition-colors cursor-pointer shrink-0"
              >
                <ShoppingBasket className="w-4 h-4" />
                <motion.span
                  key={`${totalItems}-${subtotal}`}
                  initial={{ scale: 0.92 }}
                  animate={{ scale: 1 }}
                  className="whitespace-nowrap"
                >
                  {totalItems} {totalItems === 1 ? 'ITEM' : 'ITEMS'} &ndash; {formatLkr(subtotal)}
                </motion.span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Header (< 1024px) */}
        <div className="lg:hidden py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex items-center gap-2.5">
              <BrandLogoMark className="w-9 h-9 shrink-0" />
              <div className="leading-none">
                <span className="block text-lg font-black tracking-[0.06em] text-[#202C39]">
                  MEDORA
                </span>
                <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#35ADFA] mt-0.5">
                  Pharmacy
                </span>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsWishlistDrawerOpen(true)}
                aria-label="Open wishlist"
                className="relative p-2 rounded-xl bg-[#F4F9FF] text-[#292B31] hover:text-[#35ADFA]"
              >
                <Heart className="w-5 h-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#35ADFA] text-white text-[10px] font-bold flex items-center justify-center">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCartDrawerOpen(true)}
                aria-label="Open cart"
                className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#35ADFA] text-white text-xs font-bold"
              >
                <ShoppingBasket className="w-4 h-4" />
                <span>{totalItems}</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                aria-label="Toggle mobile menu"
                className="p-2 rounded-xl border border-[#E5ECF4] text-[#292B31]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for products..."
              className="w-full h-10 pl-4 pr-10 rounded-full bg-[#F4F8FC] border border-[#E5ECF4] text-sm text-[#292B31] placeholder-[#949BA8] focus:outline-none focus:border-[#35ADFA] focus:bg-white"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-3 text-[#35ADFA]"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE_CLINICAL }}
            className="lg:hidden overflow-hidden border-t border-[#EAECEF] bg-white"
          >
            <div className="px-4 py-4 space-y-3 text-sm font-semibold text-[#292B31]">
              <Link to="/" className="block py-1.5 hover:text-[#35ADFA]">
                Home
              </Link>
              <Link to="/shop" className="block py-1.5 hover:text-[#35ADFA]">
                Shop All Medicines
              </Link>
              <Link to="/blog" className="block py-1.5 hover:text-[#35ADFA]">
                Blog &amp; Health Guides
              </Link>
              <Link to="/contact" className="block py-1.5 hover:text-[#35ADFA]">
                Contact Us
              </Link>

              <div className="pt-2 border-t border-[#EEF2F7] grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setIsUploadModalOpen(true);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#E8F4FF] text-[#107AC8] font-bold text-center"
                >
                  Upload Rx
                </button>
                <a
                  href="/login"
                  className="py-2.5 px-3 rounded-xl bg-[#292B31] text-white font-bold text-center"
                >
                  Login / Account
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
