import type {
  AlpineTier,
  AltitudeBeltId,
  AnimalClass,
  BirdColor,
  Difficulty,
  HabitatId,
  PresenceCode,
  SilhouetteId,
  SizeClass,
} from '../types/bird';

export const ANIMAL_CLASS_META: Record<
  AnimalClass,
  {
    label: string;
    singular: string;
    badgeClass: string;
    chipActiveClass: string;
    description: string;
  }
> = {
  oiseau: {
    label: 'Oiseaux',
    singular: 'Oiseau',
    badgeClass:
      'bg-[#e6f0ec] text-[#1f5c4a] border border-[#c7dcd3] dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/50',
    chipActiveClass: 'border-pine bg-pine text-white dark:border-emerald-700 dark:bg-emerald-700',
    description: 'Avifaune métropolitaine (AviList 2026)',
  },
  mammifere: {
    label: 'Mammifères',
    singular: 'Mammifère',
    badgeClass:
      'bg-[#f3ece2] text-[#6d451d] border border-[#dfd0bc] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/50',
    chipActiveClass: 'border-[#6d451d] bg-[#6d451d] text-white dark:border-amber-800 dark:bg-amber-800',
    description: 'Ongulés, carnivores, rongeurs, chauves-souris & cétacés',
  },
  reptile: {
    label: 'Reptiles',
    singular: 'Reptile',
    badgeClass:
      'bg-[#edf0e6] text-[#4a5d32] border border-[#cfd8bf] dark:bg-[#232b1c] dark:text-[#c7d5b2] dark:border-[#3e4c30]',
    chipActiveClass: 'border-[#4a5d32] bg-[#4a5d32] text-white dark:border-[#556b3a] dark:bg-[#556b3a]',
    description: 'Vipères, couleuvres, lézards, orvet & tortues',
  },
  amphibien: {
    label: 'Amphibiens',
    singular: 'Amphibien',
    badgeClass:
      'bg-[#e7eef3] text-[#2b5474] border border-[#c5d6e3] dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/50',
    chipActiveClass: 'border-glacier bg-glacier text-white dark:border-sky-800 dark:bg-sky-800',
    description: 'Salamandres, tritons, grenouilles, crapauds & rainettes',
  },
  poisson: {
    label: 'Poissons',
    singular: 'Poisson',
    badgeClass:
      'bg-[#e8eff0] text-[#32575e] border border-[#c6d6d9] dark:bg-[#19282b] dark:text-[#b4d0d4] dark:border-[#2e484d]',
    chipActiveClass: 'border-[#32575e] bg-[#32575e] text-white dark:border-[#3d6870] dark:bg-[#3d6870]',
    description: 'Poissons d’eau douce des torrents, lacs alpins & rivières',
  },
  papillon: {
    label: 'Papillons',
    singular: 'Papillon',
    badgeClass:
      'bg-[#f1ebe8] text-[#6d3e34] border border-[#dccbc4] dark:bg-[#2c1f1c] dark:text-[#dcbcb5] dark:border-[#4c342f]',
    chipActiveClass: 'border-[#6d3e34] bg-[#6d3e34] text-white dark:border-[#7d493e] dark:bg-[#7d493e]',
    description: 'Rhopalocères (papillons de jour) de France & des Alpes',
  },
};

export const HABITAT_LABELS: Record<HabitatId, string> = {
  haute_montagne: 'Haute montagne & alpages',
  foret_coniferes: 'Forêts de conifères',
  foret_feuillus: 'Forêts de feuillus',
  zones_humides: 'Zones humides & lacs',
  littoral_mer: 'Littoral & haute mer',
  plaines_bocages: 'Plaines, prairies & bocages',
  villes_jardins: 'Villes, villages & jardins',
  mediterranee: 'Méditerranée & garrigue',
  falaises_rochers: 'Falaises, gorges & rochers',
  torrents_rivieres: 'Torrents & rivières',
};

export const ALTITUDE_BELT_LABELS: Record<AltitudeBeltId, string> = {
  nival: 'Nival (> 2 800 m)',
  alpin: 'Alpin (2 200 – 2 800 m)',
  subalpin: 'Subalpin (1 600 – 2 200 m)',
  montagnard: 'Montagnard (800 – 1 600 m)',
  collineen: 'Collinéen (< 800 m)',
};

export const ALPINE_TIER_META: Record<
  AlpineTier,
  { label: string; badge: string; className: string }
