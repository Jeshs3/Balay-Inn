import React from 'react';

interface Props extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
  withContainer?: boolean;
}

export const BalayInnLogo: React.FC<Props> = ({
  size = 36,
  className = '',
  withContainer = true,
  ...props
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      aria-label="Balay-Inn Logo"
      role="img"
      {...props}
    >
      <defs>
        <linearGradient id="balayLogoBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#08182B" />
          <stop offset="50%" stopColor="#0F2B48" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>

        <linearGradient id="balayLogoRoof" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>

        <linearGradient id="balayLogoDoor" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>

        <filter id="balayLogoShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="12" stdDeviation="16" floodColor="#000000" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Squircle App Container */}
      {withContainer && (
        <>
          <rect width="512" height="512" rx="112" fill="url(#balayLogoBg)" />
          <rect
            x="6"
            y="6"
            width="500"
            height="500"
            rx="106"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.15"
            strokeWidth="6"
          />
        </>
      )}

      <g filter={withContainer ? "url(#balayLogoShadow)" : undefined}>
        {/* House Main Body */}
        <rect x="136" y="240" width="240" height="170" rx="20" fill="#FFFFFF" fillOpacity="0.96" />

        {/* Bahay Roof Peak */}
        <path
          d="M256 104 L108 228 C102 233 108 244 116 244 L144 244 L144 240 L256 146 L368 240 L396 244 C404 244 410 233 404 228 Z"
          fill="url(#balayLogoRoof)"
        />

        {/* Roof Overhang Slab */}
        <polygon points="120,236 256,122 392,236 376,244 256,144 136,244" fill="#0284C7" fillOpacity="0.4" />

        {/* Welcoming Warm Entry Door */}
        <path
          d="M226 410 L226 296 C226 279 240 266 256 266 C272 266 286 279 286 296 L286 410 Z"
          fill="url(#balayLogoDoor)"
        />

        {/* Windows */}
        <rect x="164" y="274" width="44" height="48" rx="8" fill="#0F2B48" fillOpacity="0.12" />
        <line x1="186" y1="274" x2="186" y2="322" stroke="#0F2B48" strokeOpacity="0.35" strokeWidth="3" />
        <line x1="164" y1="298" x2="208" y2="298" stroke="#0F2B48" strokeOpacity="0.35" strokeWidth="3" />

        <rect x="304" y="274" width="44" height="48" rx="8" fill="#0F2B48" fillOpacity="0.12" />
        <line x1="326" y1="274" x2="326" y2="322" stroke="#0F2B48" strokeOpacity="0.35" strokeWidth="3" />
        <line x1="304" y1="298" x2="348" y2="298" stroke="#0F2B48" strokeOpacity="0.35" strokeWidth="3" />

        {/* Live Availability Beacon Star */}
        <path
          d="M370 120 C370 135 385 135 385 135 C385 135 370 135 370 150 C370 135 355 135 355 135 C355 135 370 135 370 120 Z"
          fill="#38BDF8"
        />
        <circle cx="370" cy="135" r="4" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

export default BalayInnLogo;
