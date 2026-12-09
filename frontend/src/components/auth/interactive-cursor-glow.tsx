'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Latar belakang bersih putih/off-white dengan efek Interactive Cursor Glow
 * berwarna hijau eParking (#00AA13) yang mengikuti kursor secara halus via rAF
 * tanpa memicu React re-render, serta fallback ambient halus untuk perangkat sentuh.
 */
export function InteractiveCursorGlow() {
  const primaryGlowRef = useRef<HTMLDivElement | null>(null);
  const trailGlowRef = useRef<HTMLDivElement | null>(null);
  const [cursorMode, setCursorMode] = useState<'pending' | 'pointer' | 'touch'>(
    'pending',
  );
  const [cursorVisible, setCursorVisible] = useState(false);

  useEffect(() => {
    const hasMatchMedia = typeof window.matchMedia === 'function';
    const canTrackCursor =
      hasMatchMedia &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!canTrackCursor) {
      const modeTimer = window.setTimeout(() => setCursorMode('touch'), 0);
      return () => window.clearTimeout(modeTimer);
    }

    const modeTimer = window.setTimeout(() => setCursorMode('pointer'), 0);

    const centerX = window.innerWidth * 0.5;
    const centerY = window.innerHeight * 0.45;

    const target = { x: centerX, y: centerY };
    const primaryPos = { x: centerX, y: centerY };
    const trailPos = { x: centerX, y: centerY };

    let rafId: number | null = null;

    const applyTransforms = () => {
      if (primaryGlowRef.current) {
        primaryGlowRef.current.style.transform = `translate3d(${primaryPos.x}px, ${primaryPos.y}px, 0) translate(-50%, -50%)`;
      }
      if (trailGlowRef.current) {
        trailGlowRef.current.style.transform = `translate3d(${trailPos.x}px, ${trailPos.y}px, 0) translate(-50%, -50%)`;
      }
    };

    applyTransforms();

    const tick = () => {
      primaryPos.x += (target.x - primaryPos.x) * 0.14;
      primaryPos.y += (target.y - primaryPos.y) * 0.14;

      trailPos.x += (target.x - trailPos.x) * 0.065;
      trailPos.y += (target.y - trailPos.y) * 0.065;

      applyTransforms();

      const primaryDelta =
        Math.abs(target.x - primaryPos.x) + Math.abs(target.y - primaryPos.y);
      const trailDelta =
        Math.abs(target.x - trailPos.x) + Math.abs(target.y - trailPos.y);

      if (primaryDelta > 0.25 || trailDelta > 0.25) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      target.x = e.clientX;
      target.y = e.clientY;
      setCursorVisible(true);
      scheduleTick();
    };

    const handlePointerLeave = () => {
      setCursorVisible(false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    return () => {
      window.clearTimeout(modeTimer);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Clean Off-White Base Canvas */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #FFFFFF 0%, #FAFBFD 55%, var(--background) 100%)',
        }}
      />

      {/* Minimalist Hairline Grid */}
      <div
        className="absolute inset-0 opacity-[0.28]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0, 170, 19, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 170, 19, 0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse 80% 75% at 50% 48%, #000 30%, transparent 100%)',
        }}
      />

      {/* Ambient Subtle Fallback Glow (Selalu lembut; jadi fokus utama di Mobile/Touch) */}
      <div className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[360px] h-[360px] sm:w-[580px] sm:h-[580px] pointer-events-none">
        <div
          className={`w-full h-full rounded-full transition-opacity duration-700 ${
            cursorMode === 'touch' ? 'opacity-100 animate-eparking-cursor-idle' : 'opacity-45'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(0, 170, 19, 0.085) 0%, rgba(230, 247, 232, 0.22) 42%, transparent 72%)',
          }}
        />
      </div>

      {/* Interactive Cursor Glow Layers (Desktop / Fine Pointer) */}
      {cursorMode === 'pointer' && (
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            cursorVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* Secondary Trailing Soft Mint/Green Halo */}
          <div
            ref={trailGlowRef}
            className="absolute top-0 left-0 w-[680px] h-[680px] rounded-full will-change-transform"
            style={{
              background:
                'radial-gradient(circle, rgba(0, 170, 19, 0.07) 0%, rgba(230, 247, 232, 0.18) 38%, transparent 70%)',
            }}
          />

          {/* Primary Smooth Radial Glow (#00AA13) dengan animasi halus saat diam */}
          <div
            ref={primaryGlowRef}
            className="absolute top-0 left-0 w-[480px] h-[480px] rounded-full will-change-transform"
          >
            <div
              className="w-full h-full rounded-full animate-eparking-cursor-idle"
              style={{
                background:
                  'radial-gradient(circle, rgba(0, 170, 19, 0.145) 0%, rgba(0, 170, 19, 0.065) 36%, rgba(230, 247, 232, 0.04) 58%, transparent 72%)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
