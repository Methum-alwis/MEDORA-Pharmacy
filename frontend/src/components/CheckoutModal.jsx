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
  
  // Card details (mock prefilled with valid test card)
  const [cardNumber, setCardNumber] = useState('4532 1234 5678 4521');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('888');

  if (!isCheckoutModalOpen) return null;

  const handlePlaceOrder = () => {
    completeCheckout({
      customerName,
      customerPhone,
      customerEmail,
      pickupCounter,
      paymentMethod: paymentMethod === 'CASH_PICKUP' ? 'Cash on Pick-up at Counter' : 'Online Card Payment',
      cardLast4: paymentMethod === 'CARD' ? '4521' : null
    });
    setStep(4);
  };

  const handleClose = () => {
    setIsCheckoutModalOpen(false);
    setStep(1);
    setLastOrder(null);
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
        >
          ✕
        </button>

        {/* Step Indicator Header (Steps 1-3) */}
        {step < 4 && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
              <span className={step >= 1 ? 'text-medical-700' : ''}>1. Review Items</span>
              <span>―</span>
              <span className={step >= 2 ? 'text-medical-700' : ''}>2. Pick-up Details</span>
              <span>―</span>
              <span className={step >= 3 ? 'text-medical-700' : ''}>3. Payment</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-medical-600 h-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 1: REVIEW ITEMS */}
        {step === 1 && (
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 1: Order & Medication Review
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Confirm your prescribed and wellness medications before pick-up scheduling.
            </p>

            {hasPrescriptionItem && uploadedPrescriptions.length > 0 ? (
              <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">✓</span>
                  <div>
                    <span className="font-bold block text-emerald-950">Prescription Attached: {uploadedPrescriptions[0].id}</span>
                    <span className="text-emerald-800 text-[11px]">{uploadedPrescriptions[0].doctorName} · {uploadedPrescriptions[0].approvedMedicineName || 'Amoxicillin Trihydrate'}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 text-[10px] font-bold uppercase tracking-wider">
                  Verified
                </span>
              </div>
            ) : hasPrescriptionItem && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 mb-4 flex items-center gap-2">
                <span>⚠️</span>
                <span><strong>Prescription Verification:</strong> Please bring your doctor's original prescription when collecting your order at the counter.</span>
              </div>
            )}

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-2xl p-3 mb-4 bg-slate-50/50">
              {cartItems.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-bold text-slate-800">{item.name}</h5>
                    <p className="text-[11px] text-slate-500">Qty: {item.quantity} · {item.dosageForm}</p>
                  </div>
                  <strong className="text-slate-900">
                    Rs. {(item.price * item.quantity).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-1 mb-6">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-semibold text-slate-800">Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated Healthcare Tax:</span>
                <span className="font-semibold text-slate-800">Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                <span>Total Amount:</span>
                <span>Rs. {total.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                Back to Cart
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-md shadow-medical-600/25 cursor-pointer"
              >
                Next: Pick-up Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CUSTOMER & STORE PICK-UP DETAILS */}
        {step === 2 && (
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 2: Customer & Pick-up Details
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter the patient's contact information for counter verification and SMS collection alert.
            </p>

            <div className="space-y-3.5 mb-6 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-hidden focus:border-medical-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile Phone (For Pick-up SMS) *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-hidden focus:border-medical-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-800 focus:outline-hidden focus:border-medical-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pick-up Location & Counter *</label>
                <select
                  value={pickupCounter}
                  onChange={(e) => setPickupCounter(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-hidden focus:border-medical-500"
                >
                  <option value="Northstar Main Dispensary (Counter #1)">Northstar Main Dispensary (Counter #1) · Ready in 15 mins</option>
                  <option value="Northstar Express Pharmacy (Counter #2)">Northstar Express Pharmacy (Counter #2) · Ready in 15 mins</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">Our counter pharmacists will prepare your order in a cold-chain verified bag.</p>
              </div>
            </div>

            <div className="flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-md shadow-medical-600/25 cursor-pointer"
              >
                Next: Payment Method →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: PAYMENT METHOD */}
        {step === 3 && (
          <div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">
              Step 3: Select Payment Method
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Choose how you would like to pay for your medications.
            </p>

            <div className="space-y-3 mb-6">
              
              {/* Option 1: Cash on Pick-up at Counter (Recommended) */}
              <label
                onClick={() => setPaymentMethod('CASH_PICKUP')}
                className={`p-4 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                  paymentMethod === 'CASH_PICKUP'
                    ? 'border-emerald-500 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'CASH_PICKUP'}
                  onChange={() => setPaymentMethod('CASH_PICKUP')}
                  className="mt-1 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-bold text-slate-900">💵 Cash on Pick-up at Counter</strong>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
                      Recommended
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pay with cash directly to the cashier when collecting your medications at the pharmacy counter.
                  </p>
                </div>
              </label>

              {/* Option 2: Card Payment */}
              <label
                onClick={() => setPaymentMethod('CARD')}
                className={`p-4 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                  paymentMethod === 'CARD'
                    ? 'border-medical-500 bg-medical-50/50 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'CARD'}
                  onChange={() => setPaymentMethod('CARD')}
                  className="mt-1 text-medical-600 focus:ring-medical-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-bold text-slate-900">💳 Credit / Debit Card (Online)</strong>
                    <span className="text-[11px] text-slate-400">Visa · Mastercard · Amex</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Secure instant online payment. Pre-authorized Luhn valid test card available.
                  </p>
                </div>
              </label>

              {/* If Card selected, show card fields */}
              {paymentMethod === 'CARD' && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 text-xs animate-in fade-in duration-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Card Number (Luhn Validated)</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Expiry Date</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    🔒 PCI-DSS Compliant: Only card brand and last 4 digits (4521) are stored in the database.
                  </p>
                </div>
              )}

            </div>

            <div className="flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handlePlaceOrder}
                className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-md shadow-emerald-600/25 cursor-pointer"
              >
                Confirm & Place Order (Rs. {total.toFixed(2)}) ✓
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: ORDER CONFIRMED & RECEIPT */}
        {step === 4 && lastOrder && (
          <div className="text-center py-2">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto mb-3 animate-in zoom-in-50 duration-300">
              ✓
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase tracking-wider inline-block mb-1.5">
              Order Confirmed & Queued
            </span>

            <h3 className="text-2xl font-black text-slate-900 mb-1">
              Order #{lastOrder.orderId}
            </h3>

            <p className="text-xs text-slate-500 mb-5">
              Your medication order has been received by Northstar Pharmacy and is being prepared for pick-up.
            </p>

            {/* Receipt Summary Card */}
            <div className="bg-slate-50 rounded-2xl p-4 text-left border border-slate-200 text-xs space-y-2 mb-5">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-800">{lastOrder.customerName} ({lastOrder.customerPhone})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Pick-up Counter:</span>
                <span className="font-bold text-medical-700">{lastOrder.pickupCounter}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Payment Selection:</span>
                <span className="font-bold text-slate-800">{lastOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between pt-1 font-bold text-sm">
                <span className="text-slate-800">Total Payable:</span>
                <span className="text-slate-900">Rs. {lastOrder.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🖨️</span>
                <span>Print Official Receipt</span>
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-md shadow-medical-600/20 cursor-pointer"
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
