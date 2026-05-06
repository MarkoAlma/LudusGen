import React from 'react';
import { motion } from 'framer-motion';
import Spinner from './Spinner';

const MotionButton = motion.button;

export default function Button({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  loading = false, 
  onClick, 
  className = '',
  type = 'button',
  ...props 
}) {
  const isPrimary = variant === 'primary';
  const isGhost = variant === 'ghost';
  const isSubtle = variant === 'subtle';
  const isDanger = variant === 'danger';

  let baseStyles = "group relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl border font-black uppercase tracking-widest transition-[transform,box-shadow,border-color,background-color,color,filter] duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03000a]";
  let variantStyles = "";
  
  if (isPrimary) {
    variantStyles = "border-primary/55 bg-[linear-gradient(180deg,rgba(154,76,255,0.96),rgba(124,58,237,0.92)_48%,rgba(91,33,182,0.94))] text-white shadow-[0_0_28px_rgba(138,43,226,0.32),inset_0_1px_0_rgba(255,255,255,0.28)] hover:-translate-y-0.5 hover:border-secondary/45 hover:brightness-110 hover:shadow-[0_0_34px_rgba(138,43,226,0.46),0_0_20px_rgba(0,229,255,0.16),inset_0_1px_0_rgba(255,255,255,0.34)]";
  } else if (isGhost) {
    variantStyles = "border-white/[0.08] bg-transparent text-gray-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.06] hover:text-white hover:shadow-[0_0_22px_rgba(255,255,255,0.08)]";
  } else if (isSubtle) {
    variantStyles = "border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.075),rgba(255,255,255,0.035))] text-gray-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.10] hover:text-white hover:shadow-[0_0_22px_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.18)]";
  } else if (isDanger) {
    variantStyles = "border-red-400/35 bg-[linear-gradient(180deg,rgba(239,68,68,0.24),rgba(127,29,29,0.18))] text-red-100 shadow-[0_0_22px_rgba(239,68,68,0.18),inset_0_1px_0_rgba(255,255,255,0.12)] hover:-translate-y-0.5 hover:border-red-300/55 hover:bg-red-500/30 hover:text-white hover:shadow-[0_0_30px_rgba(239,68,68,0.30),inset_0_1px_0_rgba(255,255,255,0.18)]";
  }

  const heights = { sm: 'h-10', md: 'h-12', lg: 'h-14' };
  const paddings = { sm: 'px-4', md: 'px-6', lg: 'px-8' };
  const fontSizes = { sm: 'text-[10px]', md: 'text-xs', lg: 'text-sm' };

  return (
    <MotionButton
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      whileTap={(!disabled && !loading) ? { scale: 0.97 } : {}}
      className={`
        ${baseStyles} ${variantStyles} ${heights[size]} ${paddings[size]} ${fontSizes[size]}
        ${(disabled || loading) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${className}
      `}
      {...props}
    >
      <span className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-70" />
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_0%,rgba(255,255,255,0.22),transparent_34%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {isPrimary && !disabled && !loading && (
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/20" />
      )}
      
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {loading ? <Spinner size={size} color="currentColor" /> : children}
      </span>
    </MotionButton>
  );
}
