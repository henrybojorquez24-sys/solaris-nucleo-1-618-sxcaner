import React, { useEffect, useRef, useState } from 'react';
import { Cpu, Zap, Image as ImageIcon } from 'lucide-react';
import motherboardTexture from '../assets/images/motherboard_pcb_1791249726766.jpg';

export type MotherboardTheme = 'cyan' | 'emerald' | 'amber';

interface MotherboardLiveBackgroundProps {
  currentTab?: string;
  theme?: MotherboardTheme;
  interactive?: boolean;
}

interface CircuitTrace {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

interface DataPulse {
  traceIndex: number;
  progress: number;
  speed: number;
  size: number;
}

interface ChipPad {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  pulsePhase: number;
}

const THEME_LABELS: Record<MotherboardTheme, string> = {
  cyan: 'Cian',
  emerald: 'Esmeralda',
  amber: 'Ámbar',
};

const INTENSITY_LABELS: Record<'low' | 'medium' | 'high', string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

export const MotherboardLiveBackground: React.FC<
  MotherboardLiveBackgroundProps
> = ({ currentTab = 'chat', theme: propTheme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [showTexture, setShowTexture] = useState(true);
  const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>('low');
  const [activeTheme, setActiveTheme] = useState<MotherboardTheme>(() => {
    if (propTheme) return propTheme;
    if (currentTab === 'agrono') return 'emerald';
    if (currentTab === 'solaris' || currentTab === 'matrix') return 'amber';
    return 'cyan';
  });

  useEffect(() => {
    if (propTheme) {
      setActiveTheme(propTheme);
    } else if (currentTab === 'agrono') {
      setActiveTheme('emerald');
    } else if (currentTab === 'solaris' || currentTab === 'matrix') {
      setActiveTheme('amber');
    } else {
      setActiveTheme('cyan');
    }
  }, [currentTab, propTheme]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const getColors = () => {
      if (activeTheme === 'emerald') {
        return {
          trace: 'rgba(16, 185, 129, 0.14)',
          pulse: '#34d399',
          pad: 'rgba(5, 150, 105, 0.25)',
          chip: 'rgba(6, 78, 59, 0.3)',
          label: 'rgba(52, 211, 153, 0.68)',
        };
      }
      if (activeTheme === 'amber') {
        return {
          trace: 'rgba(245, 158, 11, 0.14)',
          pulse: '#fbbf24',
          pad: 'rgba(217, 119, 6, 0.26)',
          chip: 'rgba(120, 53, 15, 0.28)',
          label: 'rgba(251, 191, 36, 0.68)',
        };
      }
      return {
        trace: 'rgba(6, 182, 212, 0.13)',
        pulse: '#38bdf8',
        pad: 'rgba(14, 116, 144, 0.24)',
        chip: 'rgba(12, 74, 96, 0.28)',
        label: 'rgba(56, 189, 248, 0.68)',
      };
    };

    let traces: CircuitTrace[] = [];
    let pulses: DataPulse[] = [];
    let chips: ChipPad[] = [];

    const generateMotherboardGrid = () => {
      traces = [];
      pulses = [];
      chips = [];

      const colors = getColors();
      const chipCount = Math.max(3, Math.floor(width / 420));
      for (let i = 0; i < chipCount; i++) {
        const cx = (width / (chipCount + 1)) * (i + 1) + (Math.random() * 36 - 18);
        const cy = height * 0.25 + (i % 2) * (height * 0.45);
        const cw = 116 + Math.random() * 36;
        const ch = 68 + Math.random() * 28;

        let label = 'SOLARIS-1618';
        if (i === 1) label = 'AGRONÓ-DSP';
        if (i === 2) label = 'SXCANER-BUS';

        chips.push({
          x: cx - cw / 2,
          y: cy - ch / 2,
          w: cw,
          h: ch,
          label,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }

      const traceCount = Math.floor(width / 52);
      for (let i = 0; i < traceCount; i++) {
        const startX = Math.random() * width;
        const startY = Math.random() * height;
        const points: { x: number; y: number }[] = [{ x: startX, y: startY }];

        let currentX = startX;
        let currentY = startY;
        const segments = 3 + Math.floor(Math.random() * 3);

        for (let s = 0; s < segments; s++) {
          const dir = Math.floor(Math.random() * 4);
          const len = 40 + Math.random() * 90;

          if (dir === 0) {
            currentX += len * (Math.random() > 0.5 ? 1 : -1);
          } else if (dir === 1) {
            currentY += len * (Math.random() > 0.5 ? 1 : -1);
          } else {
            const d = len * 0.707;
            currentX += d * (Math.random() > 0.5 ? 1 : -1);
            currentY += d * (Math.random() > 0.5 ? 1 : -1);
          }

          currentX = Math.max(10, Math.min(width - 10, currentX));
          currentY = Math.max(10, Math.min(height - 10, currentY));
          points.push({ x: currentX, y: currentY });
        }

        traces.push({
          points,
          color: colors.trace,
          width: Math.random() > 0.8 ? 1.8 : 1.1,
        });

        pulses.push({
          traceIndex: i,
          progress: Math.random(),
          speed: 0.0018 + Math.random() * 0.003,
          size: 2 + Math.random() * 1.5,
        });
      }
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      generateMotherboardGrid();
      drawFrame();
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const colors = getColors();
      const alphaMultiplier =
        intensity === 'low' ? 0.35 : intensity === 'high' ? 0.95 : 0.62;

      chips.forEach((chip) => {
        if (!prefersReducedMotion) chip.pulsePhase += 0.018;
        ctx.fillStyle = colors.chip;
        ctx.strokeStyle = colors.pad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.roundRect(chip.x, chip.y, chip.w, chip.h, 6);
        ctx.fill();
        ctx.stroke();

        const pinCountX = 6;
        for (let p = 0; p < pinCountX; p++) {
          const px = chip.x + (chip.w / (pinCountX + 1)) * (p + 1);
          ctx.fillStyle = colors.pad;
          ctx.fillRect(px - 1.5, chip.y - 4, 3, 4);
          ctx.fillRect(px - 1.5, chip.y + chip.h, 3, 4);
        }

        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillStyle = colors.label;
        ctx.textAlign = 'center';
        ctx.fillText(chip.label, chip.x + chip.w / 2, chip.y + chip.h / 2 + 3);
      });

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traces.forEach((trace) => {
        if (trace.points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(trace.points[0].x, trace.points[0].y);
        for (let i = 1; i < trace.points.length; i++) {
          ctx.lineTo(trace.points[i].x, trace.points[i].y);
        }
        ctx.strokeStyle = colors.trace;
        ctx.globalAlpha = alphaMultiplier;
        ctx.lineWidth = trace.width;
        ctx.stroke();

        const start = trace.points[0];
        const end = trace.points[trace.points.length - 1];
        ctx.fillStyle = colors.pad;
        ctx.beginPath();
        ctx.arc(start.x, start.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(end.x, end.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      if (!prefersReducedMotion) {
        pulses.forEach((pulse) => {
          const trace = traces[pulse.traceIndex];
          if (!trace || trace.points.length < 2) return;
          pulse.progress += pulse.speed;
          if (pulse.progress >= 1) {
            pulse.progress = 0;
            pulse.traceIndex = Math.floor(Math.random() * traces.length);
          }

          const totalSegments = trace.points.length - 1;
          const segmentFloat = pulse.progress * totalSegments;
          const segIdx = Math.min(Math.floor(segmentFloat), totalSegments - 1);
          const segProg = segmentFloat - segIdx;
          const pA = trace.points[segIdx];
          const pB = trace.points[segIdx + 1];
          const posX = pA.x + (pB.x - pA.x) * segProg;
          const posY = pA.y + (pB.y - pA.y) * segProg;

          ctx.shadowColor = colors.pulse;
          ctx.shadowBlur = 6;
          ctx.fillStyle = colors.pulse;
          ctx.globalAlpha = alphaMultiplier;
          ctx.beginPath();
          ctx.arc(posX, posY, pulse.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1.0;
        });
      }
    };

    const render = () => {
      drawFrame();
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    window.addEventListener('resize', handleResize);
    generateMotherboardGrid();
    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [enabled, activeTheme, intensity]);

  return (
    <>
      {enabled && showTexture && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-1000 bg-cover bg-center"
          style={{
            backgroundImage: `url(${motherboardTexture})`,
            opacity: intensity === 'low' ? 0.12 : intensity === 'high' ? 0.3 : 0.2,
            mixBlendMode: 'screen',
            filter:
              activeTheme === 'emerald'
                ? 'hue-rotate(65deg) contrast(1.12) brightness(0.88)'
                : activeTheme === 'amber'
                ? 'hue-rotate(155deg) contrast(1.16) brightness(0.92)'
                : 'contrast(1.1) brightness(0.88)',
          }}
        />
      )}

      {enabled && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 opacity-55 transition-opacity duration-1000"
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      {/* Subtle Floating Background Controls */}
      <div
        role="group"
        aria-label="Controles del fondo visual PCB"
        className="fixed bottom-3 right-3 z-40 hidden sm:flex items-center gap-1.5 p-1 rounded-xl bg-[#090d14]/90 backdrop-blur-md border border-[#1f293d] text-[10px] font-mono text-neutral-300 shadow-lg select-none"
      >
        <button
          type="button"
          onClick={() => setEnabled(!enabled)}
          aria-pressed={enabled}
          aria-label={enabled ? 'Desactivar fondo PCB' : 'Activar fondo PCB'}
          className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            enabled
              ? 'bg-neutral-800 text-white font-medium'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Cpu className="w-3 h-3 text-sky-400" aria-hidden="true" />
          <span>Fondo PCB: {enabled ? 'Activo' : 'Inactivo'}</span>
        </button>

        {enabled && (
          <>
            <button
              type="button"
              onClick={() => setShowTexture(!showTexture)}
              aria-pressed={showTexture}
              aria-label={showTexture ? 'Ocultar textura PCB' : 'Mostrar textura PCB'}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                showTexture
                  ? 'bg-neutral-800 text-neutral-100'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3 h-3" aria-hidden="true" />
              <span>{showTexture ? 'Textura' : 'Sin textura'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (activeTheme === 'cyan') setActiveTheme('emerald');
                else if (activeTheme === 'emerald') setActiveTheme('amber');
                else setActiveTheme('cyan');
              }}
              aria-label={`Cambiar color del circuito. Actual: ${THEME_LABELS[activeTheme]}`}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#121824] hover:bg-neutral-800 text-neutral-200 border border-[#222d42] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeTheme === 'emerald'
                    ? 'bg-emerald-400'
                    : activeTheme === 'amber'
                    ? 'bg-amber-400'
                    : 'bg-cyan-400'
                }`}
                aria-hidden="true"
              />
              <span>{THEME_LABELS[activeTheme]}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (intensity === 'low') setIntensity('medium');
                else if (intensity === 'medium') setIntensity('high');
                else setIntensity('low');
              }}
              aria-label={`Cambiar intensidad del fondo. Actual: ${INTENSITY_LABELS[intensity]}`}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#121824] hover:bg-neutral-800 text-neutral-200 border border-[#222d42] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Zap className="w-3 h-3 text-amber-400" aria-hidden="true" />
              <span>{INTENSITY_LABELS[intensity]}</span>
            </button>
          </>
        )}
      </div>
    </>
  );
};
