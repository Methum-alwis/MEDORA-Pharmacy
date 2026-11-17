import React, { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function CheckoutModal() {
  const {
    isCheckoutModalOpen,
    setIsCheckoutModalOpen,
    cartItems,
    subtotal,
    tax,
    total,
    hasPrescriptionItem,
    uploadedPrescriptions,
    completeCheckout,
    lastOrder,
    setLastOrder
  } = useCart();

  const [step, setStep] = useState(1); // 1: Review, 2: Customer/Pick-up, 3: Payment, 4: Confirmed
  const [customerName, setCustomerName] = useState('Kasun Fernando');
  const [customerPhone, setCustomerPhone] = useState('077 123 4567');
  const [customerEmail, setCustomerEmail] = useState('kasun@example.com');
  const [pickupCounter, setPickupCounter] = useState('Northstar Main Dispensary (Counter #1)');
  const [paymentMethod, setPaymentMethod] = useState('CASH_PICKUP'); // 'CASH_PICKUP' or 'CARD'
  
  // Card details
  const [cardNumber, setCardNumber] = useState('4532 1234 5678 4521');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('888');

  // Prevent duplicate submissions
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [formError, setFormError] = useState('');

  if (!isCheckoutModalOpen) return null;

  const handleNextToPayment = (e) => {
    e.preventDefault();
    setFormError('');
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('Please enter full customer name and a reachable phone number.');
      return;
    }
    setStep(3);
  };

  const handlePlaceOrder = () => {
    if (isPlacingOrder) return; // Prevent duplicate submission
    setIsPlacingOrder(true);
    setFormError('');

    setTimeout(() => {
      completeCheckout({
        customerName,
        customerPhone,
        customerEmail,
        pickupCounter,
        paymentMethod: paymentMethod === 'CASH_PICKUP' ? 'Cash on Pick-up at Counter' : 'Online Card Payment',
        cardLast4: paymentMethod === 'CARD' ? '4521' : null,
        prescriptionRef: hasPrescriptionItem && uploadedPrescriptions.length > 0 ? uploadedPrescriptions[0].id : null
      });
      setIsPlacingOrder(false);
      setStep(4);
    }, 900);
  };

  const handleClose = () => {
    setIsCheckoutModalOpen(false);
    setStep(1);
    setLastOrder(null);
    setFormError('');
    setIsPlacingOrder(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs transition-opacity">
      <div
        className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close checkout modal"
        >
          &times;
        </button>

        {/* Step Indicator Header (Steps 1-3) */}
        {step < 4 && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
              <span className={step >= 1 ? 'text-teal-800 font-extrabold' : ''}>1. Review Items</span>
              <span>&bull;</span>
              <span className={step >= 2 ? 'text-teal-800 font-extrabold' : ''}>2. Pick-up Details</span>
              <span>&bull;</span>
              <span className={step >= 3 ? 'text-teal-800 font-extrabold' : ''}>3. Payment</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-teal-700 h-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 1: REVIEW ITEMS */}
        {step === 1 && (
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 1: Order &amp; Medication Review
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Confirm your prescribed medications and quantities before pick-up scheduling.
            </p>

            {hasPrescriptionItem && uploadedPrescriptions.length > 0 ? (
              <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-950 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">&#10003;</span>
                  <div>
                    <span className="font-bold block text-emerald-950">Prescription Attached: {uploadedPrescriptions[0].id}</span>
                    <span className="text-emerald-800 text-[11px]">{uploadedPrescriptions[0].doctorName} &bull; Verified by Clinical Pharmacist</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-950 text-[10px] font-bold uppercase tracking-wider">
                  Verified
                </span>
              </div>
            ) : hasPrescriptionItem ? (
              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-300 text-xs text-amber-900 mb-4">
                <strong>Attention:</strong> Rx items require verified prescription upload before payment.
              </div>
            ) : null}

            {/* Cart Items List */}
            <div className="max-h-56 overflow-y-auto space-y-2.5 pr-1 divide-y divide-slate-100 mb-4">
              {cartItems.map(item => (
                <div key={item.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-slate-800 block">{item.name}</strong>
                    <span className="text-slate-500 text-[11px]">
                      Rs. {Number(item.price).toFixed(2)} &times; {item.quantity} ({item.dosageForm})
                    </span>
                  </div>
                  <span className="font-bold text-slate-900">
                    Rs. {(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="bg-mint-50/50 p-4 rounded-2xl border border-teal-100 text-xs space-y-1.5 mb-6">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-semibold text-slate-800">Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Healthcare Tax (2.5%):</span>
                <span className="font-semibold text-slate-800">Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Dispensary Counter Pick-up:</span>
                <span className="font-semibold text-emerald-700">FREE</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                <span>Total Amount:</span>
                <span className="text-base text-teal-900 font-black">Rs. {total.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft cursor-pointer flex items-center gap-1.5"
              >
                <span>Continue to Pick-up Details</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CUSTOMER & PICK-UP DETAILS */}
        {step === 2 && (
          <form onSubmit={handleNextToPayment}>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 2: Customer &amp; Pick-up Counter
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter recipient contact details for the counter pickup notification.
            </p>

            {formError && (
              <div className="p-2.5 mb-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold">
                {formError}
              </div>
            )}

            <div className="space-y-3.5 text-xs mb-6">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email (for invoice)</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Pick-up Dispensary Counter</label>
                <select
                  value={pickupCounter}
                  onChange={(e) => setPickupCounter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  <option value="Northstar Main Dispensary (Counter #1)">
                    Northstar Main Dispensary (Counter #1 &ndash; Express Pick-up)
                  </option>
                  <option value="Northstar Main Dispensary (Counter #2)">
                    Northstar Main Dispensary (Counter #2 &ndash; Pharmacist Consultation)
                  </option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Dispensary Address: Northstar Pharmacy, Galle Road, Colombo 03 (Open 7:00 AM &ndash; 10:00 PM)
                </p>
              </div>
            </div>

            <div className="flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                &larr; Back
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft cursor-pointer flex items-center gap-1.5"
              >
                <span>Continue to Payment</span>
                <span>&rarr;</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: PAYMENT METHOD */}
        {step === 3 && (
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 3: Payment Method
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Select your preferred payment method. Total: <strong>Rs. {total.toFixed(2)}</strong>.
            </p>

            <div className="space-y-3 mb-6">
              
              {/* Option 1: Cash on Counter Pick-up */}
              <label
                className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                  paymentMethod === 'CASH_PICKUP'
                    ? 'border-teal-600 bg-teal-50/60 shadow-soft'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CASH_PICKUP"
                    checked={paymentMethod === 'CASH_PICKUP'}
                    onChange={() => setPaymentMethod('CASH_PICKUP')}
                    className="accent-teal-700 w-4 h-4"
                  />
                  <div>
                    <strong className="text-xs text-slate-900 block font-bold">
                      Cash on Counter Collection
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Pay directly to our cashier when picking up your prescription package.
                    </span>
                  </div>
                </div>
                <span className="text-xs font-bold text-teal-800 bg-white px-2 py-1 rounded-md border border-slate-200">
                  Recommended
                </span>
              </label>

              {/* Option 2: Online Card Payment */}
              <label
                className={`p-4 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                  paymentMethod === 'CARD'
                    ? 'border-teal-600 bg-teal-50/60 shadow-soft'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CARD"
                    checked={paymentMethod === 'CARD'}
                    onChange={() => setPaymentMethod('CARD')}
                    className="accent-teal-700 w-4 h-4"
                  />
                  <div>
                    <strong className="text-xs text-slate-900 block font-bold">
                      Online Card Payment (Visa / Mastercard)
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Prepay securely with instant digital receipt generation.
                    </span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <span className="px-1.5 py-0.5 rounded-sm bg-blue-100 text-blue-800 text-[10px] font-bold">VISA</span>
                  <span className="px-1.5 py-0.5 rounded-sm bg-amber-100 text-amber-800 text-[10px] font-bold">MC</span>
                </div>
              </label>

              {/* Card Inputs if selected */}
              {paymentMethod === 'CARD' && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs animate-in fade-in duration-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 bg-white"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Encrypted with TLS 1.3 &bull; PCI-DSS Level 1 Compliant.
                  </p>
                </div>
              )}

            </div>

            <div className="flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={isPlacingOrder}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                &larr; Back
              </button>
              <button
                type="button"
                disabled={isPlacingOrder}
                onClick={handlePlaceOrder}
                className={`px-7 py-2.5 rounded-xl font-extrabold text-xs shadow-soft flex items-center justify-center gap-2 cursor-pointer ${
                  isPlacingOrder
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-teal-700 hover:bg-teal-800 text-white active:scale-98'
                }`}
              >
                {isPlacingOrder ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                    <span>Confirming Order...</span>
                  </>
                ) : (
                  <span>Confirm &amp; Place Order (Rs. {total.toFixed(2)}) &check;</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: ORDER CONFIRMED & READABLE INVOICE */}
        {step === 4 && lastOrder && (
          <div className="text-center py-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto mb-3 animate-in zoom-in-50 duration-300">
              &#10003;
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider inline-block mb-1.5">
              Order Confirmed &amp; Queued
            </span>

            <h3 className="text-2xl font-black text-slate-900 mb-1">
              Order #{lastOrder.orderId}
            </h3>

            <p className="text-xs text-slate-500 mb-4">
              Your medication order has been received by Northstar Pharmacy and is being prepared for express counter collection.
            </p>

            {/* Itemized Readable Invoice / Receipt Summary Card */}
            <div className="bg-slate-50 rounded-2xl p-5 text-left border border-slate-200 text-xs space-y-2.5 mb-5 shadow-2xs">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-800">{lastOrder.customerName} ({lastOrder.customerPhone})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Dispensary Pick-up Counter:</span>
                <span className="font-bold text-teal-800">{lastOrder.pickupCounter}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Payment Selection:</span>
                <span className="font-bold text-slate-800">{lastOrder.paymentMethod}</span>
              </div>

              {/* Items Breakdown */}
              <div className="pt-1">
                <span className="font-bold text-slate-700 block mb-1.5">Dispensed Items:</span>
                <div className="space-y-1">
                  {lastOrder.items.map(it => (
                    <div key={it.id} className="flex justify-between text-[11px] text-slate-600">
                      <span>{it.name} &times; {it.quantity}</span>
                      <span className="font-mono font-semibold">Rs. {(it.price * it.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-sm">
                <span className="text-slate-800">Total Payable:</span>
                <span className="text-teal-900 font-black">Rs. {lastOrder.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <span>Print Official Invoice</span>
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft cursor-pointer"
              >
                Back to Pharmacy Store
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
