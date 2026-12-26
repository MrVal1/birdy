import type { Bird, UserState } from '../types/bird';
import { ANATOMICAL_TRACKS } from './trackingData';

export interface ProtectionStatus {
  level: 'protegee' | 'reglementee' | 'chassable' | 'introduite';
  shortLabel: string;
  detail: string;
  reference: string;
  badgeClass: string;
}

const HUNTABLE_BIRDS = new Set([
  'canard-colvert', 'sarcelle-d-hiver', 'canard-pilet', 'canard-siffleur', 'canard-chipeau',
  'canard-souchet', 'fuligule-morillon', 'fuligule-milouin', 'oie-cendree',
  'faisan-de-colchide', 'perdrix-grise', 'perdrix-rouge', 'perdrix-bartavelle',
  'caille-des-bles', 'becasse-des-bois', 'pigeon-ramier', 'pigeon-colombin',
  'tourterelle-des-bois', 'grive-musicienne', 'grive-draine', 'grive-mauvis', 'grive-litorne',
  'merle-noir', 'corneille-noire', 'corbeau-freux', 'pie-bavarde', 'geai-des-chenes',
  'etourneau-sansonnet', 'alouette-des-champs', 'tetras-lyre', 'lagopede-alpin',
]);

const HUNTABLE_MAMMALS = new Set([
  'cerf-elaphe', 'chevreuil', 'sanglier', 'chamois', 'renard-roux', 'blaireau-europeen',
  'lievre-d-europe', 'lievre-variable', 'lapin-de-garenne', 'marmotte-des-alpes',
  'fouine', 'martre-des-pins', 'belette-d-europe', 'putois-d-europe', 'daim', 'mouflon-corse',
]);

const PROTECTED_BUTTERFLIES = new Set([
  'apollon', 'semi-apollon', 'azuré-du-serpolet', 'azure-du-serpolet', 'cuivre-des-marais',
  'damier-de-la-succise', 'isabelle', 'alexanor', 'diane', 'proserpine',
]);

