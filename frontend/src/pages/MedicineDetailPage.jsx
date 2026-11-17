import React, { useEffect, useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  ShoppingCart,
  Check,
  Upload,
  Minus,
  Plus,
  PackageCheck,
  Calendar,
  FileText,
} from 'lucide-react';
import api from '../api/axiosConfig';
import Navbar from '../components/Navbar';
import TrustFooter from '../components/TrustFooter';
import MedicineCard from '../components/MedicineCard';
import PrescriptionUploadModal from '../components/PrescriptionUploadModal';
import MedicineQuickViewModal from '../components/MedicineQuickViewModal';
import QuickCartDrawer from '../components/QuickCartDrawer';
import CheckoutModal from '../components/CheckoutModal';
import { useCart } from '../context/CartContext';
import { normalizeMedicine, formatLkr } from '../utils/catalogHelpers';
import { AnimatedPage, FadeInSection } from '../components/MotionPrimitives';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const {
    medicines,
    addToCart,
    setIsUploadModalOpen,
    toastMessage,
  } = useCart();

  const [medicine, setMedicine] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLoading(true);
    setError('');
    setQty(1);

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
          setError('Medicine not found or currently inactive.');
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
    return medicines
      .filter((m) => m.id !== medicine.id && m.categoryId === medicine.categoryId)
      .slice(0, 4);
  }, [medicine, medicines]);

  const handleAdd = () => {
    if (!medicine || medicine.stock <= 0) return;
    addToCart(medicine, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <div className="min-h-screen bg-mint-50/30 flex flex-col font-sans text-slate-800 antialiased">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </Link>
            {medicine && (
              <>
                <span>/</span>
                <span>{medicine.categoryName}</span>
                <span>/</span>
                <span className="text-slate-800 font-bold truncate">{medicine.name}</span>
              </>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 h-96 rounded-3xl bg-white border border-slate-200 animate-pulse" />
              <div className="lg:col-span-7 h-96 rounded-3xl bg-white border border-slate-200 animate-pulse" />
            </div>
          ) : error || !medicine ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-card">
              <h1 className="text-2xl font-extrabold text-slate-900">Medicine Unavailable</h1>
              <p className="text-sm text-slate-500 mt-2">{error || 'This product could not be loaded.'}</p>
              <Link
                to="/"
                className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to Pharmacy Catalogue
              </Link>
            </div>
          ) : (
            <AnimatedPage>
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                {/* Left Image Stage */}
                <div className="lg:col-span-5 bg-gradient-to-b from-mint-50/70 via-slate-50 to-white p-8 sm:p-12 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-100 relative">
                  <div className="absolute top-5 left-5 flex flex-wrap gap-2">
                    {medicine.requiresPrescription ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Prescription Required (Rx)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Over-The-Counter (OTC)
                      </span>
                    )}
                  </div>

                  <img
                    src={medicine.image}
                    alt={medicine.name}
                    onError={(e) => {
                      e.currentTarget.src = '/images/medicines/generic-medicine.png';
                    }}
                    className="max-h-72 max-w-[85%] object-contain my-6"
                  />

                  <div className="w-full pt-4 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-500 font-mono">
                    <span>SKU: {medicine.sku}</span>
                    <span>{medicine.categoryName}</span>
                  </div>
                </div>

                {/* Right Clinical Details & Purchase Actions */}
                <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
                      {medicine.genericName}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                      {medicine.name}
                    </h1>

                    {/* Price & Stock Banner */}
                    <div className="mt-5 flex flex-wrap items-center gap-4 pb-5 border-b border-slate-100">
                      <span className="text-3xl font-extrabold text-slate-900 font-mono">
                        {formatLkr(medicine.price)}
                      </span>
                      {medicine.stock > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                          <PackageCheck className="w-4 h-4" />
                          In Stock ({medicine.stock} units available)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                          Out of Stock
                        </span>
                      )}
                      {(medicine.expiryDate || details?.nearestExpiryDate) && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-teal-600" />
                          Exp: {details?.nearestExpiryDate || medicine.expiryDate}
                        </span>
                      )}
                    </div>

                    {/* Description & Clinical Info */}
                    <p className="mt-5 text-sm text-slate-600 leading-relaxed">
                      {medicine.description}
                    </p>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                      <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-100">
                        <h3 className="font-bold text-teal-950 flex items-center gap-1.5 mb-1">
                          <FileText className="w-3.5 h-3.5 text-teal-700" />
                          Dosage &amp; Usage Guidance
                        </h3>
                        <p className="text-teal-900/90 leading-relaxed">
                          {medicine.dosageInstructions}
                        </p>
                      </div>
                      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                        <h3 className="font-bold text-amber-950 flex items-center gap-1.5 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                          Safety Precautions
                        </h3>
                        <p className="text-amber-900/90 leading-relaxed">
                          {medicine.warnings}
                        </p>
                      </div>
                    </div>

                    {/* Rx Warning Callout */}
                    {medicine.requiresPrescription && (
                      <div className="mt-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-rose-900">
                          <strong className="block font-bold">
                            Valid Doctor&apos;s Prescription Required
                          </strong>
                          <span>
                            This medicine requires licensed pharmacist verification. Rejected or unapproved prescriptions cannot be used to complete checkout.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsUploadModalOpen(true)}
                          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Upload Rx
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Purchase Action Row */}
                  <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <div className="flex items-center justify-between sm:justify-start border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                      <button
                        type="button"
                        disabled={qty <= 1 || medicine.stock <= 0}
                        onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                        aria-label="Decrease quantity"
                        className="w-11 h-12 flex items-center justify-center text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center text-sm font-extrabold text-slate-900">
                        {qty}
                      </span>
                      <button
                        type="button"
                        disabled={medicine.stock <= 0 || qty >= medicine.stock}
                        onClick={() => setQty((prev) => Math.min(medicine.stock, prev + 1))}
                        aria-label="Increase quantity"
                        className="w-11 h-12 flex items-center justify-center text-slate-700 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <motion.button
                      whileTap={medicine.stock <= 0 || prefersReduced ? undefined : { scale: 0.98 }}
                      type="button"
                      disabled={medicine.stock <= 0}
                      onClick={handleAdd}
                      className={`flex-1 h-12 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        added
                          ? 'bg-emerald-600 text-white'
                          : medicine.stock <= 0
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-teal-700 hover:bg-teal-800 text-white shadow-soft'
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          <span>
                            Add to Cart &middot; {formatLkr(medicine.price * qty)}
                          </span>
                        </>
                      )}
                    </motion.button>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>
                      Dispensed from NMRA Licensed Northstar Pharmacy, Colombo &middot; Batch-tracked inventory
                    </span>
                  </div>
                </div>
              </div>

              {/* Related Medicines */}
              {related.length > 0 && (
                <FadeInSection className="mt-14">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">
                    More in {medicine.categoryName}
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

      <TrustFooter />

      <PrescriptionUploadModal />
      <MedicineQuickViewModal />
      <QuickCartDrawer />
      <CheckoutModal />

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-800 text-xs sm:text-sm font-semibold">
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold">
              &#10003;
            </span>
            <span>{toastMessage.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