> = {
  specialiste: {
    label: 'Spécialiste alpin',
    badge: 'Alpin',
    className:
      'bg-glacier text-white dark:bg-sky-800 dark:text-sky-50',
  },
  montagnard: {
    label: 'Montagnard',
    badge: 'Montagne',
    className:
      'bg-glacier-soft text-glacier border border-glacier/25 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/50',
  },
  present: {
    label: 'Présent dans les Alpes',
    badge: 'Alpes',
    className:
      'bg-pine-soft text-pine border border-pine/20 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/50',
  },
  plaines: {
    label: 'Plaines & côtes',
    badge: 'Plaine / Côte',
    className:
      'bg-stone/70 text-ink-muted dark:bg-night-elevated dark:text-night-muted',
  },
  erratique: {
    label: 'Erratique / occasionnel',
    badge: 'Erratique',
    className:
      'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/40',
  },
};

export const SILHOUETTE_LABELS: Record<SilhouetteId, string> = {
  passereau: 'Passereau',
  rapace_diurne: 'Rapace diurne',
  rapace_nocturne: 'Chouette / Hibou',
  oiseau_eau: 'Oiseau d’eau (canard, grèbe, cormoran)',
  limicole_echassier: 'Échassier / Limicole',
  gallinace: 'Gallinacé (tétras, lagopède, perdrix)',
  pic_grimpeur: 'Pic / Grimpeur',
  corvide: 'Corvidé (corbeau, chocard, pie, geai)',
  oiseau_marin: 'Oiseau marin (goéland, mouette, puffin)',
  colombe_coucou: 'Pigeon / Tourterelle / Coucou',
  martinet_hirondelle: 'Hirondelle / Martinet',
  ongule_montagne: 'Ongulé (bouquetin, chamois, cerf, chevreuil)',
  carnivore: 'Carnivore (loup, lynx, renard, martre, hermine)',
  rongeur_lagomorphe: 'Rongeur / Lièvre / Insectivore (marmotte, écureuil)',
  chauve_souris: 'Chauve-souris (chiroptère)',
  mammifere_marin: 'Mammifère marin (dauphin, baleine, phoque)',
  serpent: 'Serpent (vipère, couleuvre)',
  lezard: 'Lézard / Gecko / Orvet',
  tortue: 'Tortue (terrestre, aquatique, marine)',
  salamandre_triton: 'Salamandre / Triton / Spélerpès',
  grenouille_crapaud: 'Grenouille / Crapaud / Rainette',
  poisson_riviere: 'Poisson d’eau douce',
  papillon_jour: 'Papillon de jour',
};

export const SILHOUETTES_BY_CLASS: Record<AnimalClass, SilhouetteId[]> = {
  oiseau: [
    'passereau',
    'rapace_diurne',
    'rapace_nocturne',
    'oiseau_eau',
    'limicole_echassier',
    'gallinace',
    'pic_grimpeur',
    'corvide',
    'oiseau_marin',
    'colombe_coucou',
    'martinet_hirondelle',
  ],
  mammifere: [
    'ongule_montagne',
    'carnivore',
    'rongeur_lagomorphe',
    'chauve_souris',
    'mammifere_marin',
  ],
  reptile: ['serpent', 'lezard', 'tortue'],
  amphibien: ['salamandre_triton', 'grenouille_crapaud'],
  poisson: ['poisson_riviere'],
  papillon: ['papillon_jour'],
};

export const SIZE_CLASS_META: Record<
  SizeClass,
  { label: string; ref: string; cmRange: string }
> = {
  tres_petit: { label: 'Très petit', ref: 'Roitelet – Mésange', cmRange: '< 14 cm' },
  petit: { label: 'Petit', ref: 'Moineau – Rougequeue', cmRange: '14 – 20 cm' },
  moyen: { label: 'Moyen', ref: 'Merle – Pigeon', cmRange: '21 – 40 cm' },
  grand: { label: 'Grand', ref: 'Corneille – Buse', cmRange: '41 – 70 cm' },
  tres_grand: { label: 'Très grand', ref: 'Héron – Aigle – Gypaète', cmRange: '> 70 cm' },
};

export const COLOR_META: Record<BirdColor, { label: string; hex: string; border?: boolean }> = {
  noir: { label: 'Noir', hex: '#1c1f1e' },
  blanc: { label: 'Blanc', hex: '#f8fafc', border: true },
  gris: { label: 'Gris', hex: '#7c878e' },
  brun: { label: 'Brun', hex: '#7a5230' },
  roux: { label: 'Roux / Orange', hex: '#c86a2b' },
  jaune: { label: 'Jaune', hex: '#d8a726' },
  bleu: { label: 'Bleu', hex: '#2e6f9e' },
  vert: { label: 'Vert', hex: '#3d7a4a' },
  rouge: { label: 'Rouge', hex: '#b5332a' },
};

