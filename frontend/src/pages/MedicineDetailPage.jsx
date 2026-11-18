import React, { useEffect, useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ZoomIn,
  X,
  Heart,
  ShoppingBasket,
  Check,
  Upload,
  Minus,
  Plus,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Ban,
} from 'lucide-react';
import api from '../api/axiosConfig';
import Navbar from '../components/Navbar';
import TrustFooter from '../components/TrustFooter';
import MedicineCard from '../components/MedicineCard';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import { useCart } from '../context/CartContext';
import { normalizeMedicine, formatLkr, getStockAvailability } from '../utils/catalogHelpers';
import { AnimatedPage, FadeInSection } from '../components/MotionPrimitives';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const {
    medicines,
    addToCart,
    toggleWishlist,
    isWishlisted,
    openPrescriptionVerification,
    toastMessage,
  } = useCart();

  const [medicine, setMedicine] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeTab, setActiveTab] = useState('details');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [hoverZoom, setHoverZoom] = useState({ active: false, x: 50, y: 50 });
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLoading(true);
    setError('');
    setQty(1);
    setActiveTab('details');

    Promise.all([
      api.get(`/inventory/${id}`),
      api.get(`/inventory/${id}/details`).catch(() => ({ data: null })),
    ])
      .then(([medRes, detRes]) => {
        if (!active) return;
        setMedicine(normalizeMedicine(medRes.data));
        setDetails(detRes.data);
      })
      .catch(() => {
        if (!active) return;
        const cached = medicines.find((m) => String(m.id) === String(id));
        if (cached) {
          setMedicine(cached);
        } else {
          setError('Medicine not found or currently unavailable.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, medicines]);

  const related = useMemo(() => {
    if (!medicine) return [];
    const sameCat = medicines.filter(
      (m) => m.id !== medicine.id && m.categoryId === medicine.categoryId
    );
    if (sameCat.length >= 4) return sameCat.slice(0, 4);
    const others = medicines.filter(
      (m) => m.id !== medicine.id && m.categoryId !== medicine.categoryId
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [medicine, medicines]);

  const handleAdd = () => {
    if (!medicine || medicine.stock <= 0) return;
    if (medicine.requiresPrescription) {
      openPrescriptionVerification(medicine, qty);
      return;
    }
    addToCart(medicine, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1300);
  };

  const handleMouseMove = (e) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setHoverZoom({ active: true, x, y });
  };

  const wishlisted = medicine ? isWishlisted(medicine.id) : false;
  const stockStatus = medicine ? getStockAvailability(medicine) : null;
  const isOutOfStock = stockStatus?.state === 'out';

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-[#292B31] antialiased overflow-x-hidden">
      <Navbar />

      {/* Reference Light-Blue Centered Title & Breadcrumb Banner (EXACT Screenshot 1!) */}
      <div className="bg-[#E8F4FF] py-10 px-4 text-center border-b border-[#D8ECFE]">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#292B31] tracking-tight">
          {medicine ? medicine.name : loading ? 'Loading Product...' : 'Product Unavailable'}
        </h1>
        <nav aria-label="Breadcrumb" className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-[#666C78]">
          <Link to="/" className="hover:text-[#35ADFA]">
            Home
          </Link>
          <span>&rsaquo;</span>
          <Link to="/shop" className="hover:text-[#35ADFA]">
            Shop
          </Link>
          {medicine && (
            <>
              <span>&rsaquo;</span>
              <span>{medicine.categoryName}</span>
              <span>&rsaquo;</span>
              <span className="font-bold text-[#292B31]">{medicine.name}</span>
            </>
          )}
        </nav>
      </div>

      <main className="flex-1 py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-6 h-[420px] rounded-2xl bg-[#F4F9FF] animate-pulse" />
              <div className="lg:col-span-6 h-[420px] rounded-2xl bg-[#F4F9FF] animate-pulse" />
            </div>
          ) : error || !medicine ? (
            <div className="rounded-3xl border border-[#EAECEF] p-12 text-center">
              <h2 className="text-xl font-extrabold text-[#292B31]">Medicine Not Found</h2>
              <p className="text-sm text-[#666C78] mt-2">{error}</p>
              <Link
                to="/shop"
                className="inline-block mt-6 px-6 py-2.5 rounded-full bg-[#35ADFA] text-white text-xs font-bold"
              >
                Return to Shop
              </Link>
            </div>
          ) : (
            <AnimatedPage>
              {/* Two-Column Reference Layout (EXACT Screenshot 1 Proportions!) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                {/* Left Column: Large Clean Product Image with Smooth Hover Zoom & Lightbox */}
                <div className="lg:col-span-6">
                  <div
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => setHoverZoom({ active: false, x: 50, y: 50 })}
                    onClick={() => setZoomOpen(true)}
                    className="relative bg-white rounded-3xl border border-[#EEF2F7] p-8 sm:p-12 h-[380px] sm:h-[460px] flex items-center justify-center overflow-hidden cursor-zoom-in shadow-soft"
                  >
                    {/* Top-right Magnifying Glass Button (Matches Screenshot 1!) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomOpen(true);
                      }}
                      aria-label="Zoom product image"
                      className="absolute top-5 right-5 z-10 w-10 h-10 rounded-full bg-white hover:bg-[#E8F4FF] text-[#666C78] hover:text-[#35ADFA] border border-[#EAECEF] flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>

                    <img
                      src={medicine.image}
                      alt={medicine.name}
                      onError={(e) => {
                        e.currentTarget.src = '/images/medicines/generic-medicine.png';
                      }}
                      style={
                        hoverZoom.active && !prefersReduced
                          ? {
                              transform: 'scale(1.45)',
                              transformOrigin: `${hoverZoom.x}% ${hoverZoom.y}%`,
                            }
                          : undefined
                      }
                      className="max-h-full max-w-[85%] object-contain transition-transform duration-200 ease-out"
                    />
                  </div>
                </div>

                {/* Right Column: Title, Real Availability Bar, Price, Qty, #35ADFA Add To Cart, Wishlist, SKU */}
                <div className="lg:col-span-6 space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {medicine.requiresPrescription ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[11px] font-bold">
                          Prescription Required (Rx)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E8F4FF] text-[#107AC8] text-[11px] font-bold">
                          Over-The-Counter (OTC)
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#949BA8]">
                        {medicine.genericName}
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#292B31] tracking-tight">
                      {medicine.name}
                    </h2>
                  </div>

                  {/* Price */}
                  <div className="text-2xl font-extrabold text-[#292B31] font-mono">
                    {formatLkr(medicine.price)}
                  </div>

                  {/* Minimal Stock Availability Indicator (Real Backend Inventory Status) */}
                  {stockStatus && (
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#666C78]">Availability:</span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${stockStatus.badgeClass}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${stockStatus.dotClass}`} />
                        <span>{stockStatus.label}</span>
                      </span>
                    </div>
                  )}

                  {/* Description */}
                  <p className="text-sm text-[#666C78] leading-relaxed pb-4 border-b border-[#EEF2F7]">
                    {medicine.description}
                  </p>

                  {/* Rx Notice when Prescription Required */}
                  {medicine.requiresPrescription && (
                    <div className="p-4 rounded-2xl bg-[#FFF5F5] border border-[#FECACA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-[#991B1B]">
                        <strong className="block font-bold">Doctor&apos;s Prescription Required</strong>
                        <span>Pharmacist verification is mandatory before dispensing or checkout.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPrescriptionVerification(medicine, qty)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Rx</span>
                      </button>
                    </div>
                  )}

                  {/* Quantity + Signature #35ADFA Action Button + Wishlist Heart */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-[#666C78]">Quantity:</span>
                      <div className="inline-flex items-center rounded-full border border-[#E5ECF4] bg-[#F8FBFF] overflow-hidden">
                        <button
                          type="button"
                          disabled={qty <= 1 || isOutOfStock}
                          onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                          aria-label="Decrease quantity"
                          className="w-9 h-9 flex items-center justify-center text-[#292B31] hover:bg-[#E8F4FF] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center text-sm font-bold text-[#292B31]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={isOutOfStock || qty >= medicine.stock}
                          onClick={() => setQty((prev) => Math.min(medicine.stock, prev + 1))}
                          aria-label="Increase quantity"
                          className="w-9 h-9 flex items-center justify-center text-[#292B31] hover:bg-[#E8F4FF] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <motion.button
                        whileHover={!isOutOfStock && !prefersReduced ? { y: -1 } : undefined}
                        whileTap={!isOutOfStock && !prefersReduced ? { scale: 0.97 } : undefined}
                        type="button"
                        disabled={isOutOfStock}
                        onClick={handleAdd}
                        className={`inline-flex items-center justify-center gap-2 px-8 h-12 rounded-full font-bold text-sm shadow-card transition-colors ${
                          added
                            ? 'bg-emerald-500 text-white cursor-pointer'
                            : isOutOfStock
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            : medicine.requiresPrescription
                            ? 'bg-[#F0F8FF] hover:bg-[#35ADFA] text-[#0F6CBD] hover:text-white border border-[#B8E1FF] hover:border-[#35ADFA] cursor-pointer'
                            : 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white cursor-pointer'
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Added To Cart</span>
                          </>
                        ) : isOutOfStock ? (
                          <>
                            <Ban className="w-4 h-4" />
                            <span>Out of Stock</span>
                          </>
                        ) : medicine.requiresPrescription ? (
                          <>
                            <FileCheck2 className="w-4 h-4" />
                            <span>Upload Prescription for Verification</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBasket className="w-4 h-4" />
                            <span>Add To Cart</span>
                          </>
                        )}
                      </motion.button>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(medicine)}
                        aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                        className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          wishlisted
                            ? 'bg-[#EF4444] border-[#EF4444] text-white'
                            : 'bg-white border-[#E5ECF4] text-[#666C78] hover:text-[#35ADFA] hover:border-[#35ADFA]'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Clean Metadata Block (Exact Screenshot 1 Bottom Right!) */}
                  <div className="pt-5 border-t border-[#EEF2F7] space-y-2 text-xs text-[#666C78]">
                    <p>
                      <strong className="text-[#292B31] font-bold">SKU:</strong>{' '}
                      <span className="font-mono">{medicine.sku}</span>
                    </p>
                    <p>
                      <strong className="text-[#292B31] font-bold">Category:</strong>{' '}
                      <span>{medicine.categoryName}</span>
                    </p>
                    <p>
                      <strong className="text-[#292B31] font-bold">Dispensation:</strong>{' '}
                      <span>
                        {medicine.requiresPrescription
                          ? 'Prescription Medicine (Rx)'
                          : 'Over-The-Counter (OTC)'}
                      </span>
                    </p>
                    {(medicine.expiryDate || details?.nearestExpiryDate) && (
                      <p>
                        <strong className="text-[#292B31] font-bold">Batch Expiry:</strong>{' '}
                        <span>{details?.nearestExpiryDate || medicine.expiryDate}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Clinical Information Tabs */}
              <div className="mt-14 border-t border-[#EAECEF] pt-8">
                <div className="flex flex-wrap gap-6 border-b border-[#EAECEF] mb-6">
                  {[
                    { id: 'details', label: 'Product Details' },
                    { id: 'safety', label: 'Dosage & Safety' },
                    { id: 'dispensing', label: 'Dispensing & Pick-Up' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                        activeTab === t.id
                          ? 'text-[#35ADFA] border-[#35ADFA]'
                          : 'text-[#666C78] border-transparent hover:text-[#292B31]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'details' && (
                  <div className="text-sm text-[#555B66] leading-relaxed max-w-3xl space-y-2">
                    <p>{medicine.description}</p>
                    <p>
                      <strong className="text-[#292B31]">Active Formulation:</strong>{' '}
                      {medicine.activeIngredients}
                    </p>
                  </div>
                )}

                {activeTab === 'safety' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
                    <div className="p-5 rounded-2xl bg-[#F2F9FF] border border-[#D6EBFD]">
                      <h4 className="text-sm font-bold text-[#292B31] mb-1.5">Usage Guidance</h4>
                      <p className="text-xs sm:text-sm text-[#555B66] leading-relaxed">
                        {medicine.dosageInstructions}
                      </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A]">
                      <h4 className="text-sm font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        Precautions
                      </h4>
                      <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
                        {medicine.warnings}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'dispensing' && (
                  <div className="flex items-start gap-3 p-5 rounded-2xl bg-[#F8FBFF] border border-[#E5ECF4] max-w-3xl text-sm text-[#555B66]">
                    <ShieldCheck className="w-5 h-5 text-[#35ADFA] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Dispensed directly from MEDORA Main Dispensary, Colombo (NMRA Reg #PH-2026-0881). All stock is FEFO batch-rotated and verified by licensed pharmacists.
                    </p>
                  </div>
                )}
              </div>

              {/* Related Products */}
              {related.length > 0 && (
                <FadeInSection className="mt-14 pt-10 border-t border-[#EAECEF]">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#292B31] mb-6">
                    Related Products
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {related.map((item) => (
                      <MedicineCard key={item.id} medicine={item} />
                    ))}
                  </div>
                </FadeInSection>
              )}
            </AnimatedPage>
          )}
        </div>
      </main>

      {/* Lightbox Image Zoom Modal */}
      <AnimatePresence>
        {zoomOpen && medicine && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 bg-[#292B31]/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom view"
              className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white text-[#292B31] flex items-center justify-center shadow-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              src={medicine.image}
              alt={medicine.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-[90vw] object-contain bg-white rounded-3xl p-8 shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <TrustFooter />

      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <WishlistDrawer />
      <CheckoutModal />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#292B31] text-white shadow-xl text-xs sm:text-sm font-semibold">
              <span className="w-5 h-5 rounded-full bg-[#35ADFA] text-white flex items-center justify-center text-xs font-bold">
                ✓
              </span>
              <span>{toastMessage.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
