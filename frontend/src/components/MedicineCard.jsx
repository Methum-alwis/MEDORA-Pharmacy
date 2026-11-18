import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, Heart, ShoppingBasket, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';

export default function MedicineCard({ medicine, compact = false }) {
  const { addToCart, setQuickViewMedicine, toggleWishlist, isWishlisted } = useCart();
  const [added, setAdded] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const prefersReduced = useReducedMotion();

  const stock = Number(medicine.stock ?? 0);
  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= (medicine.minimumStock || 20);
  const wishlisted = isWishlisted(medicine.id);

  // Real stock availability ratio (capped at 100% for visual clarity)
  const stockBarPct = isOutOfStock ? 0 : Math.min(100, Math.max(12, Math.round((stock / 150) * 100)));

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(medicine, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1100);
  };

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -4 }}
      transition={{ duration: 0.2 }}
      className="group relative bg-white rounded-2xl border border-[#EAECEF] hover:border-[#93D2FD] shadow-soft hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between overflow-hidden"
    >
      {/* Product Image Stage */}
      <div
        onClick={() => setQuickViewMedicine(medicine)}
        className={`relative w-full ${
          compact ? 'h-40' : 'h-48'
        } bg-white px-4 pt-4 pb-2 flex items-center justify-center overflow-hidden cursor-pointer`}
      >
        {/* Top-Left Status Badge (Real statuses only — no fake discount tags) */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
          {medicine.requiresPrescription ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EF4444] text-white text-[10px] font-bold tracking-wide">
              Rx
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-[#35ADFA] text-white text-[10px] font-bold tracking-wide">
              OTC
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2 py-0.5 rounded-full bg-[#292B31] text-white text-[10px] font-bold">
              Out of Stock
            </span>
          )}
        </div>

        {/* Top-Right Hover Actions: Wishlist & Quick View */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(medicine);
            }}
            aria-label={wishlisted ? `Remove ${medicine.name} from wishlist` : `Save ${medicine.name} to wishlist`}
            className={`w-8 h-8 rounded-full border shadow-soft flex items-center justify-center transition-all cursor-pointer ${
              wishlisted
                ? 'bg-[#EF4444] border-[#EF4444] text-white'
                : 'bg-white/95 border-[#E5ECF4] text-[#666C78] hover:text-[#35ADFA] hover:border-[#35ADFA] opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewMedicine(medicine);
            }}
            aria-label={`Quick view ${medicine.name}`}
            className="w-8 h-8 rounded-full bg-white/95 border border-[#E5ECF4] text-[#666C78] hover:text-white hover:bg-[#35ADFA] hover:border-[#35ADFA] shadow-soft flex items-center justify-center transition-all cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Product Image */}
        <img
          src={medicine.image}
          alt={medicine.name}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={(e) => {
            if (!e.currentTarget.dataset.fallback) {
              e.currentTarget.dataset.fallback = '1';
              e.currentTarget.src = '/images/medicines/generic-medicine.png';
            }
            setImgLoaded(true);
          }}
          className={`max-h-36 max-w-[82%] object-contain group-hover:scale-105 transition-all duration-500 ease-out ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Product Info */}
      <div className="px-4 pb-4 pt-2 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#949BA8] truncate">
            {medicine.categoryName}
          </p>
          <Link
            to={`/medicine/${medicine.id}`}
            className="mt-1 block text-[13.5px] font-bold text-[#292B31] hover:text-[#35ADFA] transition-colors line-clamp-2 leading-snug min-h-[38px]"
          >
            {medicine.name}
          </Link>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#F3F5F8]">
          {/* Price + Signature Circular Blue Cart Button (Screenshots 3, 4, 5!) */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-extrabold text-[#292B31] font-mono tracking-tight">
              {formatLkr(medicine.price)}
            </span>

            <motion.button
              whileTap={isOutOfStock || prefersReduced ? undefined : { scale: 0.9 }}
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              aria-label={`Add ${medicine.name} to cart`}
              title={isOutOfStock ? 'Out of stock' : 'Add to cart'}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                added
                  ? 'bg-emerald-500 text-white'
                  : isOutOfStock
                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'bg-[#E8F4FF] text-[#35ADFA] hover:bg-[#35ADFA] hover:text-white'
              }`}
            >
              {added ? <Check className="w-4 h-4" /> : <ShoppingBasket className="w-4 h-4" />}
            </motion.button>
          </div>

          {/* Real Inventory Availability Bar (Screenshot 3 & 4 visual rhythm with genuine stock data) */}
          <div className="mt-2.5">
            <div className="w-full h-1.5 rounded-full bg-[#EEF2F7] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isOutOfStock
                    ? 'bg-slate-300'
                    : isLowStock
                    ? 'bg-amber-400'
                    : 'bg-[#35ADFA]'
                }`}
                style={{ width: `${stockBarPct}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#666C78]">
              {isOutOfStock ? (
                <span className="text-rose-600 font-semibold">Currently Unavailable</span>
              ) : isLowStock ? (
                <span className="text-amber-700 font-semibold">Low Stock: {stock} left</span>
              ) : (
                <span>
                  Available: <strong className="text-[#292B31]">{stock} in stock</strong>
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