export const DIFFICULTY_META: Record<Difficulty, { label: string; className: string }> = {
  debutant: {
    label: 'Débutant',
    className: 'bg-[#e6f0ec] text-[#1f5c4a] border-[#c7dcd3] dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/50',
  },
  intermediaire: {
    label: 'Intermédiaire',
    className: 'bg-[#e7eef3] text-[#2b5474] border-[#c5d6e3] dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/50',
  },
  avance: {
    label: 'Avancé',
    className: 'bg-[#f3ece2] text-[#6d451d] border-[#dfd0bc] dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800/50',
  },
  expert: {
    label: 'Expert',
    className: 'bg-[#f4e9e7] text-[#7a312a] border-[#dfc6c2] dark:bg-[#2f1d1b] dark:text-[#e3bcb7] dark:border-[#553430]',
  },
};

export const PRESENCE_META: Record<PresenceCode, { label: string; short: string; className: string }> = {
  NI: {
    label: 'Nicheur en France',
    short: 'NI',
    className: 'bg-[#e6f0ec] text-[#1f5c4a] dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  HI: {
    label: 'Hivernant en France',
    short: 'HI',
    className: 'bg-[#e7eef3] text-[#2b5474] dark:bg-sky-950/60 dark:text-sky-200',
  },
  PA: {
    label: 'De passage / migrateur',
    short: 'PA',
    className: 'bg-[#f3ece2] text-[#6d451d] dark:bg-amber-950/50 dark:text-amber-200',
  },
};

export const IUCN_META: Record<
  string,
  { label: string; description: string; className: string; rank: number }
> = {
  EX: {
    label: 'Éteint',
    description: 'Aucun individu vivant connu dans le monde.',
    className: 'bg-zinc-900 text-white',
    rank: 9,
  },
  RE: {
    label: 'Disparu localement',
    description: 'Espèce éteinte en France métropolitaine.',
    className: 'bg-purple-900 text-white',
    rank: 8,
  },
  CR: {
    label: 'En danger critique',
    description: 'Risque extrêmement élevé de disparition.',
    className: 'bg-red-700 text-white',
    rank: 7,
  },
  EN: {
    label: 'En danger',
    description: 'Risque très élevé de disparition.',
    className: 'bg-orange-600 text-white',
    rank: 6,
  },
  VU: {
    label: 'Vulnérable',
    description: 'Risque élevé de disparition à moyen terme.',
    className: 'bg-amber-500 text-zinc-950',
    rank: 5,
  },
  NT: {
    label: 'Quasi menacé',
    description: 'Proche des seuils de menace.',
    className: 'bg-lime-600 text-white',
    rank: 4,
  },
  LC: {
    label: 'Préoccupation mineure',
    description: 'Population actuellement jugée stable ou abondante.',
    className: 'bg-emerald-700 text-white',
    rank: 3,
  },
  DD: {
    label: 'Données insuffisantes',
    description: 'Informations trop limitées pour évaluer le risque.',
    className: 'bg-slate-500 text-white',
    rank: 2,
  },
  NA: {
    label: 'Non applicable',
    description: 'Espèce erratique ou non soumise à l’évaluation régionale.',
    className: 'bg-stone-deep text-ink dark:bg-zinc-700 dark:text-zinc-200',
    rank: 1,
  },
  NE: {
    label: 'Non évalué',
    description: 'Non évalué selon les critères UICN.',
    className: 'bg-stone-deep text-ink dark:bg-zinc-700 dark:text-zinc-200',
    rank: 0,
  },
};

export const MONTH_LABELS_FULL = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

