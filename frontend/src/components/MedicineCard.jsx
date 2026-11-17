import React, { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function MedicineCard({ medicine }) {
  const { addToCart, setQuickViewMedicine } = useCart();
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [qty, setQty] = useState(1);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    addToCart(medicine, qty);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1200);
  };

  const isLowStock = medicine.stock > 0 && medicine.stock <= 25;
  const isOutOfStock = medicine.stock === 0;

  return (
    <article
      onClick={() => setQuickViewMedicine(medicine)}
      className="group relative bg-white rounded-2xl border border-slate-200/90 hover:border-teal-400 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer hover:-translate-y-1"
    >
      {/* Top badges bar */}
      <div className="p-4 pb-2 flex items-start justify-between gap-2">
        
        {/* Prescription Requirement Badge */}
        {medicine.requiresPrescription ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            <span>Rx Required</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Over-The-Counter</span>
          </span>
        )}

        {/* Stock Badge */}
        {isOutOfStock ? (
          <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
            Out of Stock
          </span>
        ) : isLowStock ? (
          <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-300">
            Low Stock ({medicine.stock} left)
          </span>
        ) : (
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
            In Stock ({medicine.stock})
          </span>
        )}
      </div>

      {/* Product Image Container - Fixed height with object-contain to strictly prevent distortion */}
      <div className="relative h-48 w-full bg-slate-50/70 overflow-hidden flex items-center justify-center p-3 border-y border-slate-100">
        {medicine.image ? (
          <img
            src={medicine.image}
            alt={medicine.name}
            className="max-h-40 max-w-[85%] object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'flex';
              }
            }}
          />
        ) : null}

        {/* Fallback Icon if image is missing */}
        <div
          className={`${medicine.image ? 'hidden' : 'flex'} w-16 h-16 rounded-2xl ${medicine.iconBg || 'bg-teal-50 text-teal-700'} items-center justify-center text-3xl shadow-xs group-hover:scale-110 transition-transform`}
        >
          {medicine.requiresPrescription ? 'Rx' : 'OTC'}
        </div>

        {/* Floating Dosage & Pack Size Pills */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none gap-1">
          <span className="truncate max-w-[60%] px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-xs text-[10px] font-bold text-slate-800 shadow-xs border border-slate-200/60">
            {medicine.dosageForm}
          </span>
          <span className="shrink-0 px-2 py-0.5 rounded-md bg-slate-900/85 backdrop-blur-xs text-[10px] font-semibold text-white shadow-xs">
            {medicine.packSize}
          </span>
        </div>
      </div>

      {/* Body Information */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span className="font-mono text-[11px]">SKU: {medicine.sku}</span>
            <span className="flex items-center text-amber-500 font-bold">
              &#9733; {medicine.rating || '4.8'} <span className="text-slate-400 font-normal ml-0.5">({medicine.reviewCount || 120})</span>
            </span>
          </div>

          <h3 className="font-bold text-base text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-1">
            {medicine.name}
          </h3>

          <p className="text-xs text-teal-800 font-medium mt-0.5 line-clamp-1">
            {medicine.genericName}
          </p>

          <p className="text-xs text-slate-500 font-normal line-clamp-2 mt-1.5 mb-3">
            {medicine.description}
          </p>

          <div className="bg-mint-50/70 rounded-xl p-2.5 text-[11px] text-slate-700 border border-teal-100/70">
            <span className="font-semibold text-teal-900">Dosage Note: </span>
            <span className="line-clamp-1">{medicine.dosageInstructions}</span>
          </div>
        </div>

        {/* Pricing and Action */}
        <div className="mt-5 pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <span className="text-xs text-slate-500 font-medium">Price: </span>
              <span className="text-lg font-black text-slate-900">
                Rs. {Number(medicine.price).toFixed(2)}
              </span>
              {medicine.originalPrice && medicine.originalPrice > medicine.price && (
                <span className="ml-1.5 text-xs text-slate-400 line-through">
                  Rs. {Number(medicine.originalPrice).toFixed(2)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuickViewMedicine(medicine);
              }}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline decoration-teal-300 underline-offset-2"
            >
              Clinical Details
            </button>
          </div>

          {/* Add to cart row */}
          <div className="flex items-center gap-2">
            
            {/* Quantity Selector */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setQty(prev => Math.max(1, prev - 1))}
                className="w-8 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors text-sm font-bold cursor-pointer"
                disabled={qty <= 1}
                aria-label="Decrease quantity"
              >
                &minus;
              </button>
              <span className="w-8 text-center text-xs font-bold text-slate-800">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty(prev => prev + 1)}
                className="w-8 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors text-sm font-bold cursor-pointer"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            {/* Add Button */}
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className={`flex-1 h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-soft transition-all cursor-pointer ${
                addedAnimation
                  ? 'bg-emerald-600 text-white'
                  : isOutOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                  : 'bg-teal-700 hover:bg-teal-800 text-white hover:shadow-card-hover active:scale-98'
              }`}
            >
              {addedAnimation ? (
                <>
                  <svg className="w-4 h-4 animate-bounce" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Added!</span>
                </>
              ) : isOutOfStock ? (
                <span>Out of Stock</span>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </article>
  );
}
