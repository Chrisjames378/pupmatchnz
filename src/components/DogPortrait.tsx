import React, { useState } from 'react';
import type { Dog } from '../types';

interface DogPortraitProps {
  dog: Dog;
  className?: string;
}

function getCoatPalette(breed: string): {
  bg: string;
  accent: string;
  coat: string;
  ear: string;
  muzzle: string;
} {
  const b = breed.toLowerCase();
  if (b.includes('bichon') || b.includes('maltese')) {
    return {
      bg: 'from-[#F4F1EA] to-[#E6E0D3]',
      accent: '#0F766E',
      coat: '#FCFBF8',
      ear: '#E7E1D4',
      muzzle: '#FFFFFF',
    };
  }
  if (b.includes('schnauzer')) {
    return {
      bg: 'from-[#ECEEEA] to-[#D9DFD8]',
      accent: '#115E59',
      coat: '#6B7280',
      ear: '#4B5563',
      muzzle: '#D1D5DB',
    };
  }
  if (b.includes('beagle') || b.includes('cocker')) {
    return {
      bg: 'from-[#F5EDE2] to-[#E8D8C3]',
      accent: '#9A3412',
      coat: '#B4693E',
      ear: '#7C3F1E',
      muzzle: '#F7EFE4',
    };
  }
  return {
    bg: 'from-[#F6EFE6] to-[#EADBC8]',
    accent: '#115E59',
    coat: '#D4A373',
    ear: '#A47148',
    muzzle: '#FAEDCD',
  };
}

export const DogPortrait: React.FC<DogPortraitProps> = ({ dog, className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const palette = getCoatPalette(dog.breed);

  if (dog.photoUrl && !imgError) {
    return (
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-stone-100 ${className}`}
      >
        <img
          src={dog.photoUrl}
          alt={`${dog.name} — ${dog.breed}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-br ${palette.bg} flex items-center justify-center ${className}`}
      role="img"
      aria-label={`${dog.name} — ${dog.breed} illustration`}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="120" cy="96" r="56" fill={palette.ear} opacity="0.22" />
        {/* Left & Right floppy ears */}
        <ellipse cx="76" cy="92" rx="18" ry="34" transform="rotate(14 76 92)" fill={palette.ear} />
        <ellipse cx="164" cy="92" rx="18" ry="34" transform="rotate(-14 164 92)" fill={palette.ear} />
        {/* Head */}
        <circle cx="120" cy="86" r="40" fill={palette.coat} stroke="#1C1917" strokeOpacity="0.12" strokeWidth="1.5" />
        {/* Muzzle */}
        <ellipse cx="120" cy="100" rx="22" ry="16" fill={palette.muzzle} />
        {/* Eyes */}
        <circle cx="104" cy="80" r="4.2" fill="#1C1917" />
        <circle cx="136" cy="80" r="4.2" fill="#1C1917" />
        <circle cx="105.4" cy="78.6" r="1.3" fill="#FFFFFF" />
        <circle cx="137.4" cy="78.6" r="1.3" fill="#FFFFFF" />
        {/* Nose & Smile */}
        <ellipse cx="120" cy="95" rx="6.5" ry="4.5" fill="#1C1917" />
        <path
          d="M113 103C115.5 106.5 124.5 106.5 127 103"
          stroke="#1C1917"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Collar */}
        <path
          d="M88 122C106 130 134 130 152 122"
          stroke={palette.accent}
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="120" cy="133" r="4.5" fill="#D97706" />
      </svg>
      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-stone-700">
        <span>{dog.name}</span>
        <span>{dog.size} Companion</span>
      </div>
    </div>
  );
};
