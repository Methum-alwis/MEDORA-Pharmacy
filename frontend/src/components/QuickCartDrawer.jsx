import React from 'react';
import { useCart } from '../context/CartContext';

export default function QuickCartDrawer() {
  const {
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    tax,
    total,
    totalItems,
    hasPrescriptionItem,
    uploadedPrescriptions,
    setIsCheckoutModalOpen,
    setIsUploadModalOpen
  } = useCart();

  if (!isCartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      
      {/* Backdrop */}
      <div
        onClick={() => setIsCartDrawerOpen(false)}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div
          className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* Drawer Top Header */}
          <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-medical-50 text-medical-700 flex items-center justify-center font-bold text-base">
                🛒
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Your Medicine Cart
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} selected
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsCartDrawerOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              ✕
            </button>
          </div>

          {/* Rx Status Banner if Rx item in cart */}
          {hasPrescriptionItem && uploadedPrescriptions.length > 0 ? (
            <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 flex items-center justify-between text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</span>
                <span><strong>Prescription Verified:</strong> {uploadedPrescriptions[0].id}</span>
              </div>
              <button
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  setIsUploadModalOpen(true);
                }}
                className="font-bold underline text-emerald-800 hover:text-emerald-950 cursor-pointer"
              >
                View Rx →
              </button>
            </div>
          ) : hasPrescriptionItem && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <span className="text-amber-600 font-bold">⚠️</span>
                <span>Cart contains Rx medications.</span>
              </div>
              <button
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  setIsUploadModalOpen(true);
                }}
                className="font-bold underline text-amber-800 hover:text-amber-950 cursor-pointer"
              >
                Upload Rx →
              </button>
            </div>
          )}

          {/* Cart Item List / Empty State */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
            {cartItems.length > 0 ? (
              cartItems.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex gap-3.5 group">
                  
                  {/* Thumbnail / Product Image */}
                  <div className="w-13 h-13 rounded-xl bg-slate-50 overflow-hidden shrink-0 border border-slate-200/80 flex items-center justify-center">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className={`w-full h-full ${item.iconBg} flex items-center justify-center text-xl`}>
                        {item.requiresPrescription ? '💊' : '🧴'}
                      </div>
                    )}
                  </div>

                  {/* Item Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1 mb-0.5">
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                        {item.name}
                      </h4>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors text-xs p-1"
                        title="Remove item"
                      >
                        🗑
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 mb-1.5">
                      {item.requiresPrescription ? (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-sm bg-rose-50 text-rose-700 border border-rose-200">
                          Rx Required
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200">
                          OTC
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400 font-mono">{item.dosageForm}</span>
                    </div>

                    {/* Dosage Instructions Summary */}
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100 text-[11px] text-slate-600 mb-2">
                      <span className="font-semibold text-slate-700">Dosage: </span>
                      <span className="line-clamp-1">{item.dosageInstructions}</span>
                    </div>

                    {/* Quantity Controls & Line Total */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-xs cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-slate-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-xs cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 mr-1">
                          Rs. {item.price.toFixed(2)} × {item.quantity} =
                        </span>
                        <strong className="text-sm font-extrabold text-slate-900">
                          Rs. {(item.price * item.quantity).toFixed(2)}
                        </strong>
                      </div>
                    </div>

                  </div>
                </div>
              ))
            ) : (
              /* Functional Empty Cart State */
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-3xl mb-3">
                  🛍️
                </div>
                <h4 className="font-bold text-base text-slate-800 mb-1">
                  Your cart is empty
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mb-6 leading-relaxed">
                  Browse our interactive catalog or search for prescription and over-the-counter medications to add them here.
                </p>
                <button
                  onClick={() => setIsCartDrawerOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Explore Medicine Catalog
                </button>
              </div>
            )}
          </div>

          {/* Drawer Bottom Order Summary & Checkout Action */}
          {cartItems.length > 0 && (
            <div className="p-5 border-t border-slate-200 bg-slate-50/70 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItems} items):</span>
                  <span className="font-semibold text-slate-800">Rs. {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pharmacist Clinical Review:</span>
                  <span className="font-semibold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>In-Store Counter Pick-up:</span>
                  <span className="font-semibold text-emerald-600">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>Healthcare Tax (2.5%):</span>
                  <span className="font-semibold text-slate-800">Rs. {tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-extrabold text-slate-900">Total Amount:</span>
                  <strong className="text-lg font-black text-slate-900">
                    Rs. {total.toFixed(2)}
                  </strong>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCartDrawerOpen(false);
                    setIsCheckoutModalOpen(true);
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-medical-600 to-medical-700 hover:from-medical-700 hover:to-medical-800 text-white font-bold text-sm shadow-md shadow-medical-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                >
                  <span>Proceed to Checkout</span>
                  <span>→</span>
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
                  <span>🔒 Secured with 256-Bit SSL</span>
                  <span>·</span>
                  <span>Store Pick-up Ready in 15m</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
