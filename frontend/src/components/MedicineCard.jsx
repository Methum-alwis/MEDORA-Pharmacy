import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, Heart, ShoppingBasket, Check, FileCheck2, Ban } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr, getStockAvailability } from '../utils/catalogHelpers';

export default function MedicineCard({ medicine, compact = false }) {
  const {
    addToCart,
    setQuickViewMedicine,
    toggleWishlist,
    isWishlisted,
    openPrescriptionVerification,
  } = useCart();
  const [added, setAdded] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const prefersReduced = useReducedMotion();

  const stockStatus = getStockAvailability(medicine);
  const isOutOfStock = stockStatus.state === 'out';
  const wishlisted = isWishlisted(medicine.id);

  const handleAction = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;

    if (medicine.requiresPrescription) {
      openPrescriptionVerification(medicine, 1);
      return;
    }

    addToCart(medicine, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -5 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group relative h-full bg-white rounded-2xl border border-[#E6EEF6] hover:border-[#7CC6FC] shadow-[0_4px_16px_-4px_rgba(32,44,57,0.05)] hover:shadow-[0_18px_38px_-12px_rgba(53,173,250,0.22)] transition-all duration-300 flex flex-col justify-between overflow-hidden"
    >
      {/* Product Image Stage */}
      <div
        onClick={() => setQuickViewMedicine(medicine)}
        className={`relative w-full ${
          compact ? 'h-42' : 'h-48'
        } bg-gradient-to-b from-[#F7FBFF] via-white to-white px-4 pt-4 pb-2 flex items-center justify-center overflow-hidden cursor-pointer border-b border-[#F1F5F9]`}
      >
        {/* Top-Left Dispensation Badge */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
          {medicine.requiresPrescription ? (
            <span
              title="Valid doctor's prescription required before dispensing"
              className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/90 text-[10px] font-extrabold tracking-wide uppercase shadow-2xs"
            >
              Rx Only
            </span>
          ) : (
            <span
              title="Over-The-Counter pharmacy product"
              className="px-2.5 py-0.5 rounded-full bg-[#E8F4FF] text-[#107AC8] border border-[#CBE7FE] text-[10px] font-extrabold tracking-wide uppercase shadow-2xs"
            >
              OTC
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
            aria-label={
              wishlisted
                ? `Remove ${medicine.name} from wishlist`
                : `Save ${medicine.name} to wishlist`
            }
            className={`w-8 h-8 rounded-full border shadow-soft flex items-center justify-center transition-all duration-200 cursor-pointer ${
              wishlisted
                ? 'bg-[#EF4444] border-[#EF4444] text-white'
                : 'bg-white/95 border-[#E5ECF4] text-[#666C78] hover:text-[#35ADFA] hover:border-[#35ADFA] opacity-95 sm:opacity-0 sm:translate-x-1 sm:group-hover:opacity-100 sm:group-hover:translate-x-0'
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
            className="w-8 h-8 rounded-full bg-white/95 border border-[#E5ECF4] text-[#666C78] hover:text-white hover:bg-[#35ADFA] hover:border-[#35ADFA] shadow-soft flex items-center justify-center transition-all duration-200 cursor-pointer opacity-95 sm:opacity-0 sm:translate-x-1 sm:group-hover:opacity-100 sm:group-hover:translate-x-0"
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
          className={`max-h-36 max-w-[82%] object-contain group-hover:scale-106 transition-all duration-500 ease-out ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          } ${isOutOfStock ? 'grayscale-[35%] opacity-75' : ''}`}
        />
      </div>

      {/* Product Info & Action Area */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          {/* Category + Minimal Stock Availability Indicator */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-[#666C78] truncate">
              {medicine.categoryName}
            </span>

            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10.5px] font-bold tracking-tight ${stockStatus.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${stockStatus.dotClass}`} />
              <span>{stockStatus.label}</span>
            </span>
          </div>

          {/* Product Title */}
          <Link
            to={`/medicine/${medicine.id}`}
            className="block text-[14px] font-extrabold text-[#202C39] group-hover:text-[#107AC8] transition-colors line-clamp-2 leading-snug min-h-[38px]"
          >
            {medicine.name}
          </Link>

          {/* Generic Name Subtitle */}
          {!compact && medicine.genericName && (
            <p className="mt-1 text-[11.5px] text-[#8A94A6] truncate font-medium">
              {medicine.genericName}
            </p>
          )}
        </div>

        {/* Price + Action Button Footer */}
        <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#949BA8]">
              Unit Price
            </span>
            <span className="text-[15px] sm:text-[16px] font-extrabold text-[#202C39] font-mono tracking-tight">
              {formatLkr(medicine.price)}
            </span>
          </div>

          <motion.button
            whileTap={isOutOfStock || prefersReduced ? undefined : { scale: 0.96 }}
            type="button"
            disabled={isOutOfStock}
            onClick={handleAction}
            aria-label={
              isOutOfStock
                ? `${medicine.name} is out of stock`
                : medicine.requiresPrescription
                ? `Upload prescription to order ${medicine.name}`
                : `Add ${medicine.name} to cart`
            }
            title={
              isOutOfStock
                ? 'Currently out of stock'
                : medicine.requiresPrescription
                ? 'Prescription verification required'
                : 'Add to cart'
            }
            className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full font-bold text-xs transition-all duration-200 ${
              compact ? 'px-3 py-2' : 'px-3.5 py-2'
            } ${
              added
                ? 'bg-emerald-500 text-white shadow-soft cursor-pointer'
                : isOutOfStock
                ? 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed'
                : medicine.requiresPrescription
                ? 'bg-[#F0F8FF] hover:bg-[#35ADFA] text-[#0F6CBD] hover:text-white border border-[#B8E1FF] hover:border-[#35ADFA] shadow-2xs cursor-pointer'
                : 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white shadow-[0_6px_14px_-4px_rgba(53,173,250,0.45)] hover:shadow-[0_8px_18px_-4px_rgba(53,173,250,0.6)] cursor-pointer'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Added</span>
              </>
            ) : isOutOfStock ? (
              <>
                <Ban className="w-3.5 h-3.5" />
                <span>{compact ? 'Unavailable' : 'Out of Stock'}</span>
              </>
            ) : medicine.requiresPrescription ? (
              <>
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>{compact ? 'Verify Rx' : 'Upload Rx'}</span>
              </>
            ) : (
              <>
                <ShoppingBasket className="w-3.5 h-3.5" />
                <span>{compact ? 'Add' : 'Add to Cart'}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
