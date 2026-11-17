import React from 'react';
import { ShieldCheck, Thermometer, Clock, FileCheck2 } from 'lucide-react';
import { StaggerGrid, StaggerItem } from './MotionPrimitives';

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'NMRA Licensed Pharmacy',
    subtitle: 'Reg #PH-2026-0881 genuine clinical stock',
  },
  {
    icon: FileCheck2,
    title: 'Pharmacist Rx Review',
    subtitle: 'Every prescription verified prior to handoff',
  },
  {
    icon: Thermometer,
    title: 'Cold-Chain Storage',
    subtitle: '2°C – 8°C monitored temperature compliance',
  },
  {
    icon: Clock,
    title: 'Fast Counter Pick-Up',
    subtitle: 'Order online and collect at Colombo dispensary',
  },
];

export default function ServiceBenefits() {
  return (
    <section className="py-6 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.title}>
                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-mint-50/50 hover:bg-teal-50/60 border border-slate-200/70 hover:border-teal-200 transition-colors">
                  <div className="w-11 h-11 rounded-xl bg-white text-teal-700 border border-teal-100 shadow-soft flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">{item.subtitle}</p>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
