import React from 'react';
import { Ruler } from 'lucide-react';
import type { Bird } from '../types/bird';

interface SizeScaleSvgProps {
  bird: Bird;
}

function parseCmAverage(raw: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\s+/g, '').replace(',', '.');
  const nums = cleaned.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return null;
  const vals = nums.map(Number).filter((n) => n > 0 && n < 1500);
  if (vals.length === 0) return null;
  // Si format "1,5 m" etc.
  const isMeters = /\d\s*m(?!m)/i.test(raw) && !/cm/i.test(raw);
  const avg = vals.length >= 2 ? (vals[0] + vals[1]) / 2 : vals[0];
  return isMeters ? avg * 100 : avg;
}

interface RefScale {
  id: 'hand' | 'sparrow' | 'cat' | 'human';
  label: string;
  sizeCm: number;
}

function pickReference(animalCm: number, bird: Bird): RefScale {
  if (bird.animalClass === 'papillon' || animalCm <= 12) {
    return { id: 'hand', label: 'Main humaine (~19 cm)', sizeCm: 19 };
  }
  if (animalCm <= 26) {
    return { id: 'sparrow', label: 'Moineau domestique (~15 cm)', sizeCm: 15 };
  }
  if (animalCm <= 78) {
    return { id: 'cat', label: 'Chat adulte (~50 cm)', sizeCm: 50 };
  }
  return { id: 'human', label: 'Adulte humain (~175 cm)', sizeCm: 175 };
}

