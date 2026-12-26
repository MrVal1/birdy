import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, HelpCircle, RotateCcw, Ruler, X } from 'lucide-react';
import type { Bird } from '../types/bird';
import {
  ANATOMICAL_TRACKS,
  TRACK_COMPARISONS,
  type AnatomicalTrack,
  type ClawType,
  type GaitType,
  type TrackCategory,
  type TrackPatternId,
} from '../data/trackingData';
import { useUserStore } from '../hooks/useUserStore';

interface TracksGuideProps {
  birds: Bird[];
}

export const TrackPlateSvg: React.FC<{
  pattern: TrackPatternId;
  scaleCm?: number;
  showGuides?: boolean;
  className?: string;
}> = ({ pattern, scaleCm, showGuides = false, className = 'h-32 w-32' }) => {
  const ink = 'currentColor';
  const padStroke = 'currentColor';

  const drawShape = () => {
    switch (pattern) {
      case 'hoof_chamois':
        // Deux pinces fines, pointues, nettement divergentes en V + membrane élastique
        return (
          <g fill={ink}>
            <path d="M46 18 C38 26, 29 52, 31 74 C32 82, 41 82, 44 74 C46 64, 46 36, 47 22 Z" />
            <path d="M54 18 C62 26, 71 52, 69 74 C68 82, 59 82, 56 74 C54 64, 54 36, 53 22 Z" />
            {/* Légère membrane interdigitale arrière */}
            <path d="M44 69 Q50 76 56 69 L54 63 Q50 68 46 63 Z" opacity="0.22" />
            {/* Ligne fine de divergence */}
            {showGuides && (
              <path d="M50 14 L50 84" stroke="#8a5422" strokeWidth="1" strokeDasharray="3 3" opacity="0.7" />
            )}
          </g>
        );
      case 'hoof_ibex':
        // Deux pinces trapues, larges, émoussées, parallèles
        return (
          <g fill={ink}>
            <path d="M46 21 C34 21, 24 38, 25 65 C25 80, 35 84, 43 80 C47 77, 47 50, 47 24 Z" />
            <path d="M54 21 C66 21, 76 38, 75 65 C75 80, 65 84, 57 80 C53 77, 53 50, 53 24 Z" />
            <path d="M31 68 C33 76, 41 77, 43 72" fill="none" stroke="#f7f5f0" strokeWidth="1.2" opacity="0.35" />
            <path d="M69 68 C67 76, 59 77, 57 72" fill="none" stroke="#f7f5f0" strokeWidth="1.2" opacity="0.35" />
          </g>
        );
      case 'hoof_deer':
        // Ovale massif symétrique + gardes alignées dans l'axe arrière
        return (
          <g fill={ink}>
            <path d="M47 13 C33 21, 25 46, 30 66 C34 73, 44 72, 47 64 L48 24 C48 16, 48 13, 47 13 Z" />
            <path d="M53 13 C67 21, 75 46, 70 66 C66 73, 56 72, 53 64 L52 24 C52 16, 52 13, 53 13 Z" />
            {/* Gardes alignées derrière les pinces */}
            <ellipse cx="41" cy="83" rx="5.5" ry="6.5" opacity="0.72" />
            <ellipse cx="59" cy="83" rx="5.5" ry="6.5" opacity="0.72" />
          </g>
        );
      case 'hoof_roe':
        // Petit cœur fin très effilé, pinces jointives
        return (
          <g fill={ink}>
            <path d="M48 24 C38 33, 34 54, 38 69 C41 75, 47 73, 48.5 66 L49 32 Z" />
            <path d="M52 24 C62 33, 66 54, 62 69 C59 75, 53 73, 51.5 66 L51 32 Z" />
          </g>
        );
      case 'hoof_boar':
        // Large trapèze + DEUX GARDES nettement déportées vers l'extérieur
        return (
          <g fill={ink}>
            <path d="M46 16 C31 23, 27 49, 31 65 C35 71, 44 69, 47 61 L47.5 24 Z" />
            <path d="M54 16 C69 23, 73 49, 69 65 C65 71, 56 69, 53 61 L52.5 24 Z" />
            {/* Gardes pointues nettement écartées vers l'extérieur */}
            <path d="M26 67 L15 84 L29 81 C31 77, 30 71, 26 67 Z" />
            <path d="M74 67 L85 84 L71 81 C69 77, 70 71, 74 67 Z" />
          </g>
        );
      case 'paw_wolf':
        // 4 doigts ovales symétriques, griffes épaisses, coussinet triangulaire + X net
        return (
          <g fill={ink}>
            {/* Doigts centraux avancés */}
            <ellipse cx="41" cy="24" rx="7.5" ry="12" transform="rotate(-6 41 24)" />
            <ellipse cx="59" cy="24" rx="7.5" ry="12" transform="rotate(6 59 24)" />
            {/* Doigts latéraux nettement en retrait (permettant le X) */}
            <ellipse cx="23" cy="48" rx="7.5" ry="11" transform="rotate(-22 23 48)" />
            <ellipse cx="77" cy="48" rx="7.5" ry="11" transform="rotate(22 77 48)" />
            {/* Griffes épaisses */}
            <path d="M38 11 L40 3 L43 11 Z" />
            <path d="M57 11 L60 3 L62 11 Z" />
            <path d="M16 36 L13 28 L20 34 Z" />
            <path d="M84 36 L87 28 L80 34 Z" />
            {/* Pelote centrale triangulaire */}
            <path d="M50 53 C39 53, 30 67, 33 78 C37 83, 44 77, 50 77 C56 77, 63 83, 67 78 C70 67, 61 53, 50 53 Z" />
            {/* Repère du test du X */}
            {showGuides && (
              <g stroke="#1f5c4a" strokeWidth="1.4" strokeLinecap="round" opacity="0.8">
                <line x1="27" y1="32" x2="73" y2="56" strokeDasharray="3 2.5" />
                <line x1="73" y1="32" x2="27" y2="56" strokeDasharray="3 2.5" />
              </g>
            )}
          </g>
        );
      case 'paw_fox':
        // Ovale très étroit, 2 doigts avant nettement avancés, coussinet en petit chevron
        return (
          <g fill={ink}>
            <ellipse cx="43.5" cy="21" rx="5.8" ry="10.5" transform="rotate(-4 43.5 21)" />
            <ellipse cx="56.5" cy="21" rx="5.8" ry="10.5" transform="rotate(4 56.5 21)" />
            <ellipse cx="30" cy="48" rx="5.6" ry="9.5" transform="rotate(-14 30 48)" />
            <ellipse cx="70" cy="48" rx="5.6" ry="9.5" transform="rotate(14 70 48)" />
            <path d="M41.5 10 L43 3 L45 10 Z" />
            <path d="M55 10 L57 3 L58.5 10 Z" />
            <path d="M25 38 L24 31 L28.5 37 Z" />
            <path d="M75 38 L76 31 L71.5 37 Z" />
            {/* Petit coussinet en chevron inversé */}
            <path d="M50 61 C42 61, 38 71, 41 76 C45 78, 47 72, 50 72 C53 72, 55 78, 59 76 C62 71, 58 61, 50 61 Z" />
            {/* Ligne horizontale nette entre avant et latéraux */}
            {showGuides && (
              <line x1="18" y1="35" x2="82" y2="35" stroke="#8a5422" strokeWidth="1.3" strokeDasharray="3 2.5" opacity="0.85" />
            )}
          </g>
        );
      case 'paw_dog_ref':
        // Chien domestique : plus rond, doigts serrés/écartés, pas de X dégagé
        return (
          <g fill={ink}>
            <ellipse cx="39" cy="28" rx="8.5" ry="11.5" transform="rotate(-10 39 28)" />
            <ellipse cx="61" cy="28" rx="8.5" ry="11.5" transform="rotate(10 61 28)" />
            <ellipse cx="22" cy="43" rx="8" ry="10.5" transform="rotate(-28 22 43)" />
            <ellipse cx="78" cy="43" rx="8" ry="10.5" transform="rotate(28 78 43)" />
            <path d="M35 16 L36 10 L39 16 Z" />
            <path d="M61 16 L64 10 L65 16 Z" />
            <path d="M16 32 L13 27 L19 31 Z" />
            <path d="M84 32 L87 27 L81 31 Z" />
            {/* Pelote large qui bloque le X */}
            <path d="M50 47 C35 47, 29 63, 33 77 C39 84, 46 78, 50 78 C54 78, 61 84, 67 77 C71 63, 65 47, 50 47 Z" />
          </g>
        );
      case 'paw_lynx':
        // Grande empreinte ronde, ZERO griffe, asymétrie du 3e doigt, pelote trilobée à l'arrière
        return (
          <g fill={ink}>
            {/* 4 doigts sans aucune griffe, doigt central droit (3e) nettement avancé */}
            <ellipse cx="40" cy="27" rx="8.5" ry="11" transform="rotate(-10 40 27)" />
            <ellipse cx="59" cy="21" rx="8.5" ry="11.5" transform="rotate(6 59 21)" />
            <ellipse cx="23" cy="45" rx="8" ry="10.5" transform="rotate(-28 23 45)" />
            <ellipse cx="77" cy="42" rx="8" ry="10.5" transform="rotate(24 77 42)" />
            {/* Pelote plantaire large et nettement TRILOBÉE à l'arrière, légèrement concave devant */}
            <path d="M34 56 Q50 51 66 56 C73 61, 74 75, 67 81 C63 83, 60 77, 56 77 C53 84, 47 84, 44 77 C40 77, 37 83, 33 81 C26 75, 27 61, 34 56 Z" />
          </g>
        );
      case 'paw_wildcat':
        // Chat forestier : compacte ronde, 0 griffe, asymétrique, trilobée
        return (
          <g fill={ink}>
            <ellipse cx="41" cy="30" rx="6.8" ry="8.8" transform="rotate(-12 41 30)" />
            <ellipse cx="58" cy="25" rx="6.8" ry="9" transform="rotate(6 58 25)" />
            <ellipse cx="27" cy="46" rx="6.5" ry="8.5" transform="rotate(-28 27 46)" />
            <ellipse cx="73" cy="43" rx="6.5" ry="8.5" transform="rotate(24 73 43)" />
            <path d="M37 56 Q50 52 63 56 C69 60, 70 72, 63 77 C59 78, 57 73, 54 73 C52 79, 48 79, 46 73 C43 73, 41 78, 37 77 C30 72, 31 60, 37 56 Z" />
          </g>
        );
      case 'mustelid_stoat':
        // Paire oblique caractéristique de l'Hermine dans la neige
        return (
          <g fill={ink}>
            <g transform="translate(31, 34) rotate(-14)">
              <circle cx="-11" cy="-3" r="3.4" />
              <circle cx="-5.5" cy="-10" r="3.6" />
              <circle cx="1.5" cy="-12" r="3.6" />
              <circle cx="8.5" cy="-9" r="3.5" />
              <circle cx="12" cy="-2" r="3.2" />
              <path d="M-8 5 Q1 -3 10 5 Q5 13 1 11 Q-3 13 -8 5 Z" />
            </g>
            <g transform="translate(67, 63) rotate(-10)">
              <circle cx="-11" cy="-3" r="3.4" />
              <circle cx="-5.5" cy="-10" r="3.6" />
              <circle cx="1.5" cy="-12" r="3.6" />
              <circle cx="8.5" cy="-9" r="3.5" />
              <circle cx="12" cy="-2" r="3.2" />
              <path d="M-8 5 Q1 -3 10 5 Q5 13 1 11 Q-3 13 -8 5 Z" />
            </g>
          </g>
        );
      case 'mustelid_marten':
        // 5 doigts semi-étoilés, pouce interne en retrait, pelote en croissant étroit
        return (
          <g fill={ink}>
            <ellipse cx="22" cy="54" rx="5.5" ry="7.2" transform="rotate(-35 22 54)" />
            <ellipse cx="32" cy="34" rx="6" ry="8.8" transform="rotate(-18 32 34)" />
            <ellipse cx="48" cy="24" rx="6.2" ry="9.5" />
            <ellipse cx="66" cy="29" rx="6" ry="9" transform="rotate(14 66 29)" />
            <ellipse cx="78" cy="45" rx="5.8" ry="8" transform="rotate(28 78 45)" />
            {/* Fine trace de griffe */}
            <path d="M47 13 L48 8 L49.5 13 Z" opacity="0.65" />
            <path d="M67 19 L69.5 14 L69.5 20 Z" opacity="0.65" />
            {/* Pelote en croissant */}
            <path d="M31 61 Q51 45 71 61 Q66 72 58 67 Q51 60 44 67 Q36 72 31 61 Z" />
          </g>
        );
      case 'paw_badger':
        // 5 doigts alignés en éventail + LONGUES griffes fouisseuses détachées + pelote réniforme
        return (
          <g fill={ink}>
            {[20, 35, 50, 65, 80].map((x, idx) => {
              const y = idx === 2 ? 39 : idx === 1 || idx === 3 ? 41 : 48;
              const rot = (idx - 2) * 5;
              return (
                <g key={x} transform={`rotate(${rot} ${x} ${y})`}>
                  <ellipse cx={x} cy={y} rx="5.8" ry="8.2" />
                  {/* Longues griffes nettement détachées */}
                  <path d={`M${x - 2.1} ${y - 12} L${x} ${y - 26} L${x + 2.1} ${y - 12} Z`} />
                </g>
              );
            })}
            {/* Large pelote réniforme */}
            <path d="M22 61 C26 54, 74 54, 78 61 C82 70, 74 82, 62 81 C54 80, 52 75, 50 75 C48 75, 46 80, 38 81 C26 82, 18 70, 22 61 Z" />
          </g>
        );
      case 'paw_otter':
        // 5 doigts arrondis en demi-cercle + fine palmure
        return (
          <g fill={ink}>
            {/* Palmure subtile */}
            <path d="M20 47 Q34 22 50 20 Q66 22 80 47 Q66 74 50 77 Q34 74 20 47 Z" opacity="0.22" />
            <ellipse cx="21" cy="54" rx="6.2" ry="8" transform="rotate(-38 21 54)" />
            <ellipse cx="32" cy="34" rx="6.5" ry="8.5" transform="rotate(-18 32 34)" />
            <ellipse cx="50" cy="25" rx="6.8" ry="8.8" />
            <ellipse cx="68" cy="34" rx="6.5" ry="8.5" transform="rotate(18 68 34)" />
            <ellipse cx="79" cy="54" rx="6.2" ry="8" transform="rotate(38 79 54)" />
            <path d="M35 55 C41 47, 59 47, 65 55 C71 65, 65 78, 50 78 C35 78, 29 65, 35 55 Z" />
          </g>
        );
      case 'hare_y':
        // Voie en Y : 2 grandes pattes arrière velues côte à côte DEVANT + 2 petites pattes avant décalées derrière
        return (
          <g fill={ink}>
            {/* Raquettes arrière (devant, haut du schéma) */}
            <ellipse cx="31" cy="29" rx="9.5" ry="21" transform="rotate(-8 31 29)" />
            <ellipse cx="69" cy="29" rx="9.5" ry="21" transform="rotate(8 69 29)" />
            {/* Petites pattes avant décalées en file (base du Y) */}
            <ellipse cx="48" cy="63" rx="6.5" ry="9" />
            <ellipse cx="52" cy="83" rx="6.5" ry="9" />
            {showGuides && (
              <path d="M31 49 L48 63 L52 83 M69 49 L48 63" fill="none" stroke="#8a5422" strokeWidth="1.2" strokeDasharray="3 2.5" opacity="0.65" />
            )}
          </g>
        );
      case 'squirrel_trapezoid':
        // Trapèze d'écureuil : 2 arrière (5 doigts) larges devant + 2 avant (4 doigts) serrées derrière
        return (
          <g fill={ink}>
            {/* Patte arrière gauche (5 doigts) */}
            <g transform="translate(26, 30) rotate(-14)">
              {[-8, -4, 0, 4, 8].map((dx, i) => (
                <path key={i} d={`M${dx} -10 L${dx + (dx < 0 ? -1 : dx > 0 ? 1 : 0)} -20`} stroke={padStroke} strokeWidth="2.6" strokeLinecap="round" />
              ))}
              <ellipse cx="0" cy="1" rx="7" ry="11" />
            </g>
            {/* Patte arrière droite (5 doigts) */}
            <g transform="translate(74, 30) rotate(14)">
              {[-8, -4, 0, 4, 8].map((dx, i) => (
                <path key={i} d={`M${dx} -10 L${dx + (dx < 0 ? -1 : dx > 0 ? 1 : 0)} -20`} stroke={padStroke} strokeWidth="2.6" strokeLinecap="round" />
              ))}
              <ellipse cx="0" cy="1" rx="7" ry="11" />
            </g>
            {/* Deux petites pattes avant serrées (4 doigts) */}
            <g transform="translate(39, 73) rotate(-6)">
              {[-5.5, -1.8, 1.8, 5.5].map((dx, i) => (
                <path key={i} d={`M${dx} -6 L${dx} -14`} stroke={padStroke} strokeWidth="2.2" strokeLinecap="round" />
              ))}
              <ellipse cx="0" cy="1" rx="5.5" ry="6.5" />
            </g>
            <g transform="translate(61, 73) rotate(6)">
              {[-5.5, -1.8, 1.8, 5.5].map((dx, i) => (
                <path key={i} d={`M${dx} -6 L${dx} -14`} stroke={padStroke} strokeWidth="2.2" strokeLinecap="round" />
              ))}
              <ellipse cx="0" cy="1" rx="5.5" ry="6.5" />
            </g>
          </g>
        );
      case 'marmot_pair':
        // Avant (4 doigts) à gauche, Arrière (5 doigts + talon) à droite
        return (
          <g fill={ink}>
            {/* Patte avant : 4 doigts griffus */}
            <g transform="translate(27, 48)">
              {[-10, -3.5, 3.5, 10].map((dx, i) => (
                <g key={i}>
                  <ellipse cx={dx} cy={i === 1 || i === 2 ? -14 : -10} rx="3.4" ry="5.5" />
                  <path d={`M${dx - 1} ${i === 1 || i === 2 ? -20 : -16} L${dx} ${i === 1 || i === 2 ? -26 : -21} L${dx + 1} ${i === 1 || i === 2 ? -20 : -16} Z`} />
                </g>
              ))}
              <path d="M-11 -1 Q0 -6 11 -1 Q12 10 0 11 Q-12 10 -11 -1 Z" />
            </g>
            {/* Patte arrière : 5 doigts + talon allongé */}
            <g transform="translate(71, 52)">
              {[-12, -6, 0, 6, 12].map((dx, i) => (
                <g key={i}>
                  <ellipse cx={dx} cy={i === 2 ? -24 : i === 1 || i === 3 ? -22 : -17} rx="3.1" ry="5.8" />
                  <path d={`M${dx - 0.9} ${i === 2 ? -30 : -26} L${dx} ${i === 2 ? -36 : -31} L${dx + 0.9} ${i === 2 ? -30 : -26} Z`} />
                </g>
              ))}
              <path d="M-12 -10 Q0 -15 12 -10 L10 18 Q0 28 -10 18 Z" />
            </g>
          </g>
        );
      case 'beaver_webbed':
        // Grande patte arrière entièrement palmée à 5 doigts + griffes
        return (
          <g fill={ink}>
            <path d="M46 86 L16 42 C24 28, 33 31, 35 37 L38 18 C46 12, 50 18, 51 28 L57 12 C66 10, 69 18, 67 32 L76 22 C84 26, 82 37, 74 44 L88 46 C86 58, 70 76, 56 86 Z" />
            {/* Légères lignes de doigts et membrane */}
            <path d="M47 72 L24 44 M49 70 L42 22 M52 70 L60 18 M54 72 L75 28" stroke="#f7f5f0" strokeWidth="1.2" opacity="0.3" />
          </g>
        );
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 100 100" className={`${className} text-ink dark:text-night-ink`} role="img" aria-label="Planche d'empreinte">
        {/* Flèche discrète indiquant le sens de marche */}
        <path d="M90 22 L90 10 M87 13 L90 10 L93 13" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.3" strokeLinecap="round" strokeLinejoin="round" />
        {drawShape()}
      </svg>
      {scaleCm != null && (
        <div className="mt-0.5 flex w-full max-w-[92px] items-center gap-1 font-mono text-[9px] text-ink-muted dark:text-night-muted">
          <span className="h-1.5 w-px bg-current opacity-60" />
          <span className="h-px flex-1 bg-current opacity-60" />
          <span className="shrink-0">{scaleCm} cm</span>
          <span className="h-px flex-1 bg-current opacity-60" />
          <span className="h-1.5 w-px bg-current opacity-60" />
        </div>
      )}
    </div>
  );
};

export const GaitMiniSvg: React.FC<{ gait: GaitType }> = ({ gait }) => {
  const c = 'currentColor';
  return (
    <svg viewBox="0 0 120 36" className="h-7 w-24 shrink-0 text-ink-muted dark:text-night-muted" aria-hidden="true">
      <line x1="2" y1="18" x2="118" y2="18" stroke={c} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.35" />
      {gait === 'straight' && (
        <>
          <ellipse cx="14" cy="18" rx="4.5" ry="2.6" fill={c} />
          <ellipse cx="42" cy="18" rx="4.5" ry="2.6" fill={c} />
          <ellipse cx="70" cy="18" rx="4.5" ry="2.6" fill={c} />
          <ellipse cx="98" cy="18" rx="4.5" ry="2.6" fill={c} />
        </>
      )}
      {gait === 'hare_y' && (
        <>
          <g transform="translate(10,0)">
            <ellipse cx="4" cy="18" rx="2.5" ry="1.8" fill={c} />
            <ellipse cx="12" cy="18" rx="2.5" ry="1.8" fill={c} />
            <ellipse cx="22" cy="12" rx="5.5" ry="2.3" fill={c} />
            <ellipse cx="22" cy="24" rx="5.5" ry="2.3" fill={c} />
          </g>
          <g transform="translate(66,0)">
            <ellipse cx="4" cy="18" rx="2.5" ry="1.8" fill={c} />
            <ellipse cx="12" cy="18" rx="2.5" ry="1.8" fill={c} />
            <ellipse cx="22" cy="12" rx="5.5" ry="2.3" fill={c} />
            <ellipse cx="22" cy="24" rx="5.5" ry="2.3" fill={c} />
          </g>
        </>
      )}
      {gait === 'paired_bounds' && (
        <>
          <circle cx="14" cy="14" r="3" fill={c} />
          <circle cx="20" cy="22" r="3" fill={c} />
          <circle cx="52" cy="14" r="3" fill={c} />
          <circle cx="58" cy="22" r="3" fill={c} />
          <circle cx="90" cy="14" r="3" fill={c} />
          <circle cx="96" cy="22" r="3" fill={c} />
        </>
      )}
      {gait === 'trapezoid' && (
        <>
          {[8, 64].map((ox) => (
            <g key={ox} transform={`translate(${ox},0)`}>
              <ellipse cx="8" cy="14" rx="2.5" ry="2" fill={c} />
              <ellipse cx="8" cy="22" rx="2.5" ry="2" fill={c} />
              <ellipse cx="22" cy="9" rx="4" ry="2.2" fill={c} />
              <ellipse cx="22" cy="27" rx="4" ry="2.2" fill={c} />
            </g>
          ))}
        </>
      )}
      {gait === 'alternating' && (
        <>
          <ellipse cx="14" cy="12" rx="4" ry="2.4" fill={c} />
          <ellipse cx="38" cy="24" rx="4" ry="2.4" fill={c} />
          <ellipse cx="64" cy="12" rx="4" ry="2.4" fill={c} />
          <ellipse cx="88" cy="24" rx="4" ry="2.4" fill={c} />
          <ellipse cx="108" cy="12" rx="4" ry="2.4" fill={c} />
        </>
      )}
      {gait === 'heavy_inward' && (
        <>
          <ellipse cx="16" cy="11" rx="4.5" ry="3" transform="rotate(14 16 11)" fill={c} />
          <ellipse cx="42" cy="25" rx="4.5" ry="3" transform="rotate(-14 42 25)" fill={c} />
          <ellipse cx="68" cy="11" rx="4.5" ry="3" transform="rotate(14 68 11)" fill={c} />
          <ellipse cx="94" cy="25" rx="4.5" ry="3" transform="rotate(-14 94 25)" fill={c} />
        </>
      )}
      {gait === 'tail_drag' && (
        <>
          <path d="M4 18 Q30 14 60 19 T116 17" fill="none" stroke={c} strokeWidth="3.2" opacity="0.35" strokeLinecap="round" />
          <ellipse cx="22" cy="8" rx="5.5" ry="3.2" fill={c} />
          <ellipse cx="48" cy="28" rx="5.5" ry="3.2" fill={c} />
          <ellipse cx="78" cy="8" rx="5.5" ry="3.2" fill={c} />
          <ellipse cx="102" cy="28" rx="5.5" ry="3.2" fill={c} />
        </>
      )}
    </svg>
  );
};

export const SpeciesTrackCard: React.FC<{ track: AnatomicalTrack }> = ({ track }) => (
  <div className="rounded-xl border border-stone bg-[#f2efe8]/70 p-4 dark:border-night-border dark:bg-night-elevated/60">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="flex w-full shrink-0 flex-col items-center rounded-lg border border-stone bg-card p-3 sm:w-36 dark:border-night-border dark:bg-night-card">
        <TrackPlateSvg pattern={track.pattern} scaleCm={track.scaleCm} showGuides className="h-24 w-24" />
        <div className="mt-2 flex items-center gap-1 font-mono text-[10px] font-medium text-ink-muted dark:text-night-muted">
          <Ruler className="h-3 w-3" />
          {track.sizeLabel}
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-pine dark:text-emerald-400">
              Empreinte &amp; indices de terrain
            </div>
            <div className="mt-0.5 text-sm font-medium text-ink dark:text-night-ink">
              {track.gaitLabel}
            </div>
          </div>
          <GaitMiniSvg gait={track.gaitType} />
        </div>

        <ul className="space-y-1 text-ink/90 dark:text-night-ink/90">
          {track.keyCriteria.map((c, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine dark:bg-emerald-400" />
              <span>{c}</span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 gap-2 border-t border-stone/80 pt-2 sm:grid-cols-2 dark:border-night-border">
          <div>
            <span className="font-semibold text-ink dark:text-night-ink">Autres indices : </span>
            <span className="text-ink-muted dark:text-night-muted">{track.fieldSigns}</span>
          </div>
          <div>
            <span className="font-semibold text-ink dark:text-night-ink">Confusion possible : </span>
            <span className="text-ink-muted dark:text-night-muted">{track.confusions}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

function shuffle<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

interface QuizQuestion {
  target: AnatomicalTrack;
  options: AnatomicalTrack[];
}

export const TracksGuide: React.FC<TracksGuideProps> = ({ birds }) => {
  const { openBirdDetail, recordActivityStat } = useUserStore();
  const [subMode, setSubMode] = useState<'catalog' | 'compare' | 'quiz'>('catalog');
  const [cat, setCat] = useState<'all' | TrackCategory>('all');
  const [clawFilter, setClawFilter] = useState<'all' | ClawType>('all');
  const [showGuides, setShowGuides] = useState(true);

  // Quiz state
  const [quizList, setQuizList] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const byId = useMemo(() => new Map(birds.map((b) => [b.id, b])), [birds]);

  const items = useMemo(
    () =>
      ANATOMICAL_TRACKS.filter((t) => {
        if (cat !== 'all' && t.category !== cat) return false;
        if (clawFilter !== 'all' && t.claws !== clawFilter) return false;
        return true;
      }),
    [cat, clawFilter]
  );

  const startQuiz = () => {
    const targets = shuffle(ANATOMICAL_TRACKS).slice(0, 8);
    const list: QuizQuestion[] = targets.map((target) => {
      const sameCat = shuffle(
        ANATOMICAL_TRACKS.filter((t) => t.id !== target.id && t.category === target.category)
      );
      const others = shuffle(
        ANATOMICAL_TRACKS.filter((t) => t.id !== target.id && t.category !== target.category)
      );
      const distractors = [...sameCat, ...others].slice(0, 3);
      return { target, options: shuffle([target, ...distractors]) };
    });
    setQuizList(list);
    setQIdx(0);
    setPickedId(null);
    setScore(0);
    setFinished(false);
    setSubMode('quiz');
  };

  const currentQ = quizList[qIdx];

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone pb-3 dark:border-night-border">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'catalog' as const, label: `Catalogue (${ANATOMICAL_TRACKS.length} planches)` },
            { id: 'compare' as const, label: `Comparateur (${TRACK_COMPARISONS.length} duels)` },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSubMode(m.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                subMode === m.id
                  ? 'bg-ink text-parchment dark:bg-night-ink dark:text-night-bg'
                  : 'text-ink-muted hover:bg-stone/60 hover:text-ink dark:text-night-muted dark:hover:bg-night-elevated'
              }`}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={startQuiz}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              subMode === 'quiz'
                ? 'bg-pine text-white dark:bg-emerald-700'
                : 'border border-pine/30 text-pine hover:bg-pine-soft dark:border-emerald-700/60 dark:text-emerald-300 dark:hover:bg-emerald-950/50'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Quiz empreintes
          </button>
        </div>

        {subMode === 'catalog' && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-muted dark:text-night-muted">
            <input
              type="checkbox"
              checked={showGuides}
              onChange={(e) => setShowGuides(e.target.checked)}
              className="accent-pine"
            />
            Repères d’analyse (X, lignes, Y)
          </label>
        )}
      </div>

      {/* 1. CATALOGUE */}
      {subMode === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'Ongulés', 'Carnivores', 'Lagomorphes & Rongeurs'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCat(c)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    cat === c
                      ? 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700'
                      : 'border-stone bg-card text-ink-muted hover:text-ink dark:border-night-border dark:bg-night-card dark:text-night-muted'
                  }`}
                >
                  {c === 'all' ? 'Tous les groupes' : c}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all' as const, label: 'Toutes' },
                { id: 'sabots' as const, label: 'Sabots' },
                { id: 'visibles' as const, label: 'Griffes visibles' },
                { id: 'absentes' as const, label: 'Sans griffes (félins)' },
              ].map((cf) => (
                <button
                  key={cf.id}
                  type="button"
                  onClick={() => setClawFilter(cf.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    clawFilter === cf.id
                      ? 'border-ochre bg-ochre-soft text-[#6d4219] dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-stone bg-transparent text-ink-muted hover:text-ink dark:border-night-border dark:text-night-muted'
                  }`}
                >
                  {cf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map((t) => {
              const found = byId.get(t.speciesId);
              return (
                <article
                  key={t.id}
                  className="flex flex-col rounded-xl border border-stone bg-card p-4 transition-colors hover:border-stone-deep dark:border-night-border dark:bg-night-card"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex w-28 shrink-0 flex-col items-center rounded-lg border border-stone/80 bg-[#f2efe8] p-2 dark:border-night-border dark:bg-night-elevated">
                      <TrackPlateSvg
                        pattern={t.pattern}
                        scaleCm={t.scaleCm}
                        showGuides={showGuides}
                        className="h-24 w-24"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-ink-muted dark:text-night-muted">
                        {t.category}
                      </div>
                      <h3 className="mt-0.5 font-display text-lg font-semibold leading-snug text-ink dark:text-night-ink">
                        {t.speciesName}
                      </h3>
                      <p className="text-xs italic text-ink-muted dark:text-night-muted">
                        {t.scientificName}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 font-mono text-[11px] font-medium text-pine dark:text-emerald-400">
                        <Ruler className="h-3.5 w-3.5" />
                        {t.sizeLabel}
                      </div>
                      <div className="mt-1 text-[11px] text-ink-muted dark:text-night-muted">
                        Foulée : {t.strideCm}
                      </div>
                    </div>
                  </div>

                  {/* Mini gait strip */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-y border-stone/70 py-2 dark:border-night-border">
                    <span className="text-[11px] text-ink-muted dark:text-night-muted">
                      <strong className="font-medium text-ink dark:text-night-ink">Allure :</strong> {t.gaitLabel}
                    </span>
                    <GaitMiniSvg gait={t.gaitType} />
                  </div>

                  <ul className="mt-3 space-y-1 text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                    {t.keyCriteria.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pine dark:bg-emerald-400" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 space-y-1 text-[11px] text-ink-muted dark:text-night-muted">
                    <p>
                      <strong className="font-medium text-ink dark:text-night-ink">Indices associés :</strong>{' '}
                      {t.fieldSigns}
                    </p>
                    <p>
                      <strong className="font-medium text-ink dark:text-night-ink">Confusion :</strong>{' '}
                      {t.confusions}
                    </p>
                  </div>

                  {found && (
                    <button
                      type="button"
                      onClick={() => openBirdDetail(found.id)}
                      className="mt-auto inline-flex items-center gap-1 self-end pt-3 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
                    >
                      Fiche {found.frenchName}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. COMPARATEUR D'EMPREINTES */}
      {subMode === 'compare' && (
        <div className="space-y-6">
          {TRACK_COMPARISONS.map((comp) => (
            <section
              key={comp.id}
              className="rounded-xl border border-stone bg-card p-5 dark:border-night-border dark:bg-night-card"
            >
              <div className="mb-4 flex flex-col gap-1 border-b border-stone/70 pb-3 dark:border-night-border">
                <h3 className="font-display text-xl font-semibold text-ink dark:text-night-ink">
                  {comp.title}
                </h3>
                <p className="text-xs text-ink-muted dark:text-night-muted">{comp.subtitle}</p>
                <p className="mt-1 text-xs font-medium text-pine dark:text-emerald-400">
                  Méthode : {comp.rule}
                </p>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  comp.items.length === 2
                    ? 'sm:grid-cols-2'
                    : comp.items.length === 3
                    ? 'sm:grid-cols-3'
                    : 'sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {comp.items.map((item) => {
                  const linked = item.speciesId ? byId.get(item.speciesId) : undefined;
                  return (
                    <div
                      key={item.name}
                      className="flex flex-col rounded-lg border border-stone/80 bg-parchment/50 p-3 dark:border-night-border dark:bg-night-elevated/50"
                    >
                      <div className="mx-auto flex w-full max-w-[140px] flex-col items-center rounded-lg border border-stone/70 bg-card p-2 dark:border-night-border dark:bg-night-card">
                        <TrackPlateSvg
                          pattern={item.pattern}
                          scaleCm={item.scaleCm}
                          showGuides
                          className="h-24 w-24"
                        />
                      </div>
                      <h4 className="mt-3 font-display text-base font-semibold text-ink dark:text-night-ink">
                        {item.name}
                      </h4>
                      <div className="font-mono text-[11px] text-pine dark:text-emerald-400">
                        {item.size}
                      </div>
                      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-ink-muted dark:text-night-muted">
                        {item.key}
                      </p>
                      {linked && (
                        <button
                          type="button"
                          onClick={() => openBirdDetail(linked.id)}
                          className="mt-2 inline-flex items-center gap-1 self-start text-[11px] font-medium text-pine hover:underline dark:text-emerald-400"
                        >
                          Voir la fiche <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 3. QUIZ EMPREINTES */}
      {subMode === 'quiz' && (
        <div className="mx-auto max-w-2xl rounded-xl border border-stone bg-card p-6 dark:border-night-border dark:bg-night-card">
          {finished ? (
            <div className="space-y-4 py-4 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-pine dark:text-emerald-400">
                Session terminée
              </div>
              <h3 className="font-display text-3xl font-semibold text-ink dark:text-night-ink">
                {score} / {quizList.length}
              </h3>
              <p className="text-sm text-ink-muted dark:text-night-muted">
                {score >= 7
                  ? 'Excellente lecture de piste.'
                  : score >= 5
                  ? 'Bon niveau ; révisez les duels Loup/Lynx et Cerf/Sanglier.'
                  : 'Parcourez le comparateur d’empreintes pour fixer les critères de griffes et de coussinets.'}
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-4 py-2 text-xs font-medium text-white hover:bg-pine-dark dark:bg-emerald-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Nouvelle série
                </button>
                <button
                  type="button"
                  onClick={() => setSubMode('compare')}
                  className="rounded-lg border border-stone px-4 py-2 text-xs font-medium text-ink hover:border-pine dark:border-night-border dark:text-night-ink"
                >
                  Revoir le comparateur
                </button>
              </div>
            </div>
          ) : currentQ ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs text-ink-muted dark:text-night-muted">
                <span>
                  Question {qIdx + 1} sur {quizList.length}
                </span>
                <span className="font-mono font-medium text-pine dark:text-emerald-400">
                  Score : {score}
                </span>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-stone bg-[#f2efe8] p-6 dark:border-night-border dark:bg-night-elevated">
                <TrackPlateSvg
                  pattern={currentQ.target.pattern}
                  scaleCm={currentQ.target.scaleCm}
                  showGuides={pickedId !== null}
                  className="h-44 w-44"
                />
                <p className="mt-3 text-center text-xs text-ink-muted dark:text-night-muted">
                  Substrat : {currentQ.target.substrate} · Foulée : {currentQ.target.strideCm}
                </p>
              </div>

              <h3 className="font-display text-lg font-semibold text-ink dark:text-night-ink">
                À qui appartient cette empreinte ?
              </h3>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentQ.options.map((opt) => {
                  const chosen = pickedId === opt.id;
                  const isCorrect = opt.id === currentQ.target.id;
                  let cls =
                    'border-stone bg-parchment/50 text-ink hover:border-pine dark:border-night-border dark:bg-night-elevated/60 dark:text-night-ink';
                  if (pickedId !== null) {
                    if (isCorrect) {
                      cls =
                        'border-pine bg-pine-soft text-pine dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200';
                    } else if (chosen) {
                      cls =
                        'border-[#8c3b32] bg-[#f6eae8] text-[#702b24] dark:border-red-700 dark:bg-red-950/40 dark:text-red-200';
                    } else {
                      cls = 'border-stone/60 opacity-50 dark:border-night-border';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={pickedId !== null}
                      onClick={() => {
                        setPickedId(opt.id);
                        if (opt.id === currentQ.target.id) setScore((s) => s + 1);
                      }}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors ${cls}`}
                    >
                      <span>{opt.speciesName}</span>
                      {pickedId !== null && isCorrect && <Check className="h-4 w-4 shrink-0" />}
                      {pickedId !== null && chosen && !isCorrect && <X className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {pickedId !== null && (
                <div className="space-y-3 border-t border-stone pt-4 dark:border-night-border">
                  <div className="text-xs leading-relaxed text-ink/90 dark:text-night-ink/90">
                    <strong>{currentQ.target.speciesName}</strong> ({currentQ.target.sizeLabel}) —{' '}
                    {currentQ.target.keyCriteria[0]} {currentQ.target.keyCriteria[1]}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {byId.get(currentQ.target.speciesId) && (
                      <button
                        type="button"
                        onClick={() => openBirdDetail(currentQ.target.speciesId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-pine hover:underline dark:text-emerald-400"
                      >
                        Ouvrir la fiche <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (qIdx + 1 >= quizList.length) {
                          recordActivityStat('tracksQuiz', score);
                          setFinished(true);
                        } else {
                          setQIdx((i) => i + 1);
                          setPickedId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-parchment hover:opacity-90 dark:bg-night-ink dark:text-night-bg"
                    >
                      {qIdx + 1 >= quizList.length ? 'Voir le résultat' : 'Suivante'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