export const SEASONAL_HINTS: Record<number, string> = {
  1: 'Hiver alpin : Lagopède tout blanc, Tichodrome descendu en vallée, ponte du Gypaète, Grand-duc chanteur. Marmottes et reptiles en hibernation.',
  2: 'Fin d’hiver : premiers chants du Rougegorge, Merle et Grive draine, tambourinage du Pic noir, réveil possible du Citron (papillon) au soleil.',
  3: 'Début de printemps : retour des Pouillots, Hirondelle de rochers, Milans et Grues. Ponte précoce de la Grenouille rousse et du Crapaud commun.',
  4: 'Printemps : explosion des chants forestiers, parades du Tétras lyre à l’aube, sortie des Marmottes et premiers papillons (Machaon, Flambé).',
  5: 'Pleine saison : retour des migrateurs transsahariens (Loriot, Guêpier, Monticole, Martinet à ventre blanc), naissances de faons et chevreaux.',
  6: 'Été alpin : floraison des alpages, vol du mythique Apollon, présence à 3 000 m du Pipit spioncelle, Traquet motteux et Niverolle alpine.',
  7: 'Haut été : sortie des marmottons, observation optimale du Bouquetin, Chamois, Lézard vivipare et papillons d’altitude (Petite Tortue, Demi-deuil).',
  8: 'Fin d’été : rassemblement des Cassenoix mouchetés dans les cembraies, début des migrations des martinets, hirondelles et limicoles.',
  9: 'Début d’automne : brame du Cerf élaphe et passage massif des rapaces (Milan royal, Balbuzard) au Défilé de l’Écluse.',
  10: 'Automne doré : mélèzes en or, dernières fleurs pour le Vulcain, passage des Grues cendrées et entrée progressive en hibernation des Marmottes.',
  11: 'Entrée en hiver : retour des hivernants sur les lacs alpins (Harle bièvre, Fuligule morillon, Grèbe huppé), rut du Chamois.',
  12: 'Solstice d’hiver : rut spectaculaire du Bouquetin des Alpes, quiétude hivernale stricte pour le Tétras lyre et le Lagopède sous la neige.',
};

export interface TrackEntry {
  id: string;
  speciesName: string;
  scientificName: string;
  category: 'Ongulés' | 'Carnivores' | 'Lagomorphes & Rongeurs';
  size: string;
  gait: string;
  habitat: string;
  tip: string;
  pattern: 'hoof_chamois' | 'hoof_ibex' | 'hoof_deer' | 'hoof_roe' | 'hoof_boar' | 'paw_wolf' | 'paw_fox' | 'hare_y' | 'mustelid' | 'badger' | 'beaver' | 'otter';
}

