import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, ShoppingCart, Check, ArrowUpRight, Minus, Plus, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';

export default function MedicineCard({ medicine }) {
  const { addToCart, setQuickViewMedicine } = useCart();
  const [added, setAdded] = useState(false);
  const [qty, setQty] = useState(1);
  const prefersReduced = useReducedMotion();

  const stock = Number(medicine.stock ?? 0);
  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= (medicine.minimumStock || 20);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(medicine, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -4 }}
      transition={{ duration: 0.22 }}
      onClick={() => setQuickViewMedicine(medicine)}
      className="group relative bg-white rounded-2xl border border-slate-200/90 hover:border-teal-400/90 shadow-card hover:shadow-card-hover transition-shadow duration-300 flex flex-col justify-between overflow-hidden cursor-pointer"
    >
      {/* Top Status & Rx Ribbon */}
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
        {medicine.requiresPrescription ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Rx Required
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            OTC
          </span>
        )}

        {isOutOfStock ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
            <AlertCircle className="w-3 h-3" />
            Out of Stock
          </span>
        ) : isLowStock ? (
          <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
            Low Stock ({stock})
          </span>
        ) : (
          <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">
            In Stock ({stock})
          </span>
        )}
      </div>

      {/* Product Photography Stage */}
      <div className="relative h-48 w-full bg-gradient-to-b from-slate-50/80 to-white px-4 py-3 flex items-center justify-center overflow-hidden border-y border-slate-100">
        <img
          src={medicine.image}
          alt={medicine.name}
          loading="lazy"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallback) {
              e.currentTarget.dataset.fallback = '1';
              e.currentTarget.src = '/images/medicines/generic-medicine.png';
            }
          }}
          className="max-h-36 max-w-[82%] object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Quick View & Detail Page Hover Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewMedicine(medicine);
            }}
            title="Quick View"
            aria-label={`Quick view ${medicine.name}`}
            className="w-8 h-8 rounded-xl bg-white/95 hover:bg-teal-700 text-slate-700 hover:text-white border border-slate-200 shadow-soft flex items-center justify-center transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <Link
            to={`/medicine/${medicine.id}`}
            onClick={(e) => e.stopPropagation()}
            title="Full Product Page"
            aria-label={`Open details page for ${medicine.name}`}
            className="w-8 h-8 rounded-xl bg-white/95 hover:bg-teal-700 text-slate-700 hover:text-white border border-slate-200 shadow-soft flex items-center justify-center transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category pill */}
        <span className="absolute bottom-2 left-3 px-2.5 py-0.5 rounded-md bg-white/95 border border-slate-200/80 text-[10px] font-bold text-teal-800 shadow-2xs truncate max-w-[75%]">
          {medicine.categoryName}
        </span>
      </div>

      {/* Product Details Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono mb-1">
            <span className="truncate">SKU: {medicine.sku}</span>
            {medicine.expiryDate && (
              <span className="shrink-0 text-slate-500">Exp: {medicine.expiryDate}</span>
            )}
          </div>

          <Link
            to={`/medicine/${medicine.id}`}
            onClick={(e) => e.stopPropagation()}
            className="block font-extrabold text-[15px] text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-1"
          >
            {medicine.name}
          </Link>

          <p className="text-xs text-teal-800 font-semibold mt-0.5 line-clamp-1">
            {medicine.genericName}
          </p>

          <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
            {medicine.description}
          </p>
        </div>

        {/* Price & Cart Controls */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-baseline justify-between mb-3">
            <span className="text-lg font-extrabold text-slate-900 font-mono tracking-tight">
              {formatLkr(medicine.price)}
            </span>
            <Link
              to={`/medicine/${medicine.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs font-bold text-teal-700 hover:text-teal-900 inline-flex items-center gap-0.5"
            >
              <span>Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {/* Qty Stepper */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden shrink-0"
            >
              <button
                type="button"
                disabled={qty <= 1 || isOutOfStock}
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                aria-label="Decrease quantity"
                className="w-7 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-200/80 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-7 text-center text-xs font-bold text-slate-800">{qty}</span>
              <button
                type="button"
                disabled={isOutOfStock || qty >= stock}
                onClick={() => setQty((prev) => Math.min(stock, prev + 1))}
                aria-label="Increase quantity"
                className="w-7 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-200/80 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <motion.button
              whileTap={isOutOfStock || prefersReduced ? undefined : { scale: 0.96 }}
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
              className={`flex-1 h-9 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                added
                  ? 'bg-emerald-600 text-white shadow-soft'
                  : isOutOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-teal-700 hover:bg-teal-800 text-white shadow-soft'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Added</span>
                </>
              ) : isOutOfStock ? (
                <span>Unavailable</span>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Add to Cart</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
