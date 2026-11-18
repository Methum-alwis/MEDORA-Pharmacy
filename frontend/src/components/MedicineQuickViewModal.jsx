import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ShoppingCart, Check, Minus, Plus, ArrowUpRight, AlertTriangle, FileCheck2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr, getStockAvailability } from '../utils/catalogHelpers';
import { EASE_CLINICAL } from '../utils/motionTokens';

export default function MedicineQuickViewModal() {
  const {
    quickViewMedicine,
    setQuickViewMedicine,
    addToCart,
    openPrescriptionVerification,
  } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setQuantity(1);
    setJustAdded(false);
  }, [quickViewMedicine?.id]);

  const stockStatus = quickViewMedicine ? getStockAvailability(quickViewMedicine) : null;
  const isOutOfStock = stockStatus?.state === 'out';

  const handleAction = () => {
    if (!quickViewMedicine || isOutOfStock) return;
    if (quickViewMedicine.requiresPrescription) {
      const med = quickViewMedicine;
      const qty = quantity;
      setQuickViewMedicine(null);
      openPrescriptionVerification(med, qty);
      return;
    }
    addToCart(quickViewMedicine, quantity);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
      setQuickViewMedicine(null);
    }, 800);
  };

  return (
    <AnimatePresence>
      {quickViewMedicine && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setQuickViewMedicine(null)}
          className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_CLINICAL }}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setQuickViewMedicine(null)}
              aria-label="Close details modal"
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-6">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-center shrink-0">
                <img
                  src={quickViewMedicine.image}
                  alt={quickViewMedicine.name}
                  onError={(e) => {
                    e.currentTarget.src = '/images/medicines/generic-medicine.png';
                  }}
                  className="max-h-24 max-w-full object-contain"
                />
              </div>

              <div className="flex-1 text-center sm:text-left pr-6">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
                  {quickViewMedicine.requiresPrescription ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      Rx Required
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Over-The-Counter
                    </span>
                  )}
                  <span className="text-xs text-slate-400 font-mono">
                    SKU: {quickViewMedicine.sku}
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {quickViewMedicine.name}
                </h2>
                <p className="text-xs text-teal-800 font-bold uppercase tracking-wider mt-0.5">
                  {quickViewMedicine.genericName} &bull; {quickViewMedicine.categoryName}
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-700 mb-6">
              <div className="p-3.5 bg-mint-50/60 rounded-2xl border border-teal-100">
                <h4 className="font-bold text-slate-900 mb-1">Clinical Overview</h4>
                <p className="text-slate-600 leading-relaxed">{quickViewMedicine.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-teal-50/60 rounded-2xl border border-teal-100">
                  <h4 className="font-bold text-teal-900 mb-1">Usage &amp; Dosage</h4>
                  <p className="text-teal-800 leading-relaxed">{quickViewMedicine.dosageInstructions}</p>
                </div>

                <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-200">
                  <h4 className="font-bold text-amber-900 flex items-center gap-1 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Safety Precautions
                  </h4>
                  <p className="text-amber-800 leading-relaxed">{quickViewMedicine.warnings}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-2">
                  <span>Availability:</span>
                  {stockStatus && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${stockStatus.badgeClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${stockStatus.dotClass}`} />
                      <span>{stockStatus.label}</span>
                    </span>
                  )}
                </span>
                <Link
                  to={`/medicine/${quickViewMedicine.id}`}
                  onClick={() => setQuickViewMedicine(null)}
                  className="inline-flex items-center gap-1 font-bold text-[#107AC8] hover:text-[#35ADFA]"
                >
                  <span>Open Full Product Page</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 font-medium block">Unit Price</span>
                <span className="text-2xl font-extrabold text-slate-900 font-mono">
                  {formatLkr(quickViewMedicine.price)}
                </span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    disabled={quantity <= 1 || isOutOfStock}
                    aria-label="Decrease quantity"
                    className="w-9 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-slate-800">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((prev) => Math.min(quickViewMedicine.stock || 99, prev + 1))
                    }
                    disabled={isOutOfStock || quantity >= quickViewMedicine.stock}
                    aria-label="Increase quantity"
                    className="w-9 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAction}
                  className={`flex-1 sm:flex-none px-6 h-10 rounded-full font-bold text-xs flex items-center justify-center gap-2 shadow-soft transition-colors cursor-pointer ${
                    justAdded
                      ? 'bg-emerald-500 text-white'
                      : isOutOfStock
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : quickViewMedicine.requiresPrescription
                      ? 'bg-[#F0F8FF] hover:bg-[#35ADFA] text-[#0F6CBD] hover:text-white border border-[#B8E1FF]'
                      : 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white'
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Added</span>
                    </>
                  ) : isOutOfStock ? (
                    <span>Out of Stock</span>
                  ) : quickViewMedicine.requiresPrescription ? (
                    <>
                      <FileCheck2 className="w-4 h-4" />
                      <span>Upload Prescription &middot; {formatLkr(quickViewMedicine.price * quantity)}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add to Cart &middot; {formatLkr(quickViewMedicine.price * quantity)}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