export function getFrenchProtectionStatus(bird: Bird): ProtectionStatus {
  if (bird.biogeoStatus === 'introduit') {
    return {
      level: 'introduite',
      shortLabel: 'Espèce introduite',
      detail: 'Espèce non autochtone introduite en France métropolitaine (statut réglementaire spécifique selon le Code de l’environnement).',
      reference: 'INPN / Code env. L411-5',
      badgeClass:
        'bg-[#efeae0] text-[#575046] border border-[#d6cfc0] dark:bg-night-elevated dark:text-night-muted dark:border-night-border',
    };
  }

  if (bird.animalClass === 'amphibien' || bird.animalClass === 'reptile') {
    return {
      level: 'protegee',
      shortLabel: 'Intégralement protégée',
      detail: 'Destruction, capture, perturbation intentionnelle et dégradation des habitats de reproduction interdites sur tout le territoire.',
      reference: 'AM du 8 janvier 2021',
      badgeClass:
        'bg-[#e6f0ec] text-[#1f5c4a] border border-[#bfd6cc] dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
    };
  }

  if (bird.animalClass === 'oiseau') {
    if (HUNTABLE_BIRDS.has(bird.id)) {
      const sensitive = bird.id === 'lagopede-alpin' || bird.id === 'tetras-lyre' || bird.id === 'perdrix-bartavelle';
      return {
        level: 'reglementee',
        shortLabel: sensitive ? 'Chassable / moratoires locaux' : 'Espèce réglementée (chasse)',
        detail: sensitive
          ? 'Espèce d’intérêt patrimonial alpin soumise à des plans de gestion stricts et moratoires départementaux.'
          : 'Espèce inscrite à la liste des oiseaux chassables sous périodes et quotas départementaux stricts.',
        reference: 'AM du 26 juin 1987 / CE',
        badgeClass:
          'bg-[#f3ece2] text-[#6d451d] border border-[#dfd0bc] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/50',
      };
    }
    return {
      level: 'protegee',
      shortLabel: 'Intégralement protégée',
      detail: 'Espèce protégée en France : capture, destruction des nids/œufs et perturbation intentionnelle strictement interdites.',
      reference: 'AM du 29 octobre 2009',
      badgeClass:
        'bg-[#e6f0ec] text-[#1f5c4a] border border-[#bfd6cc] dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
    };
  }

  if (bird.animalClass === 'mammifere') {
    if (HUNTABLE_MAMMALS.has(bird.id)) {
      return {
        level: 'chassable',
        shortLabel: 'Statut réglementé (gestion)',
        detail: 'Espèce soumise au plan de chasse ou à une réglementation départementale (ex. Marmotte et Lièvre variable selon les secteurs).',
        reference: 'AM du 26 juin 1987',
        badgeClass:
          'bg-[#f3ece2] text-[#6d451d] border border-[#dfd0bc] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/50',
      };
    }
    return {
      level: 'protegee',
      shortLabel: 'Intégralement protégée',
      detail: 'Mammifère protégé en France (carnivores, chiroptères, bouquetin, castor, loutre, cétacés…).',
      reference: 'AM du 23 avril 2007',
      badgeClass:
        'bg-[#e6f0ec] text-[#1f5c4a] border border-[#bfd6cc] dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
    };
  }

  if (bird.animalClass === 'poisson') {
    const protectedFish = ['apron-du-rhone', 'ombre-commun', 'chabot', 'saumon-atlantique', 'anguille-d-europe'].some((k) =>
      bird.id.includes(k)
    );
    return protectedFish
      ? {
          level: 'protegee',
          shortLabel: 'Frayères / espèce protégée',
          detail: 'Protection des habitats aquatiques et frayères ; pêche strictement encadrée ou interdite selon l’espèce.',
          reference: 'AM du 8 décembre 1988',
          badgeClass:
            'bg-[#e7eef3] text-[#2b5474] border border-[#c5d6e3] dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/50',
        }
      : {
          level: 'reglementee',
          shortLabel: 'Gestion piscicole',
          detail: 'Soumise aux périodes d’ouverture et tailles légales de capture fixées par les fédérations de pêche.',
          reference: 'Code env. L436-5',
          badgeClass:
            'bg-[#e8eff0] text-[#32575e] border border-[#c6d6d9] dark:bg-[#19282b] dark:text-[#b4d0d4] dark:border-[#2e484d]',
        };
  }

  // Papillons
  if (PROTECTED_BUTTERFLIES.has(bird.id) || ['CR', 'EN', 'VU'].includes(bird.iucnFrancePrimary)) {
    return {
      level: 'protegee',
      shortLabel: 'Insecte protégé',
      detail: 'Capture, prélèvement et destruction des plantes-hôtes protégées interdits en France.',
      reference: 'AM du 23 avril 2007',
      badgeClass:
        'bg-[#e6f0ec] text-[#1f5c4a] border border-[#bfd6cc] dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
    };
  }

  return {
    level: 'reglementee',
    shortLabel: 'Observation libre (fragile)',
    detail: 'Non protégée au niveau national mais sensible au fauchage précoce et aux pesticides ; éviter la capture.',
    reference: 'INPN / Liste Rouge',
    badgeClass:
      'bg-[#efeae0] text-[#575046] border border-[#d6cfc0] dark:bg-night-elevated dark:text-night-muted dark:border-night-border',
  };
}

export interface ParkRegulation {
  status: string;
  dogs: string;
  drones: string;
  bivouac: string;
  quietness: string;
  flora: string;
  officialUrl: string;
}