export const TRACKS_DATA: TrackEntry[] = [
  { id: 'chamois', speciesName: 'Chamois', scientificName: 'Rupicapra rupicapra', category: 'Ongulés', size: '5–6 × 3,5–4 cm', gait: 'Bondissante / en ligne sur crêtes', habitat: 'Falaises, névés, forêt subalpine', tip: 'Deux pinces pointues fines et légèrement divergentes grâce à une membrane élastique anti-glisse.', pattern: 'hoof_chamois' },
  { id: 'bouquetin', speciesName: 'Bouquetin des Alpes', scientificName: 'Capra ibex', category: 'Ongulés', size: '7–9 × 5–6 cm', gait: 'Lourde et assurée sur vires', habitat: 'Haute montagne, parois rocheuses', tip: 'Pinces plus larges, épaisses et émoussées à l’avant que celles du Chamois.', pattern: 'hoof_ibex' },
  { id: 'cerf', speciesName: 'Cerf élaphe', scientificName: 'Cervus elaphus', category: 'Ongulés', size: '7–9 × 5,5–7 cm', gait: 'Pas régulier / trot puissant', habitat: 'Grands massifs forestiers', tip: 'Forme ovale symétrique ; gardes (ergots arrière) parfois marquées au galop ou dans la boue.', pattern: 'hoof_deer' },
  { id: 'chevreuil', speciesName: 'Chevreuil européen', scientificName: 'Capreolus capreolus', category: 'Ongulés', size: '4–5 × 3 cm', gait: 'Légère, parfois bonds secs', habitat: 'Forêts, lisières et prairies', tip: 'Petite empreinte fine en cœur étroit — beaucoup plus petite que le Cerf et sans ergots en marche lente.', pattern: 'hoof_roe' },
  { id: 'sanglier', speciesName: 'Sanglier', scientificName: 'Sus scrofa', category: 'Ongulés', size: '6–8 × 5–7 cm', gait: 'Trapézoidale / pistes labourées', habitat: 'Forêts de feuillus et plaines', tip: 'Empreinte en trapèze large avec les DEUX GARDES nettement écartées à l’extérieur presque à chaque pas !', pattern: 'hoof_boar' },
  { id: 'loup', speciesName: 'Loup gris', scientificName: 'Canis lupus', category: 'Carnivores', size: '9–11 × 7–9 cm', gait: 'Rectiligne (« en ligne droite »)', habitat: 'Massifs forestiers et cols alpins', tip: 'Bien plus grande que le Renard ; on peut tracer un X net entre les 2 pelotes avant et les 2 pelotes latérales sans toucher les coussinets.', pattern: 'paw_wolf' },
  { id: 'renard', speciesName: 'Renard roux', scientificName: 'Vulpes vulpes', category: 'Carnivores', size: '4,5–5,5 × 3,5–4 cm', gait: 'Enregistrée parfaite (en ligne)', habitat: 'Partout jusqu’à 2 900 m', tip: 'Ovale allongé et étroit avec coussinet plantaire en petit chevron ; les 2 doigts avant sont très en avant.', pattern: 'paw_fox' },
  { id: 'lievre_var', speciesName: 'Lièvre variable', scientificName: 'Lepus timidus', category: 'Lagomorphes & Rongeurs', size: 'Piste en « Y » (10–14 cm arrière)', gait: 'Bonds : pattes arrière devant !', habitat: 'Neige fraîche subalpine & alpine', tip: 'Les deux grandes pattes arrière velues (raquettes) se posent côte à côte DEVANT les deux petites pattes avant décalées → motif en Y.', pattern: 'hare_y' },
  { id: 'hermine', speciesName: 'Hermine', scientificName: 'Mustela erminea', category: 'Carnivores', size: '2–2,5 cm (groupées par 2)', gait: 'Bonds réguliers en duo / trio', habitat: 'Prairies, éboulis et bords de murs', tip: 'Piste caractéristique de petites paires rapprochées bondissant tous les 30 à 50 cm dans la neige.', pattern: 'mustelid' },
  { id: 'blaireau', speciesName: 'Blaireau européen', scientificName: 'Meles meles', category: 'Carnivores', size: '5–6,5 × 4,5–5,5 cm', gait: 'Lourde, pattes rentrées vers l’intérieur', habitat: 'Forêts et bocages', tip: '5 doigts alignés en éventail devant une large pelote réniforme + longues marques de GRIFFES fouisseuses !', pattern: 'badger' },
  { id: 'castor', speciesName: 'Castor d’Eurasie', scientificName: 'Castor fiber', category: 'Lagomorphes & Rongeurs', size: 'Arrière palmée 14–16 cm !', gait: 'Traînée de queue plate entre pattes', habitat: 'Berges sableuses/vaseuses de rivières', tip: 'Énorme empreinte arrière entièrement palmée accompagnée des célèbres troncs taillés en pointe (« crayon »).', pattern: 'beaver' },
  { id: 'loutre', speciesName: 'Loutre d’Europe', scientificName: 'Lutra lutra', category: 'Carnivores', size: '5–7 × 5–6 cm', gait: 'En groupe, glissades sur berges', habitat: 'Rivières pures et torrents', tip: '5 doigts arrondis disposés en demi-cercle étoilé avec discrète palmure et parfois épreintes sur les rochers.', pattern: 'otter' },
];

export const MONTH_LABELS_SHORT = [
  'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
  'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc',
];

