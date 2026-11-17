import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Upload,
  ShieldCheck,
  Clock,
  Stethoscope,
  Pill,
  HeartPulse,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { EASE_CLINICAL } from '../utils/motionTokens';

const HERO_SLIDES = [
  {
    id: 'clinical-dispensary',
    badge: 'NMRA Licensed Dispensary • Colombo',
    title: 'Safe, Verified Medications',
    highlight: 'Dispensed by Licensed Pharmacists',
    description:
      'Order genuine prescription medicines, OTC essentials, and daily health supplies with pharmacist-checked dosage safety and express counter collection.',
    image: '/images/hero-banner.jpg',
    primaryLabel: 'Shop Medicines',
    secondaryLabel: 'Upload Prescription',
    actionType: 'shop',
    accent: 'from-teal-950/90 via-teal-900/75 to-teal-800/35',
    tagIcon: ShieldCheck,
  },
  {
    id: 'vitamins-wellness',
    badge: 'Immunity & Daily Nutrition',
    title: 'Everyday Vitamins &',
    highlight: 'Family Wellness Care',
    description:
      'Explore Vitamin C, Vitamin D3, Omega-3, and daily multivitamins stored under strict temperature control with transparent LKR pricing and live stock counts.',
    image: '/images/products/vitaminc.jpg',
    primaryLabel: 'Browse Vitamins',
    secondaryLabel: 'Explore All Products',
    actionType: 'category',
    categoryMatch: 'vitamin',
    accent: 'from-emerald-950/92 via-teal-900/80 to-emerald-800/40',
    tagIcon: Sparkles,
  },
  {
    id: 'chronic-care',
    badge: 'Continuity of Clinical Care',
    title: 'Cardiovascular, Diabetes &',
    highlight: 'Respiratory Management',
    description:
      'Upload your recurring physician script for clinical review, FEFO batch rotation assurance, and reliable pharmacy records in your Northstar customer account.',
    image: '/images/products/atorvastatin.jpg',
    primaryLabel: 'View Rx Medications',
    secondaryLabel: 'Upload Prescription',
    actionType: 'rx',
    accent: 'from-slate-950/92 via-teal-950/80 to-slate-800/45',
    tagIcon: HeartPulse,
  },
];

