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
      className="group relative bg-white rounded-2xl border border-slate-200/80 hover:border-medical-300 shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer hover:-translate-y-1"
    >
      {/* Top badges bar */}
      <div className="p-4 pb-2 flex items-start justify-between gap-2">
        
        {/* Prescription Requirement Badge */}
        {medicine.requiresPrescription ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            <span>Rx Required</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold tracking-tight">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Over-The-Counter</span>
          </span>
        )}

        {/* Stock Badge */}
        {isOutOfStock ? (
          <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
            Out of Stock
          </span>
        ) : isLowStock ? (
          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
            Low Stock ({medicine.stock} left)
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-500">
            In Stock
          </span>
        )}
      </div>

      {/* Medication Product Showcase Image */}
      <div className="relative h-48 w-full bg-slate-50 overflow-hidden flex items-center justify-center border-y border-slate-100">
        {medicine.image ? (
          <img
            src={medicine.image}
            alt={medicine.name}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                e.currentTarget.nextElementSibling.style.display = 'flex';
              }
            }}
          />
        ) : null}

        {/* Fallback Icon if no image or image load fails */}
        <div
          className={`${medicine.image ? 'hidden' : 'flex'} w-16 h-16 rounded-2xl ${medicine.iconBg} items-center justify-center text-3xl shadow-xs group-hover:scale-110 transition-transform`}
        >
          {medicine.requiresPrescription ? '💊' : '🧴'}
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
            <span>SKU: {medicine.sku}</span>
            <span className="flex items-center text-amber-500 font-bold">
              ★ {medicine.rating} <span className="text-slate-400 font-normal ml-0.5">({medicine.reviewCount})</span>
            </span>
          </div>

          <h3 className="font-bold text-base text-slate-900 group-hover:text-medical-600 transition-colors line-clamp-1">
            {medicine.name}
          </h3>

          <p className="text-xs text-slate-500 font-medium line-clamp-2 mt-1 mb-3">
            {medicine.description}
          </p>

          <div className="bg-slate-50 rounded-lg p-2 text-[11px] text-slate-600 border border-slate-100">
            <span className="font-semibold text-slate-700">Dosing note: </span>
            <span className="line-clamp-1">{medicine.dosageInstructions}</span>
          </div>
        </div>

        {/* Pricing and Action */}
        <div className="mt-5 pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <span className="text-xs text-slate-500 font-medium">Price: </span>
              <span className="text-lg font-black text-slate-900">
                Rs. {medicine.price.toFixed(2)}
              </span>
              {medicine.originalPrice > medicine.price && (
                <span className="ml-1.5 text-xs text-slate-400 line-through">
                  Rs. {medicine.originalPrice.toFixed(2)}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuickViewMedicine(medicine);
              }}
              className="text-xs font-semibold text-medical-600 hover:text-medical-800 underline decoration-medical-300 underline-offset-2"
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
              >
                -
              </button>
              <span className="w-8 text-center text-xs font-bold text-slate-800">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty(prev => prev + 1)}
                className="w-8 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors text-sm font-bold cursor-pointer"
              >
                +
              </button>
            </div>

            {/* Add Button */}
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className={`flex-1 h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                addedAnimation
                  ? 'bg-emerald-600 text-white'
                  : isOutOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                  : 'bg-medical-600 hover:bg-medical-700 text-white hover:shadow-md hover:shadow-medical-600/20 active:scale-98'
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
