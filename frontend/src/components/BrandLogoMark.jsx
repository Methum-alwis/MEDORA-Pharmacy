import React, { useId } from 'react';

/**
 * Premium minimalist MEDORA Pharmacy mark:
 * Bright medical blue (#35ADFA) squircle housing a crisp white medical cross
 * intersected by a #202C39 heart-pulse ECG line.
 */
export default function BrandLogoMark({ className = 'w-10 h-10' }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5AC2FD" />
          <stop offset="55%" stopColor="#35ADFA" />
          <stop offset="100%" stopColor="#1D96E8" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${gradId})`} />
      <rect x="4" y="4" width="56" height="56" rx="16" stroke="#202C39" strokeOpacity="0.12" strokeWidth="2" />
      <path
        d="M26 14C26 12.8954 26.8954 12 28 12H36C37.1046 12 38 12.8954 38 14V26H50C51.1046 26 52 26.8954 52 28V36C52 37.1046 51.1046 38 50 38H38V50C38 51.1046 37.1046 52 36 52H28C26.8954 52 26 51.1046 26 50V38H14C12.8954 38 12 37.1046 12 36V28C12 26.8954 12.8954 26 14 26H26V14Z"
        fill="#FFFFFF"
      />
      <path
        d="M16 32H24.5L27.8 24.5L32.2 39.5L36.2 28.5L38.8 32H48"
        stroke="#202C39"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="32" r="2.2" fill="#35ADFA" />
    </svg>
  );
}