export default function HeroSection() {
  const {
    categories,
    setSelectedCategory,
    setFilterType,
    setIsUploadModalOpen,
    medicines,
  } = useCart();

  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const prefersReduced = useReducedMotion();

  const goTo = useCallback(
    (nextIndex, dir = 1) => {
      setDirection(dir);
      setCurrent((nextIndex + HERO_SLIDES.length) % HERO_SLIDES.length);
    },
    []
  );

  useEffect(() => {
    if (paused || prefersReduced) return undefined;
    const timer = setInterval(() => {
      setDirection(1);
      setCurrent((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, prefersReduced]);

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSlidePrimary = (slide) => {
    if (slide.actionType === 'category' && slide.categoryMatch) {
      const matched = categories.find((c) =>
        c.name.toLowerCase().includes(slide.categoryMatch)
      );
      if (matched) setSelectedCategory(matched.id);
      setFilterType('all');
    } else if (slide.actionType === 'rx') {
      setSelectedCategory('all');
      setFilterType('rx');
    } else {
      setSelectedCategory('all');
      setFilterType('all');
    }
    scrollToCatalog();
  };

  const activeSlide = HERO_SLIDES[current];
  const SlideIcon = activeSlide.tagIcon;

  const slideVariants = {
    enter: (dir) => ({
      opacity: 0,
      x: prefersReduced ? 0 : dir > 0 ? 36 : -36,
    }),
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.45, ease: EASE_CLINICAL },
    },
    exit: (dir) => ({
      opacity: 0,
      x: prefersReduced ? 0 : dir > 0 ? -36 : 36,
      transition: { duration: 0.3, ease: EASE_CLINICAL },
    }),
  };

  const inStockCount = medicines.filter((m) => m.stock > 0).length;

  return (
    <section className="bg-gradient-to-b from-mint-50 via-white to-white pt-6 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Main Hero Slider (8 columns on desktop) */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="lg:col-span-8 relative rounded-3xl overflow-hidden bg-teal-950 min-h-[390px] sm:min-h-[430px] shadow-elevated border border-slate-200/80 flex flex-col justify-between"
          >
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeSlide.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0"
              >
                {/* Background image with subtle parallax zoom */}
                <motion.img
                  src={activeSlide.image}
                  alt={activeSlide.title}
                  initial={prefersReduced ? false : { scale: 1.06 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 6.2, ease: 'easeOut' }}
                  className="w-full h-full object-cover object-center opacity-55"
                />
                <div className={`absolute inset-0 bg-gradient-to-r ${activeSlide.accent}`} />

                {/* Slide Content */}
                <div className="relative z-10 h-full flex flex-col justify-center px-6 sm:px-10 lg:px-12 py-10 max-w-2xl">
                  <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-200 text-[11px] font-bold uppercase tracking-wider mb-4">
                    <SlideIcon className="w-3.5 h-3.5 text-emerald-300" />
                    <span>{activeSlide.badge}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-[1.12] mb-3.5">
                    {activeSlide.title}
                    <span className="block text-emerald-300 mt-1">{activeSlide.highlight}</span>
                  </h1>

                  <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed mb-7 max-w-xl">
                    {activeSlide.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <motion.button
                      whileHover={prefersReduced ? undefined : { scale: 1.02 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                      type="button"
                      onClick={() => handleSlidePrimary(activeSlide)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-teal-950 font-extrabold text-xs sm:text-sm shadow-lg transition-colors cursor-pointer"
                    >
                      <span>{activeSlide.primaryLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>

                    <motion.button
                      whileHover={prefersReduced ? undefined : { scale: 1.02 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                      type="button"
                      onClick={() =>
                        activeSlide.secondaryLabel === 'Explore All Products'
                          ? scrollToCatalog()
                          : setIsUploadModalOpen(true)
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/30 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{activeSlide.secondaryLabel}</span>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Controls: Slide Indicators & Prev/Next Buttons */}
            <div className="relative z-20 mt-auto px-6 sm:px-10 pb-5 flex items-center justify-between">
              <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === current}
                    aria-label={`Slide ${idx + 1}: ${s.title}`}
                    onClick={() => goTo(idx, idx > current ? 1 : -1)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === current
                        ? 'w-8 bg-emerald-400'
                        : 'w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goTo(current - 1, -1)}
                  aria-label="Previous slide"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(current + 1, 1)}
                  aria-label="Next slide"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Companion Cards (4 columns on desktop, classic Pharmacy storefront block) */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Companion Card 1: Prescription Upload Card */}
            <motion.div
              whileHover={prefersReduced ? undefined : { y: -3 }}
              transition={{ duration: 0.22 }}
              className="flex-1 rounded-3xl bg-gradient-to-br from-teal-50 via-mint-50 to-white border border-teal-200/80 p-6 shadow-card flex flex-col justify-between relative overflow-hidden"
            >
              <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-teal-200/30 pointer-events-none" />
              <div>
                <div className="w-11 h-11 rounded-2xl bg-teal-700 text-white flex items-center justify-center shadow-soft mb-4">
                  <Upload className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Pharmacist Verification
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                  Have a Doctor&apos;s Prescription?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Upload a clear photo or PDF of your script. Our licensed pharmacists verify dosage &amp; availability before preparing your order.
                </p>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-soft transition-colors cursor-pointer"
                >
                  <span>Upload Prescription</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <a
                  href="/customer/prescriptions"
                  className="text-xs font-bold text-teal-800 hover:text-teal-950 underline underline-offset-4"
                >
                  Track Rx Status
                </a>
              </div>
            </motion.div>

            {/* Companion Card 2: Live Dispensary Availability & Quick Stats */}
            <motion.div
              whileHover={prefersReduced ? undefined : { y: -3 }}
              transition={{ duration: 0.22 }}
              className="rounded-3xl bg-white border border-slate-200/90 p-6 shadow-card flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Dispensary Catalog
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                    {inStockCount > 0 ? `${inStockCount} Medicines In Stock` : 'Genuine Pharmacy Stock'}
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <Clock className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>08:00 &ndash; 22:00 Daily</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Stethoscope className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>FEFO Verified Batches</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
