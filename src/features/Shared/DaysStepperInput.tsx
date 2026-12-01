// [2026-12-01] - FEATURE: Einheitliches, ruhiges Tage-Eingabefeld (Variante A: im Ruhezustand schlicht, bei Klick/Hover mit −/+ Buttons & Zifferneingabe ohne Browser-Pfeile) für PC & Smartphone erstellt.
// src/features/Shared/DaysStepperInput.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Minus, Plus } from 'lucide-react';

export type DaysStepperColor = 'blue' | 'purple' | 'green' | 'pink' | 'amber' | 'neutral';

interface DaysStepperInputProps {
  value: number;
  onValueChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  color?: DaysStepperColor;
  prefix?: string;
  suffix?: string;
  size?: 'xs' | 'sm';
  stackedLabel?: string;
  title?: string;
  className?: string;
  onActiveChange?: (isActive: boolean) => void;
}

const COLOR_STYLES: Record<
  DaysStepperColor,
  {
    container: string;
    activeRing: string;
    prefixText: string;
    valueText: string;
    suffixText: string;
    stepBtn: string;
  }
> = {
  blue: {
    container: 'bg-white border-blue-200',
    activeRing: 'ring-2 ring-blue-200 border-blue-400',
    prefixText: 'text-blue-800',
    valueText: 'text-blue-600',
    suffixText: 'text-gray-400',
    stepBtn: 'bg-blue-50 hover:bg-blue-100 active:bg-blue-200 text-blue-700'
  },
  purple: {
    container: 'bg-purple-50 border-purple-200',
    activeRing: 'ring-2 ring-purple-200 border-purple-400',
    prefixText: 'text-purple-800',
    valueText: 'text-purple-700',
    suffixText: 'text-purple-400',
    stepBtn: 'bg-white hover:bg-purple-100 active:bg-purple-200 text-purple-700 border border-purple-200/70'
  },
  green: {
    container: 'bg-white border-gray-200',
    activeRing: 'ring-2 ring-green-200 border-green-400',
    prefixText: 'text-green-800',
    valueText: 'text-green-600',
    suffixText: 'text-gray-400',
    stepBtn: 'bg-green-50 hover:bg-green-100 active:bg-green-200 text-green-700'
  },
  pink: {
    container: 'bg-white border-pink-200',
    activeRing: 'ring-2 ring-pink-200 border-pink-400',
    prefixText: 'text-pink-800',
    valueText: 'text-pink-700',
    suffixText: 'text-gray-400',
    stepBtn: 'bg-pink-50 hover:bg-pink-100 active:bg-pink-200 text-pink-700'
  },
  amber: {
    container: 'bg-white border-amber-200',
    activeRing: 'ring-2 ring-amber-200 border-amber-400',
    prefixText: 'text-amber-900',
    valueText: 'text-amber-700',
    suffixText: 'text-gray-400',
    stepBtn: 'bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-800'
  },
  neutral: {
    container: 'bg-white border-gray-200',
    activeRing: 'ring-2 ring-gray-200 border-gray-400',
    prefixText: 'text-gray-700',
    valueText: 'text-gray-700',
    suffixText: 'text-gray-400',
    stepBtn: 'bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-gray-700'
  }
};

