import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { EASE_CLINICAL } from '../utils/motionTokens';

const HERO_SLIDES = [
  {
    id: 'easy-to-be-healthy',
    eyebrow: 'FAST HEALTHCARE',
    titleLine1: "It's Easy To",
    titleLine2: 'Be Healthy',
    description:
      'MEDORA Pharmacy — Your Health. Our Priority. A licensed, one-stop dispensary for relief, recovery, and everyday family wellness.',
    ctaLabel: 'Shop Now',
    image: '/images/hero-slide-1.jpg',
    bgHex: '#7FD2DB',
    overlayGradient: 'from-[#7FD2DB] via-[#7FD2DB]/80 to-transparent',
    darkText: false,
    actionCategory: 'all',
    actionFilter: 'all',
  },
  {
    id: 'medical-devices',
    eyebrow: 'CLINICAL PRECISION',
    titleLine1: 'Home Health &',
    titleLine2: 'Medical Devices',
    description:
      'Accurate digital monitors, clinical thermometers, and respiratory care essentials handled under strict pharmaceutical standards.',
    ctaLabel: 'Shop Devices',
    image: '/images/hero-slide-2.jpg',
    bgHex: '#239DF8',
    overlayGradient: 'from-[#239DF8] via-[#239DF8]/80 to-transparent',
    darkText: false,
    actionCategory: 'medical',
    actionFilter: 'all',
  },
  {
    id: 'vitamins-wellness',
    eyebrow: 'DAILY WELLNESS',
    titleLine1: 'Vitamins &',
    titleLine2: 'Family Immunity',
    description:
      'Explore genuine vitamins, supplements, and pharmacist-verified prescriptions with transparent LKR pricing and live stock availability.',
    ctaLabel: 'Explore Vitamins',
    image: '/images/hero-slide-3.jpg',
    bgHex: '#E8F4FF',
    overlayGradient: 'from-[#E8F4FF] via-[#E8F4FF]/85 to-transparent',
    darkText: true,
    actionCategory: 'vitamin',
    actionFilter: 'all',
  },
];

export default function HeroSection() {
  const { categories, setSelectedCategory, setFilterType, setIsUploadModalOpen } = useCart();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const prefersReduced = useReducedMotion();
  const navigate = useNavigate();

  const goTo = useCallback((next, dir = 1) => {
    setDirection(dir);
    setIndex((next + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused || prefersReduced) return undefined;
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, prefersReduced]);

  const active = HERO_SLIDES[index];

  const handlePrimaryAction = () => {
    if (active.actionCategory !== 'all') {
      const match = categories.find((c) =>
        c.name.toLowerCase().includes(active.actionCategory)
      );
      setSelectedCategory(match ? match.id : 'all');
    } else {
      setSelectedCategory('all');
    }
    setFilterType(active.actionFilter);
    navigate('/shop');
  };

  return (
    <section
      aria-label="Featured pharmacy promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative w-full overflow-hidden"
    >
      <div
        className="relative min-h-[420px] sm:min-h-[480px] lg:min-h-[540px] w-full transition-colors duration-500"
        style={{ backgroundColor: active.bgHex }}
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={active.id}
            custom={direction}
            initial={{ opacity: 0, x: prefersReduced ? 0 : direction > 0 ? 36 : -36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: prefersReduced ? 0 : direction > 0 ? -36 : 36 }}
            transition={{ duration: 0.45, ease: EASE_CLINICAL }}
            className="absolute inset-0 flex items-center"
            style={{ backgroundColor: active.bgHex }}
          >
            {/* Full-bleed Seamless Studio Hero Image positioned cleanly on the right */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <motion.img
                src={active.image}
                alt={`${active.titleLine1} ${active.titleLine2}`}
                initial={prefersReduced ? false : { scale: 1.04 }}
                animate={{ scale: 1 }}
                transition={{ duration: 5, ease: 'easeOut' }}
                className="w-full h-full object-cover object-right sm:object-center lg:object-right"
              />
              {/* Smooth readability gradient blending left text area into the studio backdrop */}
              <div
                className={`absolute inset-0 bg-gradient-to-r ${active.overlayGradient} w-full lg:w-[68%]`}
              />
            </div>

            {/* Left-Aligned Bold Copy */}
            <div className="relative z-10 max-w-[1320px] w-full mx-auto px-6 sm:px-12 lg:px-16 py-12">
              <div className="max-w-lg space-y-4">
                <p
                  className={`text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.2em] ${
                    active.darkText ? 'text-[#35ADFA]' : 'text-white/95'
                  }`}
                >
                  {active.eyebrow}
                </p>

                <h1
                  className={`text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] ${
                    active.darkText ? 'text-[#292B31]' : 'text-white'
                  }`}
                >
                  {active.titleLine1}
                  <span className="block">{active.titleLine2}</span>
                </h1>

                <p
                  className={`text-sm sm:text-base max-w-md leading-relaxed ${
                    active.darkText ? 'text-[#555B66]' : 'text-white/95'
                  }`}
                >
                  {active.description}
                </p>

                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <motion.button
                    whileHover={prefersReduced ? undefined : { y: -2, scale: 1.02 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                    type="button"
                    onClick={handlePrimaryAction}
                    className={`inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full font-bold text-sm shadow-card transition-colors cursor-pointer ${
                      active.darkText
                        ? 'bg-[#35ADFA] hover:bg-[#1D96E8] text-white'
                        : 'bg-white hover:bg-[#F2F9FF] text-[#292B31]'
                    }`}
                  >
                    <span>{active.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>

                  <motion.button
                    whileHover={prefersReduced ? undefined : { y: -2 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                    type="button"
                    onClick={() => setIsUploadModalOpen(true)}
                    className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-full font-bold text-sm border transition-colors cursor-pointer ${
                      active.darkText
                        ? 'bg-white text-[#292B31] border-[#CBE4FD] hover:border-[#35ADFA]'
                        : 'bg-white/20 hover:bg-white/30 text-white border-white/45 backdrop-blur-xs'
                    }`}
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Rx</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Accessible Prev / Next Arrows */}
        <button
          type="button"
          onClick={() => goTo(index - 1, -1)}
          aria-label="Previous slide"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#292B31] hover:text-[#35ADFA] shadow-md flex items-center justify-center transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => goTo(index + 1, 1)}
          aria-label="Next slide"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#292B31] hover:text-[#35ADFA] shadow-md flex items-center justify-center transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Center Pagination Dots */}
        <div
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5"
          role="tablist"
          aria-label="Carousel pagination"
        >
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === index}
              aria-label={`Show slide ${idx + 1}: ${s.titleLine1} ${s.titleLine2}`}
              onClick={() => goTo(idx, idx > index ? 1 : -1)}
              className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === index
                  ? 'w-7 bg-[#292B31]'
                  : 'w-2.5 bg-white/75 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
