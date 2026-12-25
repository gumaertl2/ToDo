// src/features/MaxBlock/components/MaxBlockControls.tsx
// [2026-12-25] - UX & BUGFIX: 1) Doppeltipp-/Dreifachtipp-Erkennung erst bei sauberem touchend (<12px Bewegung) statt touchstart (verhindert Fehl-Drops beim hektischen Schieben). 2) Strikte Achsen-Sperre gegen Daumenbogen-Drops. 3) Konfigurierbare Steuerung (Seiten tauschen, 2x/3x/Aus Tippen, Wischen: Sofort ablegen vs. Nur beschleunigen).
// [2026-10-24] - UX-FIX: System-Popups (Nachschlagen, Übersetzen, Kopieren, Kontextmenü, Textauswahl-Lupe) auf iPad, iPhone und Android-Touchgeräten durch native non-passive Touch-Listener, WebkitTouchCallout-Sperre und globale Selection-Blockade während des Spiels komplett deaktiviert.
// [2026-10-23] - BUGFIX: Tippfehler 'Date.Now' zu 'Date.now()' korrigiert, um Build-Fehler zu beheben.
// [2026-10-23] - TWEAK: Zonenaufteilung auf 1/3 links (Rotation) und 2/3 rechts (Swipe/Doppelklick-Drop) angepasst.
// [2026-10-23] - BUGFIX: Browser-Wischgesten (Zurück/Vorwärts) während des Spiels per touch-action und overscroll unterdrückt.
// [2026-10-23] - FEATURE: Tastatursteuerung (Pfeiltasten/WASD + Leertaste) für Mac/Desktop hinzugefügt.
import React, { useRef, useEffect } from 'react';

export type TapHardDropMode = 'off' | 'double' | 'triple';

export interface MaxBlockControlSettings {
  swapSides: boolean;
  tapHardDrop: TapHardDropMode;
  swipeSoftDrop: boolean;
}

export const DEFAULT_MAXBLOCK_CONTROLS: MaxBlockControlSettings = {
  swapSides: false,
  tapHardDrop: 'double',
  swipeSoftDrop: true,
};

const MAXBLOCK_CONTROLS_STORAGE_KEY = 'maxBlock_control_settings';

export const loadMaxBlockControlSettings = (): MaxBlockControlSettings => {
  try {
    const raw = localStorage.getItem(MAXBLOCK_CONTROLS_STORAGE_KEY);
    if (!raw) return DEFAULT_MAXBLOCK_CONTROLS;
    const parsed = JSON.parse(raw) as Partial<MaxBlockControlSettings>;
    const tapHardDrop: TapHardDropMode =
      parsed.tapHardDrop === 'off' || parsed.tapHardDrop === 'double' || parsed.tapHardDrop === 'triple'
        ? parsed.tapHardDrop
        : DEFAULT_MAXBLOCK_CONTROLS.tapHardDrop;
    return {
      swapSides: typeof parsed.swapSides === 'boolean' ? parsed.swapSides : DEFAULT_MAXBLOCK_CONTROLS.swapSides,
      tapHardDrop,
      swipeSoftDrop:
        typeof parsed.swipeSoftDrop === 'boolean' ? parsed.swipeSoftDrop : DEFAULT_MAXBLOCK_CONTROLS.swipeSoftDrop,
    };
  } catch {
    return DEFAULT_MAXBLOCK_CONTROLS;
  }
};