export const DaysStepperInput: React.FC<DaysStepperInputProps> = ({
  value,
  onValueChange,
  min = 1,
  max = 365,
  color = 'neutral',
  prefix,
  suffix = 'Tage',
  size = 'sm',
  stackedLabel,
  title,
  className = '',
  onActiveChange
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [rawText, setRawText] = useState<string>(String(value));

  const showControls = isOpen || isHovered || isInputFocused;
  const styles = COLOR_STYLES[color];

  useEffect(() => {
    if (!isInputFocused) {
      setRawText(String(value));
    }
  }, [value, isInputFocused]);

  useEffect(() => {
    onActiveChange?.(showControls);
  }, [showControls, onActiveChange]);

  useEffect(() => {
    if (!isOpen && !isInputFocused) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsHovered(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [isOpen, isInputFocused]);

  const clampValue = (n: number) => Math.min(max, Math.max(min, n));

  const handleStep = (e: React.MouseEvent, delta: number) => {
    e.preventDefault();
    e.stopPropagation();
    const next = clampValue((isNaN(value) ? min : value) + delta);
    setRawText(String(next));
    onValueChange(next);
    setIsOpen(true);
  };

  const handleRawInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    setRawText(cleaned);
    if (cleaned !== '') {
      const parsed = parseInt(cleaned, 10);
      if (!isNaN(parsed)) {
        onValueChange(clampValue(parsed));
      }
    }
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);
    const parsed = parseInt(rawText, 10);
    const finalVal = isNaN(parsed) ? clampValue(value) : clampValue(parsed);
    setRawText(String(finalVal));
    if (finalVal !== value) {
      onValueChange(finalVal);
    }
  };

  const handleMouseEnter = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
      setIsHovered(true);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  // GESTAPELTE MOBILE-KARTE (z. B. im Ehrentage-Menü auf Smartphones, garantiert ohne Rechts-Überlauf)
  if (stackedLabel) {
    return (
      <div
        ref={containerRef}
        onClick={() => {
          if (!showControls) setIsOpen(true);
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        title={title}
        className={`min-w-0 w-full rounded-lg border px-2 py-1.5 flex flex-col justify-between transition-all cursor-pointer select-none ${styles.container} ${
          showControls ? styles.activeRing : ''
        } ${className}`}
      >
        <span className="text-[10px] font-bold text-gray-500 truncate">{stackedLabel}</span>
        {showControls ? (
          <div className="flex items-center justify-between gap-1 mt-1 min-w-0">
            <button
              type="button"
              onClick={e => handleStep(e, -1)}
              disabled={value <= min}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors disabled:opacity-35 cursor-pointer shrink-0 ${styles.stepBtn}`}
            >
              <Minus className="w-3 h-3" />
            </button>
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={rawText}
              onChange={handleRawInputChange}
              onFocus={e => {
                setIsInputFocused(true);
                setIsOpen(true);
                e.target.select();
              }}
              onBlur={handleInputBlur}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  e.currentTarget.blur();
                  setIsOpen(false);
                }
              }}
              className={`w-full min-w-0 text-center text-xs font-extrabold outline-none bg-transparent ${styles.valueText}`}
            />
            <button
              type="button"
              onClick={e => handleStep(e, 1)}
              disabled={value >= max}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors disabled:opacity-35 cursor-pointer shrink-0 ${styles.stepBtn}`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="flex items-baseline gap-1 mt-1 min-w-0">
            <span className={`text-xs font-extrabold ${styles.valueText}`}>{value}</span>
            <span className={`text-[9px] uppercase font-bold ${styles.suffixText} truncate`}>{suffix}</span>
          </div>
        )}
      </div>
    );
  }

  // KOMPAKTES INLINE-PILL (Standard im Dashboard & in den Erinnerungen)
  const isXs = size === 'xs';

  return (
    <div
      ref={containerRef}
      onClick={() => {
        if (!showControls) setIsOpen(true);
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      title={title}
      className={`inline-flex items-center border rounded-lg transition-all select-none ${
        isXs ? 'px-1.5 py-0.5 rounded-md shadow-2xs' : 'px-2 py-0.5 shadow-xs'
      } ${styles.container} ${showControls ? styles.activeRing : 'cursor-pointer'} ${className}`}
    >
      {prefix && (
        <span className={`font-bold mr-1.5 ${isXs ? 'text-[11px]' : 'text-xs'} ${styles.prefixText}`}>
          {prefix}
        </span>
      )}

      {showControls ? (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={e => handleStep(e, -1)}
            disabled={value <= min}
            className={`${
              isXs ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md'
            } flex items-center justify-center transition-colors disabled:opacity-35 cursor-pointer shrink-0 ${styles.stepBtn}`}
          >
            <Minus className={isXs ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          </button>

          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={rawText}
            onChange={handleRawInputChange}
            onFocus={e => {
              setIsInputFocused(true);
              setIsOpen(true);
              e.target.select();
            }}
            onBlur={handleInputBlur}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.currentTarget.blur();
                setIsOpen(false);
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                const next = clampValue(value + 1);
                setRawText(String(next));
                onValueChange(next);
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = clampValue(value - 1);
                setRawText(String(next));
                onValueChange(next);
              }
            }}
            className={`${
              isXs ? 'w-7 text-xs' : 'w-8 text-sm'
            } text-center font-bold outline-none bg-transparent ${styles.valueText}`}
          />

          <button
            type="button"
            onClick={e => handleStep(e, 1)}
            disabled={value >= max}
            className={`${
              isXs ? 'w-4 h-4 rounded' : 'w-5 h-5 rounded-md'
            } flex items-center justify-center transition-colors disabled:opacity-35 cursor-pointer shrink-0 ${styles.stepBtn}`}
          >
            <Plus className={isXs ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          </button>
        </div>
      ) : (
        <span className={`${isXs ? 'text-xs px-0.5' : 'text-sm px-1'} font-bold ${styles.valueText}`}>
          {value}
        </span>
      )}

      {suffix && (
        <span className={`${isXs ? 'text-[9px] ml-0.5' : 'text-[10px] ml-1'} uppercase font-bold ${styles.suffixText}`}>
          {suffix}
        </span>
      )}
    </div>
  );
};
// --- END OF FILE ---