export const PARK_REGULATIONS: Record<string, ParkRegulation> = {
  vanoise: {
    status: 'Cœur de Parc national',
    dogs: 'Interdits même tenus en laisse en cœur de parc (hors exceptions assistance).',
    drones: 'Survol strictement interdit sous 1 000 m du sol.',
    bivouac: 'Autorisé uniquement sur les aires dédiées près des refuges (19 h – 8 h).',
    quietness: 'Zones de quiétude hivernale strictes (Tétras lyre, Lagopède).',
    flora: 'Cueillette strictement interdite en cœur de parc.',
    officialUrl: 'https://www.vanoise-parcnational.fr/',
  },
  ecrins: {
    status: 'Cœur de Parc national',
    dogs: 'Interdits en cœur de parc, même en laisse.',
    drones: 'Survol interdit sous 1 000 m du sol.',
    bivouac: 'Toléré de 19 h à 9 h à plus d’une heure de marche des limites du parc.',
    quietness: 'Éviter les crêtes ventées et zones boisées balisées en hiver.',
    flora: 'Cueillette interdite (génépi, lys orangé, edelweiss…).',
    officialUrl: 'https://www.ecrins-parcnational.fr/',
  },
  mercantour: {
    status: 'Cœur de Parc national',
    dogs: 'Interdits en cœur de parc, même en laisse.',
    drones: 'Survol interdit sous 1 000 m du sol.',
    bivouac: 'Autorisé de 19 h à 9 h à plus d’une heure d’un accès routier.',
    quietness: 'Zones de protection Gypaète et Tétras lyre à respecter.',
    flora: 'Cueillette strictement interdite.',
    officialUrl: 'https://www.mercantour-parcnational.fr/',
  },
  mont_blanc: {
    status: 'Réserves naturelles (Aiguilles Rouges / Contamines)',
    dogs: 'Interdits dans les réserves naturelles des Aiguilles Rouges et de Sixt.',
    drones: 'Interdits dans les réserves naturelles.',
    bivouac: 'Autorisé de 19 h à 9 h (sauf interdiction ponctuelle lacs sensibles).',
    quietness: 'Zones de quiétude hivernale balisées autour de Chamonix.',
    flora: 'Cueillette interdite en réserve naturelle.',
    officialUrl: 'https://www.reserves-naturelles.org/',
  },
  queyras: {
    status: 'Parc naturel régional',
    dogs: 'Tolérés tenus en laisse (attention aux chiens de protection Patous).',
    drones: 'Interdits dans les zones sensibles / réserves naturelles nationales.',
    bivouac: 'Toléré du coucher au lever du soleil en restant discret.',
    quietness: 'Respecter les secteurs hivernaux balisés Tétras lyre et Lagopède.',
    flora: 'Cueillette limitée et interdite pour les espèces protégées (génépi réglementé).',
    officialUrl: 'https://www.pnr-queyras.fr/',
  },
  vercors: {
    status: 'PNR & Réserve naturelle des Hauts-Plateaux',
    dogs: 'Interdits sur la Réserve des Hauts-Plateaux (même en laisse).',
    drones: 'Interdits dans la Réserve naturelle.',
    bivouac: 'Autorisé de 17 h à 9 h sur la Réserve (pas de feu au sol).',
    quietness: 'Respecter la quiétude hivernale (Tétras lyre, Bouquetin réintroduit).',
    flora: 'Cueillette interdite sur la Réserve naturelle.',
    officialUrl: 'https://www.parc-du-vercors.fr/',
  },
  defile_ecluse: {
    status: 'Site de migration & Réserves lacustres',
    dogs: 'Tenus en laisse obligatoire près des roselières et zones de nidification.',
    drones: 'Fortement déconseillés et interdits sur les réserves ornithologiques.',
    bivouac: 'Interdit dans les réserves naturelles des rives et marais.',
    quietness: 'Rester sur les observatoires et sentiers aménagés en période migratoire.',
    flora: 'Cueillette interdite dans les réserves naturelles.',
    officialUrl: 'https://www.faune-france.org/',
  },
};

export interface ParkCrestDefinition {
  id: string;
  title: string;
  subtitle: string;
  motto: string;
  color: string;
  shape: 'shield' | 'diamond' | 'circle' | 'hexagon';
  requiredSpeciesIds?: string[];
}

export interface EvaluatedCrest extends ParkCrestDefinition {
  current: number;
  target: number;
  unlocked: boolean;
  items: { id: string; label: string; done: boolean }[];
}