export const GLOSSARY_TERMS = [
  { term: 'Nicheur (NI)', cat: 'Statuts', def: 'Oiseau qui se reproduit et élève ses jeunes sur le territoire étudié (France métropolitaine).' },
  { term: 'Hivernant (HI)', cat: 'Statuts', def: 'Oiseau qui ne niche pas nécessairement en France, mais y passe la saison froide depuis des contrées plus nordiques.' },
  { term: 'De passage (PA)', cat: 'Statuts', def: 'Espèce qui traverse le territoire lors des migrations prénuptiales (printemps) ou postnuptiales (automne).' },
  { term: 'Erratique', cat: 'Statuts', def: 'Oiseau occasionnel ou accidentel égaré hors de son aire de répartition habituelle (vents, tempêtes, désorientation).' },
  { term: 'Endémique', cat: 'Biogéographie', def: 'Espèce présente naturellement dans une seule région du monde (ex. la Sittelle corse en France).' },
  { term: 'Sédentaire', cat: 'Migration', def: 'Espèce résidant toute l’année dans la même zone sans effectuer de migration longue distance.' },
  { term: 'Migrateur altitudinal', cat: 'Alpes', def: 'Oiseau qui monte nicher en altitude l’été et redescend dans les vallées ou plaines l’hiver (Tichodrome, Accenteur alpin, Pipit spioncelle).' },
  { term: 'Étage subalpin', cat: 'Alpes', def: 'Zone comprise entre ~1 600 m et ~2 200 m où la forêt s’éclaircit (mélèze, pin cembro, rhododendron). Hotspot de biodiversité alpine.' },
  { term: 'Étage nival', cat: 'Alpes', def: 'Haute montagne au-dessus de ~2 800 m : neiges persistantes, glaciers, rochers nus. Royaume de la Niverolle et du Lagopède.' },
  { term: 'Adret / Ubac', cat: 'Alpes', def: 'Adret : versant ensoleillé orienté au sud (Perdrix bartavelle, Monticole, Bruant fou). Ubac : versant ombragé, frais et humide orienté au nord.' },
  { term: 'Zone de quiétude', cat: 'Éthique', def: 'Secteur balisé l’hiver pour protéger les gallinacés (Tétras lyre, Lagopède) du dérangement humain fatal par grand froid.' },
  { term: 'Dimorphisme sexuel', cat: 'Plumage', def: 'Différences visibles de plumage, de taille ou de couleur entre le mâle et la femelle d’une même espèce.' },
  { term: 'Plumage nuptial / inter-nuptial', cat: 'Plumage', def: 'Le plumage nuptial (printemps-été) est souvent plus vif pour séduire ; le plumage internuptial (éclipse/hiver) est plus discret.' },
  { term: 'Rémiges primaires & secondaires', cat: 'Anatomie', def: 'Grandes plumes de vol de l’aile : les primaires (à l’extrémité) assurent la propulsion ; les secondaires (plus près du corps) assurent la portance.' },
  { term: 'Rectrices', cat: 'Anatomie', def: 'Grandes plumes de la queue servant de gouvernail et de frein aérodynamique.' },
  { term: 'Lores', cat: 'Anatomie', def: 'Petite zone située entre l’œil et la base du bec (noire chez le Lagopède mâle en hiver !).' },
  { term: 'Parotiques', cat: 'Anatomie', def: 'Plumes recouvrant la joue et la région de l’oreille de l’oiseau.' },
  { term: 'Projection primaire', cat: 'Identification', def: 'Longueur des rémiges primaires dépassant au-delà des tertiaires sur l’aile fermée — critère clé chez les pouillots et limicoles.' },
  { term: 'Vol en dièdre', cat: 'Vol', def: 'Ailes relevées en forme de V ouvert en vol plané (typique de l’Aigle royal, de la Buse variable et du Busard).' },
  { term: 'Vol en Saint-Esprit', cat: 'Vol', def: 'Vol stationnaire face au vent grâce à des battements rapides pour repérer une proie au sol (Faucon crécerelle).' },
  { term: 'Pelote de réjection', cat: 'Écologie', def: 'Boulette d’os, poils et plumes non digérés régurgitée par les rapaces nocturnes et diurnes.' },
  { term: 'Ostéophage', cat: 'Régime', def: 'Qui se nourrit d’os ! Le Gypaète barbu est le seul vertébré au monde quasi exclusivement ostéophage.' },
  { term: 'Lek (arène de parade)', cat: 'Comportement', def: 'Place de chant traditionnelle où les mâles (ex. Tétras lyre) s’affrontent par des danses et vocalises à l’aube.' },
  { term: 'Nidicole / Nidifuge', cat: 'Reproduction', def: 'Nidicole : poussins naissant nus et aveugles au nid (passereaux). Nidifuge : poussins couverts de duvet quittant aussitôt le nid (canards, lagopède).' },
  { term: 'Zygodactyle', cat: 'Anatomie', def: 'Patte à deux doigts tournés vers l’avant et deux vers l’arrière, adaptée pour grimper sur l’écorce (pics, coucous).' },
  { term: 'Bague / GPS (phénologie)', cat: 'Science', def: 'La phénologie étudie la répartition des événements biologiques au fil des mois (arrivées migratoires, nidification, hivernage).' },
  { term: 'Hibernation', cat: 'Mammifères', def: 'État de léthargie profonde où la température corporelle et le rythme cardiaque chutent fortement (Marmotte des Alpes, Loir, Lérot, Hérisson, chauves-souris).' },
  { term: 'Hivernation', cat: 'Mammifères', def: 'Sommeil hivernal léger sans chute extrême de température, permettant un réveil rapide (Ours brun, Blaireau).' },
  { term: 'Mue hivernale (blanchiment)', cat: 'Alpes', def: 'Passage à un pelage ou plumage blanc pur l’hiver pour le camouflage sur la neige (Lièvre variable, Hermine, Lagopède alpin).' },
  { term: 'Brame', cat: 'Mammifères', def: 'Cri rauque et puissant poussé par le Cerf élaphe mâle en septembre-octobre pour attirer les biches et impressionner ses rivaux.' },
  { term: 'Écholocalisation', cat: 'Mammifères', def: 'Sonar naturel ultrasonore utilisé par les chauves-souris et dauphins pour se repérer et chasser dans le noir ou sous l’eau.' },
  { term: 'Ectotherme', cat: 'Reptiles & Amphibiens', def: 'Animal dont la température interne dépend du milieu ambiant (soleil, rochers chauds, eau). Les reptiles et amphibiens hivernent donc l’hiver.' },
  { term: 'Pupille verticale / ronde', cat: 'Reptiles', def: 'En France, les vipères ont la pupille verticale en fente (comme un chat) ; toutes les couleuvres et l’orvet ont la pupille ronde.' },
  { term: 'Vivipare / Ovovivipare', cat: 'Reproduction', def: 'Espèce donnant directement naissance à des petits formés sans ponte d’œuf externe (Salamandre noire, Vipère aspic, Lézard vivipare en altitude).' },
  { term: 'Glandes parotoïdes', cat: 'Amphibiens', def: 'Glandes défensives situées derrière les yeux des crapauds et salamandres, sécrétant une substance irritante dissuasive.' },
  { term: 'Autotomie', cat: 'Reptiles', def: 'Capacité des lézards (et de l’orvet) à détacher volontairement leur queue pour échapper à un prédateur ; elle repousse ensuite plus courte.' },
  { term: 'Mélanisme', cat: 'Alpes', def: 'Excès de pigments noirs donnant des individus tout noirs — fréquent chez la Vipère aspic en haute montagne pour capter plus vite la chaleur solaire.' },
  { term: 'Épreintes / Latrines / Boutis', cat: 'Indices de terrain', def: 'Signes de présence : épreintes (Loutre), latrines creusées (Blaireau), boutis de terre retournée (Sanglier), arbres taillés en crayon (Castor).' },
];

