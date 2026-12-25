'use client';

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface LiquidSegmentedControlProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  ariaLabel?: string;
  className?: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  className = '',
  size = 'md',
  fullWidth = false,
}: LiquidSegmentedControlProps<T>) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateEdgeFades = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateEdgeFades();
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateEdgeFades);
    ro.observe(el);
    window.addEventListener('resize', updateEdgeFades);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateEdgeFades);
    };
  }, [updateEdgeFades, options.length]);

  useEffect(() => {
    const btn = itemRefs.current.get(value);
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    const timer = window.setTimeout(updateEdgeFades, 240);
    return () => window.clearTimeout(timer);
  }, [value, updateEdgeFades]);

  const padCls =
    size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs';

  return (
    <div
      className={`relative td-segment-track rounded-2xl p-1.5 ${
        fullWidth ? 'w-full' : 'max-w-full'
      } ${className}`}
    >
      {/* Subtle left & right scroll fade edges (pointer-events-none) */}
      <div
        aria-hidden
        className={`pointer-events-none absolute left-1.5 top-1.5 bottom-1.5 w-7 rounded-l-xl z-20 bg-gradient-to-r from-[#14141a] via-[#14141a]/80 to-transparent transition-opacity duration-200 ${
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute right-1.5 top-1.5 bottom-1.5 w-7 rounded-r-xl z-20 bg-gradient-to-l from-[#101015] via-[#101015]/80 to-transparent transition-opacity duration-200 ${
          canScrollRight ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Native-scrollbar-free horizontal touch swipe container */}
      <div
        ref={scrollRef}
        role="tablist"
        aria-label={ariaLabel}
        onScroll={updateEdgeFades}
        className={`no-scrollbar flex items-center gap-1.5 overflow-x-auto touch-pan-x snap-x snap-proximity ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        {options.map((opt) => {
          const isActive = value === opt.id;
          return (
            <motion.button
              key={opt.id}
              ref={(node) => {
                if (node) itemRefs.current.set(opt.id, node);
                else itemRefs.current.delete(opt.id);
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              whileTap={{scale: 0.96}}
              transition={{type: 'spring', stiffness: 520, damping: 32}}
              onClick={() => onChange(opt.id)}
              className={`relative snap-center shrink-0 rounded-xl font-heading whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer ${padCls} ${
                fullWidth ? 'flex-1' : ''
              } ${
                isActive
                  ? 'text-[#120F08] font-bold'
                  : 'text-stone-300 hover:text-stone-100 font-semibold neu-btn'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 32,
                    mass: 0.72,
                  }}
                  className="absolute inset-0 rounded-xl lux-btn-primary"
                />
              )}
              {opt.icon && (
                <span className="relative z-10 inline-flex items-center shrink-0">
                  {opt.icon}
                </span>
              )}
              <span className="relative z-10">{opt.label}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
