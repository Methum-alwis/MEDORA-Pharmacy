import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ShoppingBag,
  X,
  Trash2,
  Minus,
  Plus,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';
import { EASE_CLINICAL } from '../utils/motionTokens';

export default function QuickCartDrawer() {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cartItems,
    updateQuantity,
    removeFromCart,
    subtotal,
    tax,
    total,
    totalItems,
    hasPrescriptionItem,
    uploadedPrescriptions,
    setIsCheckoutModalOpen,
    setIsUploadModalOpen,
  } = useCart();

  const prefersReduced = useReducedMotion();

  // Strictly require a VERIFIED prescription — REJECTED or PENDING cannot bypass Rx checkout
  const verifiedRx = uploadedPrescriptions.find(
    (rx) => rx.status === 'VERIFIED_READY' || rx.status === 'VERIFIED' || rx.status === 'APPROVED'
  );
  const rxCheckoutBlocked = hasPrescriptionItem && !verifiedRx;

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Animated Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setIsCartDrawerOpen(false)}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
          />

          {/* Slide-Over Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <motion.div
              initial={prefersReduced ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: 0.28, ease: EASE_CLINICAL }}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto w-screen max-w-md bg-white shadow-drawer flex flex-col justify-between overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-5 border-b border-[#EAECEF] bg-[#F2F9FF] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#35ADFA] text-white flex items-center justify-center shadow-soft">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#292B31] text-base">
                      Your Medicine Cart
                    </h3>
                    <p className="text-xs text-[#666C78] font-medium">
                      {totalItems} {totalItems === 1 ? 'item' : 'items'} selected
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCartDrawerOpen(false)}
                  aria-label="Close cart drawer"
                  className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Rx Validation Status Banner */}
              {hasPrescriptionItem && verifiedRx ? (
                <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-3 flex items-center justify-between text-xs text-emerald-950">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      <strong>Verified Rx Attached:</strong> {verifiedRx.id}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartDrawerOpen(false);
                      setIsUploadModalOpen(true);
                    }}
                    className="font-bold underline text-emerald-800 hover:text-emerald-950 cursor-pointer"
                  >
                    View Rx
                  </button>
                </div>
              ) : hasPrescriptionItem ? (
                <div className="bg-amber-50 border-b border-amber-200 px-4 py-3.5 text-xs text-amber-950">
                  <div className="flex items-start gap-2 mb-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-amber-900">
                        Approved Prescription Required
                      </strong>
                      <span className="text-amber-800 text-[11px] leading-snug">
                        Your cart includes prescription-only (Rx) medicine. Upload or sign in to use a pharmacist-verified prescription.
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsCartDrawerOpen(false);
                        setIsUploadModalOpen(true);
                      }}
                      className="flex-1 py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-soft transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Prescription</span>
                    </button>
                    <a
                      href="/customer/prescriptions"
                      className="py-2 px-3 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-bold text-xs"
                    >
                      My Rx Portal
                    </a>
                  </div>
                </div>
              ) : null}

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
                {cartItems.length > 0 ? (
                  cartItems.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex gap-3.5 group">
                      <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center p-1.5 shrink-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = '/images/medicines/generic-medicine.png';
                          }}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                              {item.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="text-slate-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-slate-500 truncate">
                              {item.categoryName}
                            </span>
                            {item.requiresPrescription && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold border border-rose-200">
                                Rx
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-slate-800">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <strong className="text-sm font-extrabold text-slate-900 font-mono">
                            {formatLkr(item.price * item.quantity)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                    <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3 border border-teal-100">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h4 className="font-extrabold text-base text-slate-900 mb-1">
                      Your medicine cart is empty
                    </h4>
                    <p className="text-xs text-slate-500 max-w-xs mb-6 leading-relaxed">
                      Browse our live inventory of genuine medicines, vitamins, and healthcare essentials to add items to your cart.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsCartDrawerOpen(false)}
                      className="px-6 py-2.5 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white font-bold text-xs shadow-soft transition-colors cursor-pointer"
                    >
                      Browse Catalogue
                    </button>
                  </div>
                )}
              </div>

              {/* Drawer Summary & Checkout CTA */}
              {cartItems.length > 0 && (
                <div className="p-5 border-t border-[#EAECEF] bg-[#F8FBFF] space-y-3">
                  <div className="space-y-1.5 text-xs text-[#666C78]">
                    <div className="flex justify-between">
                      <span>Subtotal ({totalItems} items)</span>
                      <span className="font-bold text-[#292B31] font-mono">{formatLkr(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated Service Tax (2.5%)</span>
                      <span className="font-bold text-[#292B31] font-mono">{formatLkr(tax)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E5ECF4] text-sm">
                      <span className="font-extrabold text-[#292B31]">Estimated Total</span>
                      <strong className="text-lg font-extrabold text-[#292B31] font-mono">
                        {formatLkr(total)}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={rxCheckoutBlocked}
                    onClick={() => {
                      if (rxCheckoutBlocked) return;
                      setIsCartDrawerOpen(false);
                      setIsCheckoutModalOpen(true);
                    }}
                    className={`w-full py-3.5 px-4 rounded-full font-bold text-xs sm:text-sm shadow-soft flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      rxCheckoutBlocked
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white'
                    }`}
                  >
                    <span>
                      {rxCheckoutBlocked
                        ? 'Approved Prescription Required'
                        : 'Proceed to Guided Checkout'}
                    </span>
                    {!rxCheckoutBlocked && <ArrowRight className="w-4 h-4" />}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#666C78]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#35ADFA]" />
                    <span>Final totals validated by MEDORA Pharmacy backend</span>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