export function evaluateParkCrests(birds: Bird[], state: UserState): EvaluatedCrest[] {
  const byId = new Map(birds.map((b) => [b.id, b]));
  const observedIds = new Set(state.sightings.map((s) => s.birdId));
  const isDone = (id: string) => Boolean(state.progress[id]?.mastered || observedIds.has(id));

  const bigFive = [
    'gypaete-barbu',
    'aigle-royal',
    'bouquetin-des-alpes',
    'chamois',
    'marmotte-des-alpes',
  ];
  const snowSurvivors = ['lagopede-alpin', 'niverolle-alpine', 'lievre-variable', 'hermine'];
  const herpetoBirds = birds.filter(
    (b) => (b.animalClass === 'reptile' || b.animalClass === 'amphibien') && isDone(b.id)
  );
  const trackedMammals = ANATOMICAL_TRACKS.filter((t) => isDone(t.speciesId));

  const buildSpeciesItems = (ids: string[]) =>
    ids.map((id) => ({
      id,
      label: byId.get(id)?.frenchName || id,
      done: isDone(id),
    }));

  const bigFiveItems = buildSpeciesItems(bigFive);
  const bigFiveCur = bigFiveItems.filter((i) => i.done).length;

  const snowItems = buildSpeciesItems(snowSurvivors);
  const snowCur = snowItems.filter((i) => i.done).length;

  const duelCur = state.duelCorrectCount || 0;
  const audioCur = state.handsFreeCompleted || 0;
  const tracksScore = state.tracksQuizPassed || 0;

  return [
    {
      id: 'big-five-alpes',
      title: 'Big Five des Alpes',
      subtitle: 'Observer ou maîtriser les 5 emblèmes d’altitude',
      motto: 'Vanoise · Écrins · Mercantour',
      color: '#1f5c4a',
      shape: 'shield',
      requiredSpeciesIds: bigFive,
      current: bigFiveCur,
      target: 5,
      unlocked: bigFiveCur >= 5,
      items: bigFiveItems,
    },
    {
      id: 'survivants-neiges',
      title: 'Survivants des Neiges',
      subtitle: 'Les 4 spécialistes du camouflage hivernal alpin',
      motto: 'Étage nival & subalpin',
      color: '#2b5b84',
      shape: 'diamond',
      requiredSpeciesIds: snowSurvivors,
      current: snowCur,
      target: 4,
      unlocked: snowCur >= 4,
      items: snowItems,
    },
    {
      id: 'maitre-sosies',
      title: 'Maître des Sosies',
      subtitle: 'Réussir 10 identifications en Duel de sosies ou Plumages',
      motto: 'Rigueur de terrain',
      color: '#8a5422',
      shape: 'hexagon',
      current: Math.min(10, duelCur),
      target: 10,
      unlocked: duelCur >= 10,
      items: [],
    },
    {
      id: 'oreille-or',
      title: 'Oreille d’Or',
      subtitle: 'Compléter 10 révisions en mode Audio mains-libres',
      motto: 'Écoute matinale',
      color: '#32575e',
      shape: 'circle',
      current: Math.min(10, audioCur),
      target: 10,
      unlocked: audioCur >= 10,
      items: [],
    },
    {
      id: 'herpetologue',
      title: 'Herpétologue serein',
      subtitle: 'Maîtriser ou observer 6 reptiles et amphibiens de France',
      motto: 'Vipères, couleuvres & tritons',
      color: '#4a5d32',
      shape: 'shield',
      current: Math.min(6, herpetoBirds.length),
      target: 6,
      unlocked: herpetoBirds.length >= 6,
      items: herpetoBirds.slice(0, 6).map((b) => ({ id: b.id, label: b.frenchName, done: true })),
    },
    {
      id: 'pisteur-alpes',
      title: 'Pisteur des Alpes',
      subtitle: 'Score ≥ 6/8 au quiz empreintes et 5 mammifères pistés',
      motto: 'Lecture de neige',
      color: '#6d451d',
      shape: 'hexagon',
      current: (tracksScore >= 6 ? 1 : 0) + Math.min(5, trackedMammals.length),
      target: 6,
      unlocked: tracksScore >= 6 && trackedMammals.length >= 5,
      items: [
        {
          id: 'tracks-quiz',
          label: `Quiz empreintes (${tracksScore}/8)`,
          done: tracksScore >= 6,
        },
        ...trackedMammals.slice(0, 5).map((t) => ({
          id: t.speciesId,
          label: t.speciesName,
          done: true,
        })),
      ],
    },
  ];
}