export const FAUNA_FIELD_GUIDES = [
  {
    id: 'serpents_orvet',
    title: 'Vipère vs Couleuvre vs Orvet',
    subtitle: 'La fiche indispensable pour reconnaître sereinement les reptiles sans pattes en France',
    columns: ['Critère', 'Vipères (Aspic, Péliade)', 'Couleuvres (inoffensives)', 'Orvet fragile (lézard apode)'],
    rows: [
      ['Pupille', 'Verticale (en fente de chat)', 'Ronde', 'Ronde + paupières mobiles'],
      ['Tête', 'Triangulaire, cou marqué', 'Ovale, peu marquée', 'Non distincte du cou'],
      ['Écailles crâne', 'Petites et irrégulières', 'Grandes plaques symétriques', 'Écailles lisses brillantes'],
      ['Corps & queue', 'Trapu, queue courte abrupte', 'Fin, élancé, longue queue', 'Cylindrique rigide, fragile'],
      ['Comportement', 'Discret, fuit ou siffle', 'Très rapide, nageur parfois', 'Très lent, aime le compost'],
    ],
  },
  {
    id: 'chamois_bouquetin',
    title: 'Chamois vs Bouquetin des Alpes',
    subtitle: 'Identifier nos deux rois des parois rocheuses dès le premier regard',
    columns: ['Critère', 'Chamois', 'Bouquetin des Alpes'],
    rows: [
      ['Visage', 'Masque blanc et noir très net', 'Brun-gris uniforme sans masque'],
      ['Cornes', 'Fines, noires, en crochet (2 sexes)', 'Mâle : immenses courbées annelées'],
      ['Silhouette', 'Fine, légère (25–45 kg)', 'Massive, musclée (40–110 kg)'],
      ['Distance fuite', 'Très farouche, fuit vite', 'Peu farouche près des cols'],
      ['Cri d’alerte', 'Chuintement sifflé « chhhuit ! »', 'Sifflement aigu plus rare'],
    ],
  },
  {
    id: 'traces_montagne',
    title: 'Indices & traces clés en France et dans les Alpes',
    subtitle: 'Reconnaître les animaux même lorsqu’ils restent cachés',
    columns: ['Espèce', 'Indice typique sur le terrain', 'Où chercher ?'],
    rows: [
      ['Marmotte des Alpes', 'Sifflement strident + terriers multiples', 'Alpages ensoleillés 1 400–3 000 m'],
      ['Lièvre variable', 'Piste en « Y » très large et velue', 'Neige fraîche en subalpin / alpin'],
      ['Loup gris', 'Piste rectiligne en ligne droite (~10 cm)', 'Cols forestiers et neige fraîche'],
      ['Castor d’Eurasie', 'Troncs taillés en pointe (« crayon »)', 'Berges de l’Isère, Rhône, Durance'],
      ['Écureuil vs Bec-croisé', 'Cônes épluchés en désordre vs écailles fendues', 'Sous les épicéas en forêt'],
      ['Cerf élaphe', 'Brame automnal + frottis sur écorces', 'Forêts de montagne (mi-sept. – mi-oct.)'],
    ],
  },
];

