'use client';

import React, { useMemo } from 'react';

/**
 * Subtle, lightweight Christmas & December background animation:
 * - Soft falling snowflakes (non-intrusive, pointer-events-none)
 * - Santa Claus in his sleigh with reindeer gliding across the background
 *   while dropping small gift boxes.
 */
export default function ChristmasDecor() {
  const snowflakes = useMemo(
    () => [
      { left: '4%', size: 10, duration: '11s', delay: '0s', opacity: 0.45 },
      { left: '11%', size: 14, duration: '14s', delay: '-3s', opacity: 0.35 },
      { left: '19%', size: 9, duration: '10s', delay: '-6s', opacity: 0.5 },
      { left: '27%', size: 12, duration: '15s', delay: '-2s', opacity: 0.35 },
      { left: '35%', size: 8, duration: '12s', delay: '-8s', opacity: 0.45 },
      { left: '43%', size: 13, duration: '13s', delay: '-4s', opacity: 0.4 },
      { left: '52%', size: 10, duration: '11.5s', delay: '-7s', opacity: 0.5 },
      { left: '61%', size: 15, duration: '16s', delay: '-1s', opacity: 0.3 },
      { left: '69%', size: 9, duration: '10.5s', delay: '-5s', opacity: 0.45 },
      { left: '78%', size: 12, duration: '13.5s', delay: '-9s', opacity: 0.4 },
      { left: '86%', size: 11, duration: '12.5s', delay: '-2.5s', opacity: 0.45 },
      { left: '94%', size: 14, duration: '15s', delay: '-6.5s', opacity: 0.35 },
    ],
    []
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-20 select-none"
    >
      {/* Gentle Snowflakes */}
      {snowflakes.map((flake, i) => (
        <span
          key={i}
          className="christmas-snowflake absolute -top-6 text-sky-400/70 dark:text-sky-200/70"
          style={{
            left: flake.left,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          ❄
        </span>
      ))}

      {/* Santa Claus & Sleigh Gliding in the Background */}
      <div className="christmas-santa-flight absolute top-20 sm:top-24 left-0 flex items-center opacity-80 dark:opacity-85">
        <div className="relative flex items-center">
          {/* Dropped Gift Boxes Trailing Behind */}
          <div className="christmas-gift-drop-1 absolute -left-4 top-8 text-sm sm:text-base">
            🎁
          </div>
          <div className="christmas-gift-drop-2 absolute left-6 top-9 text-xs sm:text-sm">
            🎁
          </div>

          {/* Charming SVG Sleigh + Santa + Reindeer */}
          <svg
            viewBox="0 0 260 80"
            className="w-44 sm:w-60 h-auto drop-shadow-[0_4px_10px_rgba(14,165,233,0.18)]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Magic Sparkle Trail */}
            <circle cx="14" cy="48" r="2" fill="#FBBF24" opacity="0.8" />
            <circle cx="26" cy="42" r="1.5" fill="#38BDF8" opacity="0.7" />
            <circle cx="34" cy="52" r="2" fill="#F43F5E" opacity="0.6" />

            {/* Sleigh Runners */}
            <path
              d="M36 62 H102 C110 62 114 56 112 50"
              stroke="#D97706"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path d="M52 54 V62 M86 54 V62" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />

            {/* Sleigh Body */}
            <path
              d="M38 36 C40 50 48 55 62 55 H96 C104 55 108 46 105 38 C98 42 86 42 78 36 H38 Z"
              fill="#E11D48"
            />
            <path
              d="M38 36 H78 C86 42 98 42 105 38"
              stroke="#FBBF24"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Gift Bag in Sleigh */}
            <circle cx="54" cy="34" r="9" fill="#059669" />
            <rect x="46" y="26" width="8" height="8" rx="1.5" fill="#38BDF8" />
            <path d="M50 26 V34 M46 30 H54" stroke="#FFFFFF" strokeWidth="1.2" />

            {/* Santa Claus */}
            {/* Body */}
            <circle cx="76" cy="34" r="9" fill="#DC2626" />
            {/* White Beard & Face */}
            <circle cx="78" cy="22" r="6" fill="#FDE68A" />
            <path d="M72 24 C73 30 83 30 84 24 Z" fill="#FFFFFF" />
            {/* Santa Hat */}
            <path d="M71 19 L78 9 L85 19 Z" fill="#DC2626" />
            <rect x="70" y="18" width="16" height="3.5" rx="1.75" fill="#FFFFFF" />
            <circle cx="78" cy="8.5" r="2.2" fill="#FFFFFF" />

            {/* Reins */}
            <path
              d="M104 42 Q132 48 162 36"
              stroke="#F59E0B"
              strokeWidth="1.4"
              strokeDasharray="3 2"
            />

            {/* Reindeer 1 (Back) */}
            <g transform="translate(152, 20)">
              <ellipse cx="22" cy="24" rx="12" ry="7" fill="#B45309" />
              <path d="M30 20 L35 10 L41 12 L37 22 Z" fill="#B45309" />
              {/* Antlers */}
              <path d="M35 10 L33 3 M35 7 L38 5 M38 11 L41 5" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
              {/* Red Nose */}
              <circle cx="42" cy="12" r="2" fill="#EF4444" />
              {/* Legs */}
              <path d="M14 29 L10 39 M20 30 L18 40 M28 29 L33 38 M32 28 L37 35" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Reindeer 2 (Lead Rudolph) */}
            <g transform="translate(198, 16)">
              <ellipse cx="22" cy="24" rx="13" ry="7.5" fill="#D97706" />
              <path d="M31 20 L36 9 L43 11 L38 22 Z" fill="#D97706" />
              {/* Antlers */}
              <path d="M36 9 L34 2 M36 6 L39 4 M39 10 L42 4" stroke="#78350F" strokeWidth="1.5" strokeLinecap="round" />
              {/* Glowing Red Nose */}
              <circle cx="44" cy="11.5" r="2.5" fill="#EF4444" />
              <circle cx="44" cy="11.5" r="4.5" fill="#EF4444" opacity="0.25" />
              {/* Legs */}
              <path d="M13 29 L8 39 M20 30 L17 40 M29 29 L35 38 M33 28 L39 34" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