export const SizeScaleSvg: React.FC<SizeScaleSvgProps> = ({ bird }) => {
  const bodyCm = parseCmAverage(bird.sizeCm);
  const spanCm = parseCmAverage(bird.wingspanCm);

  if (!bodyCm && !spanCm) return null;

  const primaryCm = bodyCm || Math.round((spanCm || 30) * 0.5);
  const ref = pickReference(primaryCm, bird);
  const maxCm = Math.max(ref.sizeCm, primaryCm) * 1.15;

  const pxPerCm = 240 / maxCm;
  const refPx = Math.max(24, Math.round(ref.sizeCm * pxPerCm));
  const animalPx = Math.max(18, Math.round(primaryCm * pxPerCm));

  const renderRef = (x: number, y: number, h: number) => {
    switch (ref.id) {
      case 'human':
        return (
          <g transform={`translate(${x}, ${y})`} fill="currentColor" opacity="0.28">
            <circle cx="0" cy={-h + h * 0.1} r={h * 0.08} />
            <rect x={-h * 0.09} y={-h + h * 0.2} width={h * 0.18} height={h * 0.4} rx={h * 0.06} />
            <rect x={-h * 0.08} y={-h * 0.4} width={h * 0.07} height={h * 0.4} rx={2} />
            <rect x={h * 0.01} y={-h * 0.4} width={h * 0.07} height={h * 0.4} rx={2} />
          </g>
        );
      case 'cat':
        return (
          <g transform={`translate(${x}, ${y})`} fill="currentColor" opacity="0.3">
            <ellipse cx="0" cy={-h * 0.35} rx={h * 0.5} ry={h * 0.22} />
            <circle cx={h * 0.42} cy={-h * 0.58} r={h * 0.16} />
            <path d={`M${h * 0.34} ${-h * 0.7} L${h * 0.36} ${-h * 0.85} L${h * 0.44} ${-h * 0.72} Z`} />
            <path d={`M${h * 0.45} ${-h * 0.72} L${h * 0.52} ${-h * 0.84} L${h * 0.54} ${-h * 0.68} Z`} />
            <path d={`M${-h * 0.45} ${-h * 0.4} Q${-h * 0.7} ${-h * 0.7} ${-h * 0.55} ${-h * 0.82}`} fill="none" stroke="currentColor" strokeWidth={Math.max(2, h * 0.07)} strokeLinecap="round" />
            <rect x={-h * 0.35} y={-h * 0.22} width={Math.max(3, h * 0.09)} height={h * 0.22} rx={2} />
            <rect x={h * 0.22} y={-h * 0.22} width={Math.max(3, h * 0.09)} height={h * 0.22} rx={2} />
          </g>
        );
      case 'sparrow':
        return (
          <g transform={`translate(${x}, ${y})`} fill="currentColor" opacity="0.3">
            <ellipse cx="0" cy={-h * 0.45} rx={h * 0.42} ry={h * 0.26} transform={`rotate(-18 0 ${-h * 0.45})`} />
            <circle cx={h * 0.32} cy={-h * 0.68} r={h * 0.17} />
            <path d={`M${h * 0.47} ${-h * 0.7} L${h * 0.6} ${-h * 0.66} L${h * 0.47} ${-h * 0.61} Z`} />
            <path d={`M${-h * 0.35} ${-h * 0.38} L${-h * 0.75} ${-h * 0.22} L${-h * 0.68} ${-h * 0.35} Z`} />
            <line x1={0} y1={-h * 0.24} x2={-2} y2={0} stroke="currentColor" strokeWidth="2" />
            <line x1={h * 0.1} y1={-h * 0.24} x2={h * 0.12} y2={0} stroke="currentColor" strokeWidth="2" />
          </g>
        );
      case 'hand':
        return (
          <g transform={`translate(${x}, ${y})`} fill="currentColor" opacity="0.28">
            <rect x={-h * 0.22} y={-h * 0.5} width={h * 0.44} height={h * 0.5} rx={h * 0.12} />
            <rect x={-h * 0.2} y={-h * 0.85} width={h * 0.09} height={h * 0.4} rx={3} />
            <rect x={-h * 0.08} y={-h * 0.96} width={h * 0.09} height={h * 0.5} rx={3} />
            <rect x={h * 0.04} y={-h * 0.9} width={h * 0.09} height={h * 0.45} rx={3} />
            <rect x={h * 0.15} y={-h * 0.78} width={h * 0.08} height={h * 0.34} rx={3} />
          </g>
        );
    }
  };

  const renderAnimal = (x: number, y: number, size: number) => {
    const color = '#1f5c4a';
    if (bird.animalClass === 'papillon') {
      return (
        <g transform={`translate(${x}, ${y - size * 0.65})`} fill={color}>
          <ellipse cx={-size * 0.28} cy={-size * 0.12} rx={size * 0.3} ry={size * 0.24} transform="rotate(-20)" />
          <ellipse cx={size * 0.28} cy={-size * 0.12} rx={size * 0.3} ry={size * 0.24} transform="rotate(20)" />
          <ellipse cx={-size * 0.22} cy={size * 0.18} rx={size * 0.22} ry={size * 0.18} />
          <ellipse cx={size * 0.22} cy={size * 0.18} rx={size * 0.22} ry={size * 0.18} />
          <rect x={-2} y={-size * 0.3} width={4} height={size * 0.6} rx={2} />
        </g>
      );
    }
    if (bird.animalClass === 'poisson') {
      return (
        <g transform={`translate(${x}, ${y - size * 0.25})`} fill={color}>
          <ellipse cx="0" cy="0" rx={size * 0.48} ry={size * 0.16} />
          <path d={`M${-size * 0.44} 0 L${-size * 0.66} ${-size * 0.16} L${-size * 0.66} ${size * 0.16} Z`} />
        </g>
      );
    }
    if (bird.animalClass === 'serpent' as unknown || bird.silhouette === 'serpent') {
      return (
        <path
          d={`M${x - size * 0.5} ${y - 4} Q${x - size * 0.2} ${y - 18} ${x} ${y - 4} T${x + size * 0.5} ${y - 4}`}
          fill="none"
          stroke={color}
          strokeWidth={Math.max(4, Math.min(10, size * 0.08))}
          strokeLinecap="round"
        />
      );
    }
    if (bird.animalClass === 'mammifere') {
      const h = Math.max(24, size * 0.68);
      return (
        <g transform={`translate(${x}, ${y})`} fill={color}>
          <ellipse cx="0" cy={-h * 0.52} rx={h * 0.56} ry={h * 0.26} />
          <circle cx={h * 0.5} cy={-h * 0.8} r={h * 0.18} />
          <rect x={-h * 0.4} y={-h * 0.36} width={Math.max(3, h * 0.1)} height={h * 0.36} rx={2} />
          <rect x={h * 0.26} y={-h * 0.36} width={Math.max(3, h * 0.1)} height={h * 0.36} rx={2} />
        </g>
      );
    }
    // Oiseau / Amphibien / Lézard par défaut
    const h = size;
    return (
      <g transform={`translate(${x}, ${y})`} fill={color}>
        <ellipse cx="0" cy={-h * 0.46} rx={h * 0.34} ry={h * 0.26} transform={`rotate(-18 0 ${-h * 0.46})`} />
        <circle cx={h * 0.26} cy={-h * 0.72} r={h * 0.16} />
        <path d={`M${h * 0.38} ${-h * 0.74} L${h * 0.54} ${-h * 0.69} L${h * 0.38} ${-h * 0.64} Z`} />
        <path d={`M${-h * 0.3} ${-h * 0.38} L${-h * 0.66} ${-h * 0.16} L${-h * 0.58} ${-h * 0.32} Z`} />
        <line x1={-h * 0.04} y1={-h * 0.24} x2={-h * 0.06} y2={0} stroke={color} strokeWidth="2.2" />
        <line x1={h * 0.12} y1={-h * 0.24} x2={h * 0.14} y2={0} stroke={color} strokeWidth="2.2" />
      </g>
    );
  };

  return (
    <div className="rounded-xl border border-stone bg-[#f2efe8]/70 p-4 dark:border-night-border dark:bg-night-elevated/60">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.08em] text-ink dark:text-night-ink">
          <Ruler className="h-3.5 w-3.5 text-pine dark:text-emerald-400" />
          Échelle de taille visuelle
        </span>
        <span className="font-mono text-[11px] text-ink-muted dark:text-night-muted">
          {bird.sizeCm ? `Longueur : ${bird.sizeCm}` : ''}
          {bird.sizeCm && bird.wingspanCm ? ' · ' : ''}
          {bird.wingspanCm ? `Envergure : ${bird.wingspanCm}` : ''}
        </span>
      </div>

      <svg
        viewBox="0 0 520 140"
        className="h-auto w-full text-ink dark:text-night-ink"
        role="img"
        aria-label={`Comparaison de taille entre ${bird.frenchName} et ${ref.label}`}
      >
        {/* Ground baseline */}
        <line x1="20" y1="112" x2="500" y2="112" stroke="currentColor" strokeWidth="1" opacity="0.25" />

        {/* Reference silhouette (left) */}
        {renderRef(140, 112, Math.min(92, refPx * 0.42 + 20))}
        <text x="140" y="130" textAnchor="middle" fontSize="10.5" fill="currentColor" opacity="0.65">
          {ref.label}
        </text>

        {/* Animal silhouette (right) */}
        {renderAnimal(365, 112, Math.min(92, animalPx * 0.42 + 16))}
        <text x="365" y="130" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1f5c4a">
          {bird.frenchName} (~{Math.round(primaryCm)} cm)
        </text>

        {/* Proportional ratio bars */}
        <g transform="translate(20, 12)">
          <text x="0" y="9" fontSize="9.5" fill="currentColor" opacity="0.55">
            Repère ({ref.sizeCm} cm)
          </text>
          <rect x="112" y="2" width={Math.min(360, refPx * 1.4)} height="7" rx="3" fill="currentColor" opacity="0.25" />
          <text x="0" y="24" fontSize="9.5" fill="#1f5c4a" fontWeight="600">
            Espèce (~{Math.round(primaryCm)} cm)
          </text>
          <rect x="112" y="17" width={Math.min(360, animalPx * 1.4)} height="7" rx="3" fill="#1f5c4a" />
        </g>
      </svg>

      {spanCm && (
        <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-muted dark:text-night-muted">
          <span>Envergure en vol (~{Math.round(spanCm)} cm)</span>
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-stone dark:bg-night-border">
            <span
              className="block h-full rounded-full bg-glacier"
              style={{ width: `${Math.min(100, Math.round((spanCm / 300) * 100))}%` }}
            />
          </span>
          <span className="font-mono text-[10px]">
            {spanCm >= 200 ? 'Planeur géant' : spanCm >= 120 ? 'Grande envergure' : 'Envergure modérée'}
          </span>
        </div>
      )}
    </div>
  );
};
