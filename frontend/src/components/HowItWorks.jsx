import React from 'react';
import { useCart } from '../context/CartContext';

export default function HowItWorks() {
  const { setIsUploadModalOpen } = useCart();

  const steps = [
    {
      step: '01',
      title: 'Upload or Select Medicines',
      description: "Search our licensed medicine inventory or upload an image or PDF of your doctor's official prescription.",
      icon: (
        <svg className="w-6 h-6 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      ),
      badge: 'Step 1'
    },
    {
      step: '02',
      title: 'Clinical Pharmacist Verification',
      description: 'Our certified pharmacists inspect every prescription, review dosing safety, and ensure zero drug interactions.',
      icon: (
        <svg className="w-6 h-6 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      ),
      badge: 'Step 2'
    },
    {
      step: '03',
      title: 'Express Counter Pick-up & Care',
      description: 'Your verified medications are packed under cold-chain standards and ready for pick-up in 15 minutes at our counter.',
      icon: (
        <svg className="w-6 h-6 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
      badge: 'Step 3'
    }
  ];

  return (
    <section className="py-14 bg-gradient-to-b from-white to-mint-50/60 border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold uppercase tracking-wider border border-teal-200 mb-3">
            <span className="w-2 h-2 rounded-full bg-teal-600"></span>
            Seamless Prescription Workflow
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            How Prescription Ordering Works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            A safe, transparent, and clinically supervised pathway to getting your medications without long waiting lines.
          </p>
        </div>

        {/* 3 Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, idx) => (
            <div
              key={item.step}
              className="relative bg-white rounded-2xl p-7 border border-slate-200 shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <span className="text-3xl font-extrabold text-slate-200 font-mono">
                    {item.step}
                  </span>
                </div>

                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-100 inline-block mb-3">
                  {item.badge}
                </span>

                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {idx === 0 && (
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => setIsUploadModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Upload Prescription Now</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Trust Note */}
        <div className="mt-10 p-4 rounded-2xl bg-teal-50/70 border border-teal-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold shrink-0">
              &#10003;
            </div>
            <span>
              <strong>SLMC Registered Clinical Pharmacists</strong> on duty 7:00 AM &ndash; 10:00 PM for live consultation and prescription validation.
            </span>
          </div>
          <a
            href="tel:0112345678"
            className="shrink-0 font-bold text-teal-800 hover:text-teal-950 underline decoration-teal-400 underline-offset-4"
          >
            Direct Helpdesk: (011) 234-5678
          </a>
        </div>

      </div>
    </section>
  );
}
