import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, X, ShoppingBasket, Trash2, FileCheck2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatLkr, getStockAvailability } from '../utils/catalogHelpers';
import { EASE_CLINICAL } from '../utils/motionTokens';

export default function WishlistDrawer() {
  const {
    isWishlistDrawerOpen,
    setIsWishlistDrawerOpen,
    wishlistItems,
    toggleWishlist,
    addToCart,
    openPrescriptionVerification,
  } = useCart();

  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {isWishlistDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsWishlistDrawerOpen(false)}
            className="absolute inset-0 bg-[#292B31]/55 backdrop-blur-xs"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10 pointer-events-none">
            <motion.div
              initial={prefersReduced ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: 0.26, ease: EASE_CLINICAL }}
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto w-screen max-w-md bg-white shadow-drawer flex flex-col justify-between"
            >
              <div className="p-5 border-b border-[#EAECEF] bg-[#F2F9FF] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#35ADFA] text-white flex items-center justify-center shadow-soft">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-[#292B31] text-base">My Wishlist</h3>
                    <p className="text-xs text-[#666C78]">
                      {wishlistItems.length} saved {wishlistItems.length === 1 ? 'product' : 'products'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWishlistDrawerOpen(false)}
                  aria-label="Close wishlist"
                  className="w-8 h-8 rounded-full bg-white hover:bg-[#E8F4FF] text-[#666C78] hover:text-[#292B31] border border-[#E5ECF4] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 divide-y divide-[#F1F5F9]">
                {wishlistItems.length > 0 ? (
                  wishlistItems.map((item) => {
                    const stockStatus = getStockAvailability(item);
                    const isOutOfStock = stockStatus.state === 'out';
                    return (
                      <div key={item.id} className="py-4 first:pt-0 flex items-center gap-3.5">
                        <Link
                          to={`/medicine/${item.id}`}
                          onClick={() => setIsWishlistDrawerOpen(false)}
                          className="w-16 h-16 rounded-xl bg-[#F8FBFF] border border-[#E5ECF4] p-1.5 flex items-center justify-center shrink-0"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={(e) => {
                              e.currentTarget.src = '/images/medicines/generic-medicine.png';
                            }}
                            className="w-full h-full object-contain"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/medicine/${item.id}`}
                            onClick={() => setIsWishlistDrawerOpen(false)}
                            className="font-bold text-sm text-[#292B31] hover:text-[#35ADFA] line-clamp-1"
                          >
                            {item.name}
                          </Link>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-[#666C78] truncate">
                              {item.categoryName}
                            </span>
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-bold ${stockStatus.badgeClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${stockStatus.dotClass}`} />
                              <span>{stockStatus.label}</span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-sm font-extrabold text-[#292B31] font-mono">
                              {formatLkr(item.price)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isOutOfStock}
                                onClick={() => {
                                  if (item.requiresPrescription) {
                                    setIsWishlistDrawerOpen(false);
                                    openPrescriptionVerification(item, 1);
                                  } else {
                                    addToCart(item, 1);
                                  }
                                }}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                                  isOutOfStock
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : item.requiresPrescription
                                    ? 'bg-[#F0F8FF] hover:bg-[#35ADFA] text-[#0F6CBD] hover:text-white border border-[#B8E1FF] cursor-pointer'
                                    : 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white cursor-pointer'
                                }`}
                              >
                                {isOutOfStock ? (
                                  <span>Out of Stock</span>
                                ) : item.requiresPrescription ? (
                                  <>
                                    <FileCheck2 className="w-3.5 h-3.5" />
                                    <span>Verify Rx</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingBasket className="w-3.5 h-3.5" />
                                    <span>Add</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleWishlist(item)}
                                aria-label={`Remove ${item.name} from wishlist`}
                                className="p-1.5 rounded-full text-[#949BA8] hover:text-rose-500 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-14 px-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center mb-3">
                      <Heart className="w-8 h-8" />
                    </div>
                    <h4 className="font-extrabold text-base text-[#292B31]">
                      Your wishlist is empty
                    </h4>
                    <p className="text-xs text-[#666C78] mt-1 max-w-xs">
                      Tap the heart icon on any medicine or healthcare product to save it here for quick reordering.
                    </p>
                    <Link
                      to="/shop"
                      onClick={() => setIsWishlistDrawerOpen(false)}
                      className="mt-5 px-5 py-2.5 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold"
                    >
                      Explore Shop
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
