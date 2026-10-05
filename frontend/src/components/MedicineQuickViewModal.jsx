import React, { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function MedicineQuickViewModal() {
  const { quickViewMedicine, setQuickViewMedicine, addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  if (!quickViewMedicine) return null;

  const handleAdd = () => {
    addToCart(quickViewMedicine, quantity);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
      setQuickViewMedicine(null);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity">
      <div
        className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={() => setQuickViewMedicine(null)}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Modal Header with Product Image */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 mb-6">
          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-50 overflow-hidden shrink-0 border border-slate-200/80 shadow-xs flex items-center justify-center">
            {quickViewMedicine.image ? (
              <img
                src={quickViewMedicine.image}
                alt={quickViewMedicine.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className={`w-full h-full ${quickViewMedicine.iconBg} flex items-center justify-center text-4xl`}>
                {quickViewMedicine.requiresPrescription ? '💊' : '🧴'}
              </div>
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              {quickViewMedicine.requiresPrescription ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                  ● Requires Prescription (Rx)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  ● Over-The-Counter (OTC)
                </span>
              )}
              <span className="text-xs text-slate-400 font-mono">
                SKU: {quickViewMedicine.sku}
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {quickViewMedicine.name}
            </h2>
            <p className="text-xs text-medical-700 font-bold uppercase tracking-wider">
              {quickViewMedicine.genericName} · {quickViewMedicine.dosageForm}
            </p>
          </div>
        </div>

        {/* Details Grid */}
        <div className="space-y-4 text-xs text-slate-700 mb-6">
          
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
            <h4 className="font-bold text-slate-900 mb-1">Clinical Overview</h4>
            <p className="text-slate-600 leading-relaxed">{quickViewMedicine.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-blue-50/60 rounded-2xl border border-blue-100">
              <h4 className="font-bold text-blue-900 mb-1">Recommended Dosage</h4>
              <p className="text-blue-800 leading-relaxed">{quickViewMedicine.dosageInstructions}</p>
            </div>

            <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-100">
              <h4 className="font-bold text-emerald-900 mb-1">Active Formula</h4>
              <p className="text-emerald-800 leading-relaxed">{quickViewMedicine.activeIngredients}</p>
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-200/80">
            <h4 className="font-bold text-amber-900 mb-1">Important Safety Warnings</h4>
            <p className="text-amber-800 leading-relaxed">{quickViewMedicine.warnings}</p>
          </div>

          <div className="flex items-center justify-between text-slate-500 pt-1">
            <span>Manufacturer: <strong>{quickViewMedicine.manufacturer}</strong></span>
            <span>Pack: <strong>{quickViewMedicine.packSize}</strong></span>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-xs text-slate-400 font-medium">Unit Price</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                Rs. {quickViewMedicine.price.toFixed(2)}
              </span>
              {quickViewMedicine.originalPrice > quickViewMedicine.price && (
                <span className="text-sm text-slate-400 line-through">
                  Rs. {quickViewMedicine.originalPrice.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Quantity */}
            <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                className="w-9 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold cursor-pointer"
                disabled={quantity <= 1}
              >
                -
              </button>
              <span className="w-10 text-center text-sm font-bold text-slate-800">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(prev => prev + 1)}
                className="w-9 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold cursor-pointer"
              >
                +
              </button>
            </div>

            {/* Add Button */}
            <button
              type="button"
              onClick={handleAdd}
              className={`flex-1 sm:flex-none px-6 h-10 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-medical-600 hover:bg-medical-700 text-white shadow-medical-600/25 active:scale-98'
              }`}
            >
              {justAdded ? (
                <>✓ Added to Cart!</>
              ) : (
                <>
                  <span>Add to Cart</span>
                  <span>(Rs. {(quickViewMedicine.price * quantity).toFixed(2)})</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
