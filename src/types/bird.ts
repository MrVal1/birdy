export type AnimalClass =
  | 'oiseau'
  | 'mammifere'
  | 'reptile'
  | 'amphibien'
  | 'poisson'
  | 'papillon';

export type AlpineTier = 'specialiste' | 'montagnard' | 'present' | 'plaines' | 'erratique';

export type AltitudeBeltId = 'collineen' | 'montagnard' | 'subalpin' | 'alpin' | 'nival';

export type HabitatId =
  | 'haute_montagne'
  | 'foret_coniferes'
  | 'foret_feuillus'
  | 'zones_humides'
  | 'littoral_mer'
  | 'plaines_bocages'
  | 'villes_jardins'
  | 'mediterranee'
  | 'falaises_rochers'
  | 'torrents_rivieres';

export type SilhouetteId =
  | 'rapace_diurne'
  | 'rapace_nocturne'
  | 'passereau'
  | 'oiseau_eau'
  | 'limicole_echassier'
  | 'gallinace'
  | 'pic_grimpeur'
  | 'corvide'
  | 'oiseau_marin'
  | 'colombe_coucou'
  | 'martinet_hirondelle'
  | 'ongule_montagne'
  | 'carnivore'
  | 'rongeur_lagomorphe'
  | 'chauve_souris'
  | 'mammifere_marin'
  | 'serpent'
  | 'lezard'
  | 'tortue'
  | 'salamandre_triton'
  | 'grenouille_crapaud'
  | 'poisson_riviere'
  | 'papillon_jour';

export type SizeClass = 'tres_petit' | 'petit' | 'moyen' | 'grand' | 'tres_grand';

export type BirdColor =
  | 'noir'
  | 'blanc'
  | 'gris'
  | 'brun'
  | 'roux'
  | 'jaune'
  | 'bleu'
  | 'vert'
  | 'rouge';

export type Difficulty = 'debutant' | 'intermediaire' | 'avance' | 'expert';

export type PresenceCode = 'NI' | 'HI' | 'PA';

export type BiogeoStatus = 'autochtone' | 'introduit' | 'erratique' | 'disparu' | 'endemique';

export interface IucnFranceEntry {
  presence: PresenceCode;
  status: string;
}

export interface BirdConfusion {
  id: string;
  diff: string;
}

export interface Bird {
  id: string;
  taxonomicOrderIndex: number;
  animalClass: AnimalClass;
  classFr: string;
  frenchName: string;
  scientificName: string;
  authority: string;
  wikiTitle: string;
  order: string;
  orderFr: string;
  family: string;
  familyFr: string;
  inpnId: string | null;
  inatId: number | null;
  biogeoStatus: BiogeoStatus;
  biogeoLabel: string;
  isRegular: boolean;
  presence: PresenceCode[];
  activeMonths: number[];
  iucnGlobal: string;
  iucnFrancePrimary: string;
  iucnFrance: IucnFranceEntry[];
  obsFrance: number;
  obsAlps: number;
  inAlps: boolean;
  alpineTier: AlpineTier;
  altitudeBelts: AltitudeBeltId[];
  altitudeMin: number;
  altitudeMax: number;
  silhouette: SilhouetteId;
  sizeClass: SizeClass;
  sizeCm: string | null;
  wingspanCm: string | null;
  weightG: string | null;
  habitats: HabitatId[];
  colors: BirdColor[];
  diet: string;
  nesting: string | null;
  migration: string | null;
  briefDescription: string;
  fieldMarks: string[];
  voiceDesc: string | null;
  fieldTip: string | null;
  funFact: string | null;
  difficulty: Difficulty;
  photoUrl: string | null;
  fallbackPhotoUrl: string | null;
  photoAttribution: string | null;
  rangeMapUrl: string | null;
  learningPaths: string[];
  confusions: BirdConfusion[];
  isCurated: boolean;
}

export type Species = Bird;

export interface FamilyMeta {
  name: string;
  fr: string;
  description: string;
  silhouette: SilhouetteId;
  count: number;
  regularCount: number;
  alpsCount: number;
}

export interface OrderMeta {
  name: string;
  fr: string;
  subtitle: string;
  description: string;
  animalClass: AnimalClass;
  count: number;
  regularCount: number;
  alpsCount: number;
  families: FamilyMeta[];
}

