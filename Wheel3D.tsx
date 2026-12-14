import React, { useEffect, useRef, useState } from 'react';
import { WheelSector } from './types';
import { WHEEL_SECTORS } from './grammarAndConvData';
import { soundEngine } from './audioAndUtils';

interface Wheel3DProps {
  spinning: boolean;
  onSpinStart: () => void;
  onSpinEnd: (sector: WheelSector) => void;
  disabled?: boolean;
  triggerSpinCount?: number;
}

export const Wheel3D: React.FC<Wheel3DProps> = ({
  spinning,
  onSpinStart,
  onSpinEnd,
  disabled = false,
  triggerSpinCount = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const isSpinningRef = useRef<boolean>(false);
  const lastSectorIdxRef = useRef<number>(-1);
  const animFrameRef = useRef<number | null>(null);
  const lightPhaseRef = useRef<number>(0);
  const [clapperKick, setClapperKick] = useState(false);

  const sectorCount = WHEEL_SECTORS.length;
  const arc = (Math.PI * 2) / sectorCount;

  const getSectorIndexAtTop = (rot: number): number => {
    // Pointer is at top (-PI / 2). Normalize angle relative to top.
    const normalized = (((-Math.PI / 2 - rot) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(normalized / arc) % sectorCount;
  };

  const drawWheel = (rot: number, lightPhase: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 440;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerRadius = size / 2 - 12;
    const wheelRadius = outerRadius - 18;

    // Outer 3D metallic gold rim shadow & bevel
    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, '#fde68a');
    rimGrad.addColorStop(0.3, '#d97706');
    rimGrad.addColorStop(0.65, '#451a03');
    rimGrad.addColorStop(1, '#f59e0b');

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius - 6, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();

    // Stadium chase bulbs around the golden rim
    const bulbCount = 30;
    for (let i = 0; i < bulbCount; i += 1) {
      const angle = (i * Math.PI * 2) / bulbCount;
      const bx = cx + Math.cos(angle) * (outerRadius - 9);
      const by = cy + Math.sin(angle) * (outerRadius - 9);
      const lit = (i + Math.floor(lightPhase)) % 2 === 0;
      ctx.beginPath();
      ctx.arc(bx, by, lit ? 3.5 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#fef08a' : '#78350f';
      ctx.fill();
      if (lit) {
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.fill();
      }
    }

    // Draw 15 spinning sectors
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    WHEEL_SECTORS.forEach((sector, i) => {
      const startAngle = i * arc;
      const endAngle = startAngle + arc;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, wheelRadius, startAngle, endAngle);
      ctx.closePath();

      // Subtle radial metallic sheen per wedge
      const wedgeGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, wheelRadius);
      wedgeGrad.addColorStop(0, sector.color);
      wedgeGrad.addColorStop(0.85, sector.color);
      wedgeGrad.addColorStop(1, '#09090b');

      ctx.fillStyle = wedgeGrad;
      ctx.fill();

      // Gold divider line
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.stroke();

      // Sector label text radially aligned
      ctx.save();
      ctx.rotate(startAngle + arc / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = sector.textColor;
      ctx.font = '800 13.5px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 3;
      ctx.fillText(sector.shortLabel, wheelRadius - 16, 0);

      // Small gold peg on outer edge of each wedge
      ctx.beginPath();
      ctx.arc(wheelRadius - 4, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.restore();
    });

    // Specular 3D studio gloss overlay across the wheel surface
    const gloss = ctx.createRadialGradient(-45, -60, 10, 0, 0, wheelRadius);
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    gloss.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
    gloss.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
    ctx.beginPath();
    ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
    ctx.fillStyle = gloss;
    ctx.fill();

    ctx.restore();

    // Central 3D RAZ 7 Gold & Obsidian Hub
    const hubGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 46);
    hubGrad.addColorStop(0, '#fef08a');
    hubGrad.addColorStop(0.55, '#d97706');
    hubGrad.addColorStop(1, '#451a03');

    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RAZ 7', cx, cy - 3);

    ctx.fillStyle = '#fb923c';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('GIRAR', cx, cy + 15);

    ctx.restore();
  };

  const startSpin = () => {
    if (isSpinningRef.current || disabled) return;
    isSpinningRef.current = true;
    onSpinStart();
    // Strong random initial velocity so every spin lands unpredictably
    velocityRef.current = 0.34 + Math.random() * 0.22;
    lastSectorIdxRef.current = getSectorIndexAtTop(rotationRef.current);
  };

  // Allow parent button ("Girar la ruleta") to trigger the spin
  const prevTriggerRef = useRef<number>(triggerSpinCount);
  useEffect(() => {
    if (triggerSpinCount !== prevTriggerRef.current) {
      prevTriggerRef.current = triggerSpinCount;
      startSpin();
    }
  }, [triggerSpinCount]);

  useEffect(() => {
    let mounted = true;
    const loop = () => {
      if (!mounted) return;
      lightPhaseRef.current += isSpinningRef.current ? 0.22 : 0.04;

      if (isSpinningRef.current) {
        rotationRef.current += velocityRef.current;
        velocityRef.current *= 0.9865;

        const currentIdx = getSectorIndexAtTop(rotationRef.current);
        if (currentIdx !== lastSectorIdxRef.current) {
          lastSectorIdxRef.current = currentIdx;
          soundEngine.playTick();
          setClapperKick(true);
          window.setTimeout(() => setClapperKick(false), 60);
        }

        if (velocityRef.current < 0.0022) {
          velocityRef.current = 0;
          isSpinningRef.current = false;
          const finalIdx = getSectorIndexAtTop(rotationRef.current);
          const landed = WHEEL_SECTORS[finalIdx];
          onSpinEnd(landed);
        }
      }

      drawWheel(rotationRef.current, lightPhaseRef.current);
      animFrameRef.current = window.requestAnimationFrame(loop);
    };

    animFrameRef.current = window.requestAnimationFrame(loop);
    return () => {
      mounted = false;
      if (animFrameRef.current !== null) {
        window.cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [onSpinEnd]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Top 3D broadcast pointer / clapper */}
      <div
        className={`relative z-20 -mb-5 transition-transform duration-75 ${
          clapperKick ? '-rotate-12 scale-105' : 'rotate-0'
        }`}
        aria-hidden="true"
      >
        <svg width="46" height="44" viewBox="0 0 46 44" fill="none">
          <defs>
            <linearGradient id="pointerGold" x1="23" y1="0" x2="23" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#9a3412" />
            </linearGradient>
          </defs>
          <path
            d="M23 42L6 8C4.8 5.6 6.5 2.5 9.2 2.5H36.8C39.5 2.5 41.2 5.6 40 8L23 42Z"
            fill="url(#pointerGold)"
            stroke="#fff7ed"
            strokeWidth="2.5"
          />
          <circle cx="23" cy="13" r="4.5" fill="#09090b" stroke="#fde68a" strokeWidth="2" />
        </svg>
      </div>

      {/* 3D Tilted Wheel Stage */}
      <div className="wheel-stage-3d relative w-full max-w-[390px] sm:max-w-[430px] aspect-square flex items-center justify-center">
        {/* Ambient golden under-glow */}
        <div
          className="absolute inset-6 rounded-full bg-gradient-to-tr from-orange-600/25 via-amber-500/20 to-yellow-300/15 blur-2xl pointer-events-none"
          aria-hidden="true"
        />
        {/* 3D Pedestal base shadow */}
        <div
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[78%] h-10 rounded-full bg-black/80 blur-md pointer-events-none"
          aria-hidden="true"
        />

        <div className="wheel-tilt relative w-full h-full flex items-center justify-center">
          {/* 3D thickness ring underneath */}
          <div
            className="absolute inset-2 translate-y-3.5 rounded-full bg-gradient-to-b from-amber-800 via-zinc-900 to-black border-2 border-amber-500/40 shadow-2xl pointer-events-none"
            aria-hidden="true"
          />

          <canvas
            ref={canvasRef}
            onClick={startSpin}
            role="button"
            tabIndex={0}
            aria-label="Girar la ruleta de la fortuna"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                startSpin();
              }
            }}
            className={`relative z-10 w-full h-full rounded-full drop-shadow-[0_18px_32px_rgba(0,0,0,0.85)] ${
              disabled || spinning ? 'cursor-default' : 'cursor-pointer hover:brightness-105'
            } transition-all`}
          />
        </div>
      </div>
    </div>
  );
};