export const ANATOMY_ZONES = [
  { id: 'bec', label: 'Bec (mandibules)', x: 83, y: 31, desc: 'Sa forme révèle le régime alimentaire : conique (granivore), fin (insectivore), crochu (rapace), long et arqué (tichodrome, crave, limicole).' },
  { id: 'lores', label: 'Lores', x: 75, y: 29, desc: 'Zone entre le bec et l’œil. Souvent ornée d’un trait sombre (« masque ») ou d’une tache diagnostique (ex. Lagopède mâle en hiver).' },
  { id: 'front', label: 'Front', x: 74, y: 22, desc: 'Avant de la tête juste au-dessus du bec. Rouge chez le Sizerin, la Linotte ou l’Hirondelle rustique ; noir/blanc chez les faucons et mésanges.' },
  { id: 'calotte', label: 'Calotte', x: 66, y: 17, desc: 'Sommet du crâne. Essentielle pour différencier Fauvette à tête noire, Mésange boréale vs nonnette, Roitelets et Chardonneret.' },
  { id: 'sourcil', label: 'Sourcil (supercilium)', x: 69, y: 24, desc: 'Ligne claire au-dessus de l’œil. Très net chez le Tarier des prés, le Roitelet à triple bandeau, le Pipit spioncelle et la Sittelle corse.' },
  { id: 'parotiques', label: 'Parotiques (joues)', x: 66, y: 32, desc: 'Zone recouvrant l’oreille. Joues blanches typiques des mésanges ; joues grises du Venturon montagnard.' },
  { id: 'nuque', label: 'Nuque', x: 58, y: 23, desc: 'Arrière du cou. Tache blanche diagnostique chez la Mésange noire ; reflets dorés chez l’Aigle royal !' },
  { id: 'gorge', label: 'Gorge / Bavette', x: 68, y: 40, desc: 'Sous le bec. Blanche écaillée chez l’Accenteur alpin, rouge chez l’Hirondelle rustique, noire chez les mésanges et le Moineau.' },
  { id: 'poitrine', label: 'Poitrine', x: 61, y: 53, desc: 'Face ventrale supérieure. Orange chez le Rougegorge, croissant blanc chez le Merle à plastron, cravate noire chez la Charbonnière.' },
  { id: 'flancs', label: 'Flancs', x: 46, y: 56, desc: 'Côtés du ventre. Barrés noir/blanc chez la Bartavelle, roux vif chez l’Accenteur alpin, striés chez le Tarin des aulnes.' },
  { id: 'manteau', label: 'Manteau (dos)', x: 46, y: 33, desc: 'Partie supérieure du dos entre la nuque et le croupion. Sa teinte (grise, bleue, verte, brune ou striée) oriente vite vers la famille.' },
  { id: 'couvertures', label: 'Couvertures alaires', x: 42, y: 41, desc: 'Petites et moyennes plumes recouvrant la base de l’aile. Elles forment souvent les « barres alaires » blanches ou jaunes (Pinson, Chardonneret).' },
  { id: 'remiges', label: 'Rémiges (primaires & secondaires)', x: 27, y: 46, desc: 'Longues plumes de vol. Leur contraste ou miroir coloré est souvent décisif en vol (Tichodrome rouge, Niverolle blanche, Lagopède blanc).' },
  { id: 'croupion', label: 'Croupion', x: 28, y: 39, desc: 'Bas du dos juste avant la queue. Blanc éclatant chez le Bouvreuil, le Geai, l’Hirondelle de fenêtre et le Traquet motteux !' },
  { id: 'rectrices', label: 'Rectrices (queue)', x: 11, y: 44, desc: 'Plumes directrices de la queue. Sa forme (carrée, fourchue, en lyre, en losange) permet d’identifier Gypaète, Aigle, Vautour, Milan et Hirondelles.' },
  { id: 'tarse', label: 'Tarse & doigts', x: 49, y: 74, desc: 'Patte et doigts. Rouges chez Chocard/Crave/Bartavelle, emplumés jusqu’aux ongles chez le Lagopède, jaunes aux pieds chez l’Aigrette garzette.' },
];

export function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