export interface AlpineBelt {
  id: AltitudeBeltId;
  name: string;
  rangeLabel: string;
  minAlt: number;
  maxAlt: number;
  color: string;
  vegetation: string;
  climate: string;
  seasonality: string;
  observationTip: string;
  quietnessWarning: string;
  emblematicIds: string[];
}

export interface AlpineMassif {
  id: string;
  name: string;
  departments: string;
  altitude: string;
  highlights: string[];
  bestSeason: string;
  description: string;
}

export interface LearningPath {
  id: string;
  title: string;
  subtitle: string;
  level: Difficulty;
  color: string;
  icon: string;
  description: string;
  birdIds: string[];
}

export interface ConfusionDuel {
  id: string;
  title: string;
  category: string;
  summary: string;
  keyRule: string;
  birdIds: string[];
}

export interface TaxonomyStats {
  total: number;
  byClass: Record<AnimalClass, number>;
  regular: number;
  inAlps: number;
  alpineSpecialists: number;
  orders: number;
  families: number;
  curated: number;
  withPhoto: number;
  withInat: number;
}

export interface AlpineFloraItem {
  name: string;
  scientificName: string;
  altitude: string;
  description: string;
  faunaLink: string;
}

export interface TaxonomyData {
  generatedAt: string;
  sources: string[];
  stats: TaxonomyStats;
  orders: OrderMeta[];
  alpineBelts: AlpineBelt[];
  alpineFloraByBelt?: Record<AltitudeBeltId, AlpineFloraItem[]>;
  alpineMassifs: AlpineMassif[];
  learningPaths: LearningPath[];
  confusionDuels: ConfusionDuel[];
}

export type SortOption =
  | 'obs_fr'
  | 'obs_alps'
  | 'taxonomic'
  | 'name_fr'
  | 'name_sci'
  | 'iucn'
  | 'altitude';

export type PresetKey =
  | 'all'
  | 'regular'
  | 'alps'
  | 'alpine_specialists'
  | 'beginner';

export interface FilterState {
  query: string;
  animalClass: AnimalClass | '';
  preset: PresetKey;
  order: string;
  family: string;
  altitudeBelt: AltitudeBeltId | '';
  habitat: HabitatId | '';
  silhouette: SilhouetteId | '';
  presence: PresenceCode | '';
  biogeo: BiogeoStatus | '';
  iucnFrance: string;
  iucnGlobal: string;
  difficulty: Difficulty | '';
  personal: '' | 'mastered' | 'unmastered' | 'favorites' | 'observed' | 'due' | 'curated';
  onlyThisMonth: boolean;
  sort: SortOption;
}

export interface SpeciesProgress {
  box: number;
  ease: number;
  intervalDays: number;
  nextReview: number; // timestamp ms
  correctCount: number;
  wrongCount: number;
  mastered: boolean;
  favorite: boolean;
  personalNote: string;
}

export interface FieldSighting {
  id: string;
  birdId: string;
  date: string; // YYYY-MM-DD
  location: string;
  massif: string;
  altitudeM: number | null;
  lat?: number | null;
  lng?: number | null;
  count: number;
  notes: string;
  photoUrl?: string | null;
  photoId?: string | null;
}

export interface QuizStats {
  totalQuizzes: number;
  totalQuestions: number;
  totalCorrect: number;
  bestStreak: number;
}

export interface UserState {
  progress: Record<string, SpeciesProgress>;
  sightings: FieldSighting[];
  streakDays: number;
  lastStudyDate: string | null;
  quizStats: QuizStats;
  darkMode: boolean;
  updatedAt?: number;
  confusions?: Record<string, Record<string, number>>;
  handsFreeCompleted?: number;
  tracksQuizPassed?: number;
  duelCorrectCount?: number;
  dailyQuizDoneDate?: string | null;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'local_only' | 'pin_required';

export interface WikiSection {
  id: string;
  title: string;
  content: string[];
}

export interface InatSound {
  id: string;
  url: string;
  attribution: string;
  place: string;
  date: string;
  license: string;
  obsUrl: string;
}

export interface InatPhoto {
  id: string;
  url: string;
  thumbUrl: string;
  attribution: string;
  license: string;
  place?: string;
}

export interface PhenologyData {
  france: number[]; // 12 months
  alps: number[];   // 12 months
  maxFrance: number;
  maxAlps: number;
}

export type AppView =
  | 'atlas'
  | 'alps'
  | 'tracking'
  | 'learn'
  | 'compare'
  | 'identify'
  | 'taxonomy'
  | 'guide';
