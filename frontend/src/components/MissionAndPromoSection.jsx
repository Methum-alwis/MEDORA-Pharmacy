import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { FadeInSection } from './MotionPrimitives';

export default function MissionAndPromoSection() {
  return (
    <div>
      {/* Organic-Masked Clinical Mission Section */}
      <FadeInSection className="py-16 bg-white">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-14">
            {/* Left Organic-Blob Framed Pharmacy Photography */}
            <div className="lg:col-span-6 flex justify-center">
              <div className="relative w-full max-w-md">
                <div className="overflow-hidden rounded-[44%_56%_50%_50%/40%_45%_55%_60%] shadow-elevated border-4 border-[#E8F4FF] aspect-[4/3]">
                  <img
                    src="/images/hero-banner.jpg"
                    alt="MEDORA Pharmacy Clinical Care Team"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Right Clean Typography Mission Statement */}
            <div className="lg:col-span-6 space-y-4">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#35ADFA]">
                WELCOME TO MEDORA &middot; YOUR HEALTH. OUR PRIORITY.
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202C39] tracking-tight leading-snug">
                Our Mission: Safe Medications &amp; Clinical Accuracy For Every Patient.
              </h2>
              <p className="text-sm text-[#666C78] leading-relaxed">
                Operating under NMRA License #PH-2026-0881 in Colombo, MEDORA Pharmacy pairs modern online convenience with pharmacist-checked safety. Every batch is FEFO-tracked, cold-chain monitored, and dispensed transparently in LKR.
              </p>

              <ul className="space-y-2 pt-1 text-xs sm:text-sm text-[#292B31] font-medium">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#35ADFA] shrink-0" />
                  <span>100% genuine batch-tracked medicines &amp; medical devices</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#35ADFA] shrink-0" />
                  <span>Strict pharmacist verification on every prescription order</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#35ADFA] shrink-0" />
                  <span>Clear printable invoices &amp; secure customer order history</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </FadeInSection>
    </div>
  );
}
