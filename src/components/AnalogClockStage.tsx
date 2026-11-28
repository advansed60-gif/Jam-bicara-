import { useEffect, useRef, useState } from 'react';
import { ClockDesign } from '../data/clocks';
import { getCleanedClockImage } from '../utils/healClockDial';
import { playTickSound } from '../utils/indonesianTime';

export type MovementMode = 'tick' | 'smooth';

interface AnalogClockStageProps {
  clock: ClockDesign;
  movementMode: MovementMode;
  tickSoundEnabled: boolean;
  clockScale: number; // 0.75 - 1.2
  isDarkBg: boolean;
  onTimeTick?: (now: Date) => void;
}

export function AnalogClockStage({
  clock,
  movementMode,
  tickSoundEnabled,
  clockScale,
  isDarkBg,
  onTimeTick,
}: AnalogClockStageProps) {
  const [cleanedSrc, setCleanedSrc] = useState<string>(clock.image);
  const [imgError, setImgError] = useState(false);

  const hourRef = useRef<SVGGElement>(null);
  const minuteRef = useRef<SVGGElement>(null);
  const secondRef = useRef<SVGGElement>(null);
  const lastSecondRef = useRef<number>(-1);
  const soundEnabledRef = useRef(tickSoundEnabled);
  const movementRef = useRef(movementMode);
  const onTimeTickRef = useRef(onTimeTick);

  soundEnabledRef.current = tickSoundEnabled;
  movementRef.current = movementMode;
  onTimeTickRef.current = onTimeTick;

  useEffect(() => {
    let active = true;
    setImgError(false);
    setCleanedSrc(clock.image);
    getCleanedClockImage(clock).then((url) => {
      if (active) setCleanedSrc(url);
    });
    return () => {
      active = false;
    };
  }, [clock]);

  useEffect(() => {
    let rafId = 0;

    const updateHands = () => {
      const now = new Date();
      const hours = now.getHours() % 12;
      const minutes = now.getMinutes();
      const seconds = now.getSeconds();
      const ms = now.getMilliseconds();

      if (seconds !== lastSecondRef.current) {
        const hadPrev = lastSecondRef.current !== -1;
        lastSecondRef.current = seconds;
        if (hadPrev && soundEnabledRef.current) {
          playTickSound(seconds === 0);
        }
        onTimeTickRef.current?.(now);
      }

      const cx = (clock.cxPct / 100) * clock.width;
      const cy = (clock.cyPct / 100) * clock.height;

      let secAngle: number;
      let minAngle: number;
      let hourAngle: number;

      if (movementRef.current === 'smooth') {
        const smoothSec = seconds + ms / 1000;
        secAngle = smoothSec * 6;
        minAngle = (minutes + smoothSec / 60) * 6;
        hourAngle = (hours + (minutes + smoothSec / 60) / 60) * 30;
      } else {
        // Real wall-clock quartz step with crisp 85ms mechanical impulse settle
        const prevSec = seconds - 1;
        let stepProgress = 1;
        if (ms < 85) {
          const t = ms / 85;
          // Slight underdamped spring bounce like a real mechanical wall clock hand
          stepProgress = 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 1.4);
        }
        secAngle = (prevSec + stepProgress) * 6;
        minAngle = minutes * 6 + seconds * 0.1;
        hourAngle = hours * 30 + minutes * 0.5 + seconds * (0.5 / 60);
      }

      if (hourRef.current) {
        hourRef.current.setAttribute('transform', `rotate(${hourAngle} ${cx} ${cy})`);
      }
      if (minuteRef.current) {
        minuteRef.current.setAttribute('transform', `rotate(${minAngle} ${cx} ${cy})`);
      }
      if (secondRef.current) {
        secondRef.current.setAttribute('transform', `rotate(${secAngle} ${cx} ${cy})`);
      }

      rafId = requestAnimationFrame(updateHands);
    };

    rafId = requestAnimationFrame(updateHands);
    return () => cancelAnimationFrame(rafId);
  }, [clock]);

  const cx = (clock.cxPct / 100) * clock.width;
  const cy = (clock.cyPct / 100) * clock.height;
  const dialR = (clock.dialRadiusPctOfWidth / 100) * clock.width;

  const hourLen = dialR * clock.handLengthRatio.hour;
  const minLen = dialR * clock.handLengthRatio.minute;
  const secLen = dialR * clock.handLengthRatio.second;

  const isPortrait = clock.height > clock.width;
  const maxWidthPx = isPortrait ? 390 * clockScale : 480 * clockScale;

  return (
    <div
      className="relative flex items-center justify-center select-none transition-transform duration-300 ease-out"
      style={{
        width: `min(84vw, ${Math.round(maxWidthPx)}px)`,
        aspectRatio: `${clock.width} / ${clock.height}`,
      }}
    >
      {/* Realistic wall-mounted ambient shadow */}
      <div
        aria-hidden="true"
        className="absolute inset-[10%] rounded-full pointer-events-none transition-opacity duration-300"
        style={{
          boxShadow: isDarkBg
            ? '0 36px 85px rgba(0, 0, 0, 0.78), 0 12px 32px rgba(0, 0, 0, 0.55)'
            : '0 32px 70px rgba(28, 22, 14, 0.28), 0 10px 24px rgba(28, 22, 14, 0.16)',
        }}
      />

      {imgError ? (
        <div
          className={`w-full h-full rounded-full border flex flex-col items-center justify-center p-8 text-center ${
            isDarkBg
              ? 'bg-zinc-900/80 border-amber-400/30 text-amber-100'
              : 'bg-stone-100 border-amber-700/30 text-stone-800'
          }`}
        >
          <span className="font-serif text-2xl font-semibold">{clock.name}</span>
          <span className="mt-1 text-xs opacity-70">{clock.subtitle}</span>
        </div>
      ) : (
        <img
          src={cleanedSrc}
          alt={clock.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          draggable={false}
          className="relative z-10 w-full h-full object-contain pointer-events-none"
          style={{
            filter: isDarkBg
              ? 'drop-shadow(0 24px 36px rgba(0,0,0,0.72))'
              : 'drop-shadow(0 20px 30px rgba(32,24,14,0.28))',
          }}
        />
      )}

      {/* Precision SVG Analog Clock Hands Overlay */}
      <svg
        viewBox={`0 0 ${clock.width} ${clock.height}`}
        className="absolute inset-0 z-20 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`goldLight-${clock.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8C6214" />
            <stop offset="30%" stopColor="#F5D77F" />
            <stop offset="50%" stopColor="#FFF3C4" />
            <stop offset="70%" stopColor="#D4A63B" />
            <stop offset="100%" stopColor="#704D0B" />
          </linearGradient>

          <linearGradient id={`goldWarm-${clock.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FCE79C" />
            <stop offset="45%" stopColor="#D4A63B" />
            <stop offset="100%" stopColor="#7C5610" />
          </linearGradient>

          <linearGradient id={`secondHandGrad-${clock.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#A67C1E" />
            <stop offset="50%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#926A14" />
          </linearGradient>

          <radialGradient id={`centerCap-${clock.id}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="45%" stopColor="#DFB349" />
            <stop offset="100%" stopColor="#6D4B0C" />
          </radialGradient>

          <radialGradient id={`centerGem-${clock.id}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="35%" stopColor={clock.centerGemColor} />
            <stop offset="100%" stopColor="#09090B" />
          </radialGradient>

          <filter id={`handShadow-${clock.id}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="3" dy="6" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.46" />
          </filter>
          <filter id={`secShadow-${clock.id}`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="4" dy="8" stdDeviation="3" floodColor="#000000" floodOpacity="0.42" />
          </filter>
        </defs>

        {/* JARUM JAM (HOUR HAND) */}
        <g ref={hourRef} filter={`url(#handShadow-${clock.id})`}>
          {clock.handStyle === 'baroque' && (
            <>
              {/* Ornate Louis XV Filigree Hour Hand */}
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.14}
                  L ${cx - 10} ${cy + dialR * 0.05}
                  L ${cx - 6} ${cy - hourLen * 0.35}
                  C ${cx - 22} ${cy - hourLen * 0.48}, ${cx - 20} ${cy - hourLen * 0.68}, ${cx} ${cy - hourLen * 0.72}
                  C ${cx + 20} ${cy - hourLen * 0.68}, ${cx + 22} ${cy - hourLen * 0.48}, ${cx + 6} ${cy - hourLen * 0.35}
                  L ${cx + 10} ${cy + dialR * 0.05}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5E4008"
                strokeWidth="1.4"
              />
              {/* Open filigree heart cutout */}
              <circle
                cx={cx}
                cy={cy - hourLen * 0.54}
                r={9.5}
                fill="none"
                stroke="#FFF2BD"
                strokeWidth="2.5"
              />
              {/* Tapered tip */}
              <path
                d={`
                  M ${cx - 6} ${cy - hourLen * 0.69}
                  L ${cx} ${cy - hourLen}
                  L ${cx + 6} ${cy - hourLen * 0.69}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5E4008"
                strokeWidth="1.2"
              />
            </>
          )}

          {clock.handStyle === 'royal' && (
            <>
              {/* Cathedral / Spade Royal Hour Hand */}
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.14}
                  L ${cx - 10} ${cy + dialR * 0.04}
                  L ${cx - 7} ${cy - hourLen * 0.52}
                  C ${cx - 18} ${cy - hourLen * 0.60}, ${cx - 16} ${cy - hourLen * 0.75}, ${cx} ${cy - hourLen}
                  C ${cx + 16} ${cy - hourLen * 0.75}, ${cx + 18} ${cy - hourLen * 0.60}, ${cx + 7} ${cy - hourLen * 0.52}
                  L ${cx + 10} ${cy + dialR * 0.04}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5A3D07"
                strokeWidth="1.5"
              />
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - hourLen * 0.94}
                stroke="#FFF7D6"
                strokeWidth="1.3"
                strokeOpacity="0.65"
              />
            </>
          )}

          {clock.handStyle === 'dauphine' && (
            <>
              {/* Faceted Dauphine Hour Hand */}
              <polygon
                points={`${cx},${cy + dialR * 0.12} ${cx - 13},${cy} ${cx},${cy - hourLen}`}
                fill="#E8C252"
                stroke="#63450B"
                strokeWidth="1"
              />
              <polygon
                points={`${cx},${cy + dialR * 0.12} ${cx + 13},${cy} ${cx},${cy - hourLen}`}
                fill="#A87A1D"
                stroke="#63450B"
                strokeWidth="1"
              />
            </>
          )}

          {clock.handStyle === 'jeweled' && (
            <>
              {/* Diamond-tipped Sword Hour Hand */}
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.14}
                  L ${cx - 11} ${cy}
                  L ${cx - 7} ${cy - hourLen * 0.56}
                  L ${cx - 14} ${cy - hourLen * 0.68}
                  L ${cx} ${cy - hourLen}
                  L ${cx + 14} ${cy - hourLen * 0.68}
                  L ${cx + 7} ${cy - hourLen * 0.56}
                  L ${cx + 11} ${cy}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5E4008"
                strokeWidth="1.4"
              />
              <polygon
                points={`${cx},${cy - hourLen * 0.80} ${cx - 5.5},${cy - hourLen * 0.68} ${cx},${cy - hourLen * 0.56} ${cx + 5.5},${cy - hourLen * 0.68}`}
                fill={clock.centerGemColor}
                stroke="#FFFBEB"
                strokeWidth="1.2"
              />
            </>
          )}
        </g>

        {/* JARUM MENIT (MINUTE HAND) */}
        <g ref={minuteRef} filter={`url(#handShadow-${clock.id})`}>
          {clock.handStyle === 'baroque' && (
            <>
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.15}
                  L ${cx - 8} ${cy + dialR * 0.04}
                  L ${cx - 4.5} ${cy - minLen * 0.45}
                  C ${cx - 14} ${cy - minLen * 0.54}, ${cx - 13} ${cy - minLen * 0.66}, ${cx - 4} ${cy - minLen * 0.72}
                  L ${cx} ${cy - minLen}
                  L ${cx + 4} ${cy - minLen * 0.72}
                  C ${cx + 13} ${cy - minLen * 0.66}, ${cx + 14} ${cy - minLen * 0.54}, ${cx + 4.5} ${cy - minLen * 0.45}
                  L ${cx + 8} ${cy + dialR * 0.04}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5E4008"
                strokeWidth="1.3"
              />
              <line
                x1={cx}
                y1={cy - minLen * 0.08}
                x2={cx}
                y2={cy - minLen * 0.96}
                stroke="#FFF7D6"
                strokeWidth="1.1"
                strokeOpacity="0.6"
              />
            </>
          )}

          {clock.handStyle === 'royal' && (
            <>
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.15}
                  L ${cx - 8} ${cy + dialR * 0.04}
                  L ${cx - 5} ${cy - minLen * 0.76}
                  L ${cx} ${cy - minLen}
                  L ${cx + 5} ${cy - minLen * 0.76}
                  L ${cx + 8} ${cy + dialR * 0.04}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5A3D07"
                strokeWidth="1.3"
              />
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - minLen * 0.96}
                stroke="#FFFBEB"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />
            </>
          )}

          {clock.handStyle === 'dauphine' && (
            <>
              <polygon
                points={`${cx},${cy + dialR * 0.14} ${cx - 10},${cy} ${cx},${cy - minLen}`}
                fill="#F3D16A"
                stroke="#63450B"
                strokeWidth="1"
              />
              <polygon
                points={`${cx},${cy + dialR * 0.14} ${cx + 10},${cy} ${cx},${cy - minLen}`}
                fill="#9E7118"
                stroke="#63450B"
                strokeWidth="1"
              />
            </>
          )}

          {clock.handStyle === 'jeweled' && (
            <>
              <path
                d={`
                  M ${cx} ${cy + dialR * 0.15}
                  L ${cx - 8.5} ${cy}
                  L ${cx - 5} ${cy - minLen * 0.78}
                  L ${cx} ${cy - minLen}
                  L ${cx + 5} ${cy - minLen * 0.78}
                  L ${cx + 8.5} ${cy}
                  Z
                `}
                fill={`url(#goldLight-${clock.id})`}
                stroke="#5E4008"
                strokeWidth="1.3"
              />
              <circle
                cx={cx}
                cy={cy - minLen * 0.62}
                r={4.2}
                fill={clock.centerGemColor}
                stroke="#FFFBEB"
                strokeWidth="1"
              />
            </>
          )}
        </g>

        {/* JARUM DETIK (SECOND HAND) */}
        <g ref={secondRef} filter={`url(#secShadow-${clock.id})`}>
          {/* Tail counterweight */}
          <path
            d={`
              M ${cx - 3.6} ${cy + dialR * 0.20}
              L ${cx - 2.2} ${cy}
              L ${cx + 2.2} ${cy}
              L ${cx + 3.6} ${cy + dialR * 0.20}
              Z
            `}
            fill={`url(#secondHandGrad-${clock.id})`}
            stroke="#5E4008"
            strokeWidth="0.9"
          />
          <circle
            cx={cx}
            cy={cy + dialR * 0.21}
            r={6.5}
            fill={`url(#goldWarm-${clock.id})`}
            stroke="#5E4008"
            strokeWidth="1"
          />
          {/* Needle shaft */}
          <path
            d={`
              M ${cx - 2.1} ${cy}
              L ${cx - 0.9} ${cy - secLen}
              L ${cx + 0.9} ${cy - secLen}
              L ${cx + 2.1} ${cy}
              Z
            `}
            fill={`url(#secondHandGrad-${clock.id})`}
            stroke="#5E4008"
            strokeWidth="0.8"
          />
          {/* Subtle accent tip near end */}
          <circle
            cx={cx}
            cy={cy - secLen * 0.85}
            r={3.2}
            fill={clock.accentColor}
            stroke="#FFFBEB"
            strokeWidth="0.9"
          />
        </g>

        {/* PIN TENGAH (CENTER CAP) */}
        <g filter={`url(#handShadow-${clock.id})`}>
          <circle
            cx={cx}
            cy={cy}
            r={Math.max(13, dialR * 0.068)}
            fill={`url(#centerCap-${clock.id})`}
            stroke="#5A3D07"
            strokeWidth="1.6"
          />
          <circle
            cx={cx}
            cy={cy}
            r={Math.max(7.5, dialR * 0.038)}
            fill={`url(#centerGem-${clock.id})`}
            stroke="#FCE79C"
            strokeWidth="1.1"
          />
        </g>
      </svg>
    </div>
  );
}
