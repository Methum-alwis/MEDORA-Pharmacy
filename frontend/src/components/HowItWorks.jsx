import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FilePlus2, Stethoscope, PackageCheck, ArrowRight, Upload } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { FadeInSection, StaggerGrid, StaggerItem } from './MotionPrimitives';

const STEPS = [
  {
    step: '01',
    badge: 'Step 1',
    title: 'Select Medicines or Upload Rx',
    description:
      "Search our licensed medicine inventory or upload a clear photo/PDF of your doctor's official prescription.",
    icon: FilePlus2,
  },
  {
    step: '02',
    badge: 'Step 2',
    title: 'Clinical Pharmacist Review',
    description:
      'A registered Northstar pharmacist verifies dosage, validity, and stock availability before approving dispensing.',
    icon: Stethoscope,
  },
  {
    step: '03',
    badge: 'Step 3',
    title: 'Verified Payment & Counter Collection',
    description:
      'Complete payment securely and collect your sealed, batch-verified order directly from our Colombo dispensary counter.',
    icon: PackageCheck,
  },
];

export default function HowItWorks() {
  const { setIsUploadModalOpen } = useCart();
  const prefersReduced = useReducedMotion();

  return (
    <section className="py-14 bg-gradient-to-b from-mint-50/50 via-white to-mint-50/40 border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeInSection className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-[11px] font-bold uppercase tracking-wider border border-teal-200 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
            Prescription Fulfillment Process
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            How Prescription Ordering Works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            A clear, pharmacist-supervised workflow ensuring accurate dispensing and full prescription compliance.
          </p>
        </FadeInSection>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step}>
                <motion.div
                  whileHover={prefersReduced ? undefined : { y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="h-full bg-white rounded-3xl p-7 border border-slate-200/90 shadow-card hover:shadow-card-hover transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 text-teal-700 flex items-center justify-center">
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-3xl font-extrabold text-slate-200 font-mono">
                        {item.step}
                      </span>
                    </div>

                    <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-md border border-teal-100 inline-block mb-3">
                      {item.badge}
                    </span>

                    <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                      {item.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  {idx === 0 && (
                    <div className="mt-6 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsUploadModalOpen(true)}
                        className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Prescription Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
