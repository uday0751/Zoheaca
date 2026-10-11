import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Zoheaca Brand Logo Component
 * Displays the official Zoheaca emerald logo mark and brand text.
 */
export function ZoheacaLogoMark({ size = 'md', className = '' }) {
  const sizeClasses = {
    xs: 'w-6 h-6 rounded-lg',
    sm: 'w-7 h-7 rounded-lg',
    md: 'w-8 h-8 rounded-xl',
    lg: 'w-9 h-9 rounded-xl',
    xl: 'w-10 h-10 rounded-2xl',
  };

  const dim = sizeClasses[size] || sizeClasses.md;

  return (
    <div className={`relative flex items-center justify-center shrink-0 overflow-hidden shadow-2xs group-hover:scale-105 transition-transform ${dim} ${className}`}>
      <img
        src="/zoheaca-logo-mark.png"
        alt="Zoheaca Logo"
        className="w-full h-full object-contain"
        onError={(e) => {
          // Fallback to SVG if PNG ever fails
          e.currentTarget.src = '/zoheaca-logo-mark.svg';
        }}
      />
    </div>
  );
}

export default function ZoheacaLogo({
  to = '/',
  size = 'md',
  showText = true,
  textColor = 'text-[#0B2545]',
  textClassName = '',
  tagline = false,
  taglineText = 'Your Health. Our Priority.',
  taglineColor = 'text-slate-500',
  className = '',
}) {
  const textSizeClasses = {
    xs: 'text-base',
    sm: 'text-lg',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl',
    xl: 'text-2xl sm:text-3xl',
  };

  const textDim = textSizeClasses[size] || textSizeClasses.md;

  const content = (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <ZoheacaLogoMark size={size} />
      {showText && (
        <div className="text-left leading-none">
          <span className={`font-extrabold tracking-tight font-sans ${textDim} ${textColor} ${textClassName}`}>
            Zoheaca
          </span>
          {tagline && (
            <span className={`text-[10px] font-medium tracking-wide block mt-1 ${taglineColor}`}>
              {taglineText}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (!to) return content;

  return (
    <Link to={to} className="group focus:outline-hidden shrink-0 inline-flex items-center">
      {content}
    </Link>
  );
}