export const saveMaxBlockControlSettings = (settings: MaxBlockControlSettings): void => {
  try {
    localStorage.setItem(MAXBLOCK_CONTROLS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // localStorage gesperrt/voll ignorieren
  }
};

interface MaxBlockControlsProps {
  onRotate: () => void;
  onMoveHorizontal: (direction: -1 | 1) => void;
  onMoveDown: () => void;
  onHardDrop: () => void;
  disabled: boolean;
  settings?: MaxBlockControlSettings;
}

export const MaxBlockControls: React.FC<MaxBlockControlsProps> = ({
  onRotate,
  onMoveHorizontal,
  onMoveDown,
  onHardDrop,
  disabled,
  settings = DEFAULT_MAXBLOCK_CONTROLS,
}) => {
  const rotateZoneRef = useRef<HTMLDivElement>(null);
  const moveZoneRef = useRef<HTMLDivElement>(null);

  const touchState = useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startTime: 0,
    maxAbsDeltaX: 0,
    maxAbsDeltaY: 0,
    hasMovedHorizontally: false,
  });

  const tapHistoryRef = useRef<{ time: number; x: number; y: number }[]>([]);

  // Aktuelle Callbacks & Settings in Refs halten, damit die nativen Touch-Listener (passive: false) stabil bleiben
  const callbacksRef = useRef({
    onRotate,
    onMoveHorizontal,
    onMoveDown,
    onHardDrop,
    disabled,
    settings,
  });

  useEffect(() => {
    callbacksRef.current = {
      onRotate,
      onMoveHorizontal,
      onMoveDown,
      onHardDrop,
      disabled,
      settings,
    };
  }, [onRotate, onMoveHorizontal, onMoveDown, onHardDrop, disabled, settings]);

  const SWIPE_X_THRESHOLD = 28;
  const SWIPE_Y_THRESHOLD = 35;
  const TAP_MAX_MOVEMENT = 12;
  const TAP_MAX_DURATION = 230;
  const MULTI_TAP_INTERVAL = 320;
  const MULTI_TAP_RADIUS = 38;

  // Globale Unterdrückung von Textauswahl, Nachschlagen/Übersetzen und Kontextmenüs (iPad, iPhone, Android) während des Spiels
  useEffect(() => {
    if (disabled) return;

    const bodyStyle = document.body.style as any;
    const prevUserSelect = bodyStyle.userSelect;
    const prevWebkitUserSelect = bodyStyle.webkitUserSelect;
    const prevWebkitTouchCallout = bodyStyle.webkitTouchCallout;

    bodyStyle.userSelect = 'none';
    bodyStyle.webkitUserSelect = 'none';
    bodyStyle.webkitTouchCallout = 'none';

    const preventNativeMenu = (e: Event) => {
      e.preventDefault();
    };

    const clearAnySelection = () => {
      const sel = window.getSelection?.();
      if (sel && sel.rangeCount > 0) {
        sel.removeAllRanges();
      }
    };

    window.addEventListener('contextmenu', preventNativeMenu, { passive: false });
    document.addEventListener('selectstart', preventNativeMenu, { passive: false });
    document.addEventListener('selectionchange', clearAnySelection);

    return () => {
      bodyStyle.userSelect = prevUserSelect;
      bodyStyle.webkitUserSelect = prevWebkitUserSelect;
      bodyStyle.webkitTouchCallout = prevWebkitTouchCallout;

      window.removeEventListener('contextmenu', preventNativeMenu);
      document.removeEventListener('selectstart', preventNativeMenu);
      document.removeEventListener('selectionchange', clearAnySelection);
    };
  }, [disabled]);

  // Native non-passive Touch-Listener für iOS/iPadOS/Android (verhindert Long-Press Lupe & "Nachschlagen/Übersetzen" zu 100%)
  useEffect(() => {
    const rotateEl = rotateZoneRef.current;
    const moveEl = moveZoneRef.current;
    if (!rotateEl || !moveEl) return;

    const handleRotateStart = (e: TouchEvent) => {
      if (callbacksRef.current.disabled) return;
      if (e.cancelable) e.preventDefault();
      callbacksRef.current.onRotate();
    };

    const handleRotateMoveOrEnd = (e: TouchEvent) => {
      if (callbacksRef.current.disabled) return;
      if (e.cancelable) e.preventDefault();
    };

    const handleMoveStart = (e: TouchEvent) => {
      if (callbacksRef.current.disabled) return;
      if (e.cancelable) e.preventDefault();

      const touch = e.touches[0];
      if (!touch) return;

      touchState.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        lastX: touch.clientX,
        lastY: touch.clientY,
        startTime: Date.now(),
        maxAbsDeltaX: 0,
        maxAbsDeltaY: 0,
        hasMovedHorizontally: false,
      };
    };

    const handleMoveMove = (e: TouchEvent) => {
      if (callbacksRef.current.disabled) return;
      if (e.cancelable) e.preventDefault();

      const touch = e.touches[0];
      if (!touch) return;

      const absFromStartX = Math.abs(touch.clientX - touchState.current.startX);
      const absFromStartY = Math.abs(touch.clientY - touchState.current.startY);
      if (absFromStartX > touchState.current.maxAbsDeltaX) {
        touchState.current.maxAbsDeltaX = absFromStartX;
      }
      if (absFromStartY > touchState.current.maxAbsDeltaY) {
        touchState.current.maxAbsDeltaY = absFromStartY;
      }

      // Sobald gewischt wird, darf diese Berührung niemals als Tipp für 2x/3x-Hard-Drop gezählt werden
      if (absFromStartX >= TAP_MAX_MOVEMENT || absFromStartY >= TAP_MAX_MOVEMENT) {
        tapHistoryRef.current = [];
      }

      const deltaX = touch.clientX - touchState.current.lastX;
      const deltaY = touch.clientY - touchState.current.lastY;

      // Horizontales Schieben hat Vorrang; Y-Anker wird mitgezogen, damit ein natürlicher Daumenbogen nicht als Runterziehen zählt
      if (Math.abs(deltaX) > SWIPE_X_THRESHOLD && Math.abs(deltaX) >= Math.abs(deltaY) * 0.7) {
        callbacksRef.current.onMoveHorizontal(deltaX > 0 ? 1 : -1);
        touchState.current.lastX = touch.clientX;
        touchState.current.lastY = touch.clientY;
        touchState.current.hasMovedHorizontally = true;
        return;
      }

      // Kontrolliertes Beschleunigen nach unten (Soft-Drop) nur wenn aktiviert & klar vertikale Bewegung
      if (
        callbacksRef.current.settings.swipeSoftDrop &&
        deltaY > SWIPE_Y_THRESHOLD &&
        deltaY > Math.abs(deltaX) * 1.3
      ) {
        callbacksRef.current.onMoveDown();
        touchState.current.lastY = touch.clientY;
      }
    };

    const handleMoveEnd = (e: TouchEvent) => {
      if (callbacksRef.current.disabled) return;
      if (e.cancelable) e.preventDefault();

      const touch = e.changedTouches[0];
      if (!touch) return;

      const now = Date.now();
      const totalTime = now - touchState.current.startTime;
      const { tapHardDrop } = callbacksRef.current.settings;

      // Sauberer kurzer Tipp ohne Wischen -> für 2x / 3x Tippen auswerten
      const isCleanTap =
        touchState.current.maxAbsDeltaX < TAP_MAX_MOVEMENT &&
        touchState.current.maxAbsDeltaY < TAP_MAX_MOVEMENT &&
        totalTime < TAP_MAX_DURATION;

      if (isCleanTap) {
        if (tapHardDrop === 'off') {
          tapHistoryRef.current = [];
          return;
        }

        const requiredTaps = tapHardDrop === 'triple' ? 3 : 2;
        const prevTaps = tapHistoryRef.current;
        const lastTap = prevTaps[prevTaps.length - 1];

        if (
          lastTap &&
          now - lastTap.time < MULTI_TAP_INTERVAL &&
          Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y) < MULTI_TAP_RADIUS
        ) {
          const updatedTaps = [...prevTaps, { time: now, x: touch.clientX, y: touch.clientY }];
          if (updatedTaps.length >= requiredTaps) {
            callbacksRef.current.onHardDrop();
            tapHistoryRef.current = [];
          } else {
            tapHistoryRef.current = updatedTaps;
          }
        } else {
          tapHistoryRef.current = [{ time: now, x: touch.clientX, y: touch.clientY }];
        }
        return;
      }

      // Kein Tipp -> Tipp-Historie leeren
      tapHistoryRef.current = [];
    };

    rotateEl.addEventListener('touchstart', handleRotateStart, { passive: false });
    rotateEl.addEventListener('touchmove', handleRotateMoveOrEnd, { passive: false });
    rotateEl.addEventListener('touchend', handleRotateMoveOrEnd, { passive: false });

    moveEl.addEventListener('touchstart', handleMoveStart, { passive: false });
    moveEl.addEventListener('touchmove', handleMoveMove, { passive: false });
    moveEl.addEventListener('touchend', handleMoveEnd, { passive: false });

    return () => {
      rotateEl.removeEventListener('touchstart', handleRotateStart);
      rotateEl.removeEventListener('touchmove', handleRotateMoveOrEnd);
      rotateEl.removeEventListener('touchend', handleRotateMoveOrEnd);

      moveEl.removeEventListener('touchstart', handleMoveStart);
      moveEl.removeEventListener('touchmove', handleMoveMove);
      moveEl.removeEventListener('touchend', handleMoveEnd);
    };
  }, []);

  // Tastatursteuerung für Mac/Desktop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          onMoveHorizontal(-1);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          onMoveHorizontal(1);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          onMoveDown();
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          onRotate();
          break;
        case ' ':
          e.preventDefault();
          onHardDrop();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onMoveHorizontal, onMoveDown, onRotate, onHardDrop]);

  const touchLockStyle: React.CSSProperties = {
    touchAction: 'none',
    overscrollBehavior: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none',
    WebkitTapHighlightColor: 'transparent'
  };

  return (
    <div 
      className={`absolute inset-0 z-20 flex ${settings.swapSides ? 'flex-row-reverse' : 'flex-row'} touch-none select-none`}
      style={touchLockStyle}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Dreh-Zone (1/3 des Bildschirms): Exklusiv für Rotation */}
      <div 
        ref={rotateZoneRef}
        className="w-1/3 h-full select-none"
        style={touchLockStyle}
      />
      
      {/* Bewegungs-Zone (2/3 des Bildschirms): Für Schieben, Beschleunigen & optionalen Hard-Drop */}
      <div 
        ref={moveZoneRef}
        className="w-2/3 h-full select-none"
        style={touchLockStyle}
      />
    </div>
  );
};
// --- END OF FILE ---
