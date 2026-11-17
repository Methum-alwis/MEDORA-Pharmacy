import React from 'react';
import { useCart } from '../context/CartContext';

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
    setIsUploadModalOpen
  } = useCart();

  if (!isCartDrawerOpen) return null;

  const hasVerifiedRx = uploadedPrescriptions.some(rx => rx.status === 'VERIFIED_READY' || rx.status === 'VERIFIED');
  const rxCheckoutBlocked = hasPrescriptionItem && !hasVerifiedRx;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      
      {/* Backdrop */}
      <div
        onClick={() => setIsCartDrawerOpen(false)}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div
          className="w-screen max-w-md bg-white shadow-drawer flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* Drawer Top Header */}
          <div className="p-5 border-b border-slate-200 bg-mint-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-base border border-teal-200 shadow-soft">
                <svg className="w-5 h-5 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Your Medicine Cart
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} in current session
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsCartDrawerOpen(false)}
              className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer"
              aria-label="Close cart drawer"
            >
              &times;
            </button>
          </div>

          {/* Rx Status Banner if Rx item in cart */}
          {hasPrescriptionItem && hasVerifiedRx ? (
            <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-3 flex items-center justify-between text-xs text-emerald-950">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">&#10003;</span>
                <span><strong>Prescription Attached:</strong> {uploadedPrescriptions[0].id}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  setIsUploadModalOpen(true);
                }}
                className="font-bold underline text-emerald-800 hover:text-emerald-950 cursor-pointer"
              >
                View Rx &rarr;
              </button>
            </div>
          ) : hasPrescriptionItem ? (
            <div className="bg-amber-50 border-b border-amber-300 px-4 py-3 text-xs text-amber-950">
              <div className="flex items-start gap-2 mb-2">
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">!</span>
                <div>
                  <strong className="block text-amber-900">Prescription Verification Required</strong>
                  <span className="text-amber-800 text-[11px]">
                    Your cart contains Rx medications. Sri Lanka pharmacy regulations require a verified doctor&apos;s prescription before checkout.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCartDrawerOpen(false);
                  setIsUploadModalOpen(true);
                }}
                className="w-full py-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-soft transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Upload Doctor&apos;s Prescription Now</span>
                <span>&rarr;</span>
              </button>
            </div>
          ) : null}

          {/* Cart Item List / Empty State */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
            {cartItems.length > 0 ? (
              cartItems.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex gap-3.5 group">
                  
                  {/* Thumbnail / Product Image */}
                  <div className="w-14 h-14 rounded-xl bg-slate-50 overflow-hidden shrink-0 border border-slate-200/80 flex items-center justify-center p-1">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                    ) : (
                      <div className={`w-full h-full ${item.iconBg || 'bg-teal-50 text-teal-800'} flex items-center justify-center text-sm font-bold`}>
                        {item.requiresPrescription ? 'Rx' : 'OTC'}
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-slate-900 group-hover:text-teal-800 transition-colors line-clamp-1">
                          {item.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Remove item"
                          aria-label={`Remove ${item.name}`}
                        >
                          &times;
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-500 font-medium">
                          {item.dosageForm}
                        </span>
                        {item.requiresPrescription && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-rose-50 text-rose-700 font-bold border border-rose-200">
                            Rx
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quantity Controls & Line Total */}
                    <div className="flex items-center justify-between mt-3 pt-2">
                      <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-xs cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          &minus;
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-slate-800">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-xs cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 mr-1">
                          Rs. {Number(item.price).toFixed(2)} &times; {item.quantity} =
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
                <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center text-2xl mb-3 border border-teal-100">
                  <svg className="w-8 h-8 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                </div>
                <h4 className="font-bold text-base text-slate-800 mb-1">
                  Your medicine cart is empty
                </h4>
                <p className="text-xs text-slate-500 max-w-xs mb-6 leading-relaxed">
                  Browse our certified catalogue or search for prescription and wellness products to add them to your cart.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCartDrawerOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft transition-colors cursor-pointer"
                >
                  Explore Medicine Catalog
                </button>
              </div>
            )}
          </div>

          {/* Drawer Bottom Order Summary & Checkout Action */}
          {cartItems.length > 0 && (
            <div className="p-5 border-t border-slate-200 bg-mint-50/40 space-y-3">
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal ({totalItems} items):</span>
                  <span className="font-semibold text-slate-800">Rs. {subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Clinical Pharmacist Review:</span>
                  <span className="font-semibold text-emerald-700">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>Colombo Dispensary Counter Pick-up:</span>
                  <span className="font-semibold text-emerald-700">FREE</span>
                </div>
                <div className="flex justify-between">
                  <span>Healthcare Service Tax (2.5%):</span>
                  <span className="font-semibold text-slate-800">Rs. {tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                  <span className="font-extrabold text-slate-900">Total Payable:</span>
                  <strong className="text-lg font-black text-slate-900">
                    Rs. {total.toFixed(2)}
                  </strong>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={rxCheckoutBlocked}
                  onClick={() => {
                    if (rxCheckoutBlocked) return;
                    setIsCartDrawerOpen(false);
                    setIsCheckoutModalOpen(true);
                  }}
                  className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm shadow-soft flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    rxCheckoutBlocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-teal-700 hover:bg-teal-800 text-white hover:shadow-card-hover active:scale-98'
                  }`}
                >
                  <span>{rxCheckoutBlocked ? 'Prescription Required Before Checkout' : 'Proceed to Guided Checkout'}</span>
                  {!rxCheckoutBlocked && <span>&rarr;</span>}
                </button>

                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
                  <span>Secured with 256-Bit SSL</span>
                  <span>&bull;</span>
                  <span>Counter Pick-up in 15 Mins</span>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
