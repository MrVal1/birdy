export type TrackCategory = 'Ongulés' | 'Carnivores' | 'Lagomorphes & Rongeurs';
export type ClawType = 'sabots' | 'visibles' | 'absentes' | 'variables';
export type GaitType =
  | 'straight'
  | 'hare_y'
  | 'paired_bounds'
  | 'trapezoid'
  | 'alternating'
  | 'heavy_inward'
  | 'tail_drag';

export type TrackPatternId =
  | 'hoof_chamois'
  | 'hoof_ibex'
  | 'hoof_deer'
  | 'hoof_roe'
  | 'hoof_boar'
  | 'paw_wolf'
  | 'paw_fox'
  | 'paw_dog_ref'
  | 'paw_lynx'
  | 'paw_wildcat'
  | 'mustelid_stoat'
  | 'mustelid_marten'
  | 'paw_badger'
  | 'paw_otter'
  | 'hare_y'
  | 'squirrel_trapezoid'
  | 'marmot_pair'
  | 'beaver_webbed';

export interface AnatomicalTrack {
  id: string;
  speciesId: string;
  extraSpeciesIds?: string[];
  speciesName: string;
  scientificName: string;
  category: TrackCategory;
  sizeLabel: string;
  scaleCm: number;
  frontVsHind: string;
  claws: ClawType;
  gaitType: GaitType;
  gaitLabel: string;
  strideCm: string;
  substrate: string;
  habitat: string;
  keyCriteria: string[];
  confusions: string;
  fieldSigns: string;
  pattern: TrackPatternId;
}

export const ANATOMICAL_TRACKS: AnatomicalTrack[] = [
  {
    id: 'chamois',
    speciesId: 'chamois',
    speciesName: 'Chamois',
    scientificName: 'Rupicapra rupicapra',
    category: 'Ongulés',
    sizeLabel: '5–6 × 3,5–4 cm',
    scaleCm: 6,
    frontVsHind: 'Pinces antérieures légèrement plus longues et pointues que les postérieures.',
    claws: 'sabots',
    gaitType: 'alternating',
    gaitLabel: 'Pas mesuré en file ou bonds secs sur les névés',
    strideCm: '50–70 cm (pas)',
    substrate: 'Neige tassée, névés, terre humide sous les barres rocheuses',
    habitat: 'Falaises, éboulis, alpages et forêt subalpine (1 000 – 3 200 m)',
    keyCriteria: [
      'Deux pinces étroites, pointues et nettement divergentes à l’avant.',
      'Bourrelet élastique souple entre les deux ongles (adhérence sur la roche).',
      'Gardes absentes au pas calme ; parfois marquées en descente raide ou neige profonde.',
    ],
    confusions: 'Bouquetin plus large et émoussé ; Chevreuil plus petit, fin et en cœur serré.',
    fieldSigns: 'Grappes de crottes noires cylindriques (en fuseau) sous les vires ; chuintement d’alerte sec.',
    pattern: 'hoof_chamois',
  },
  {
    id: 'bouquetin',
    speciesId: 'bouquetin-des-alpes',
    speciesName: 'Bouquetin des Alpes',
    scientificName: 'Capra ibex',
    category: 'Ongulés',
    sizeLabel: '7–9 × 5–6 cm',
    scaleCm: 10,
    frontVsHind: 'Pattes avant nettement plus massives et écartées que les arrière.',
    claws: 'sabots',
    gaitType: 'heavy_inward',
    gaitLabel: 'Démarche lourde, posée et régulière sur terrain escarpé',
    strideCm: '60–80 cm',
    substrate: 'Neige froide, éboulis terreux, bancs de sable d’altitude',
    habitat: 'Haute montagne, crêtes, parois rocheuses ensoleillées (1 800 – 3 300 m)',
    keyCriteria: [
      'Pinces trapues, parallèles, nettement arrondies et émoussées à l’avant.',
      'Empreinte presque aussi large à l’arrière qu’au milieu.',
      'Arêtes latérales épaisses formant un cadre très marqué dans la boue.',
    ],
    confusions: 'Chamois nettement plus fin et pointu ; Cerf plus allongé avec talonnage marqué.',
    fieldSigns: 'Reposoirs de terre râpée sur les replats sud ; grosses crottes en olives agglomérées l’été.',
    pattern: 'hoof_ibex',
  },
  {
    id: 'cerf',
    speciesId: 'cerf-elaphe',
    speciesName: 'Cerf élaphe',
    scientificName: 'Cervus elaphus',
    category: 'Ongulés',
    sizeLabel: '7–9 × 5,5–7 cm',
    scaleCm: 10,
    frontVsHind: 'Pied avant plus large et plus rond ; pied arrière plus étroit et pointu.',
    claws: 'sabots',
    gaitType: 'alternating',
    gaitLabel: 'Pas lent enregistrant souvent ; trot puissant en ligne',
    strideCm: '85–120 cm',
    substrate: 'Allées forestières boueuses, sols meubles, souilles',
    habitat: 'Grands massifs forestiers de plaine et de montagne',
    keyCriteria: [
      'Silhouette ovale massive, talon épais bien imprimé.',
      'Gardes (ergots arrière) situées dans l’axe des pinces, visibles au trot ou dans la boue.',
      'Biche et jeune cerf : empreinte plus étroite et moins profonde que celle d’un grand mâle.',
    ],
    confusions: 'Sanglier plus trapézoïdal avec gardes très écartées à l’extérieur ; Chevreuil deux fois plus petit.',
    fieldSigns: 'Souilles de boue, frottis d’écorce à hauteur d’homme, brame en septembre-octobre.',
    pattern: 'hoof_deer',
  },
  {
    id: 'chevreuil',
    speciesId: 'chevreuil',
    speciesName: 'Chevreuil',
    scientificName: 'Capreolus capreolus',
    category: 'Ongulés',
    sizeLabel: '4–5 × 3 cm',
    scaleCm: 5,
    frontVsHind: 'Pied avant légèrement plus grand et arrondi que le pied arrière.',
    claws: 'sabots',
    gaitType: 'alternating',
    gaitLabel: 'Pas léger, précis ; bonds francs en fuite',
    strideCm: '50–65 cm (pas)',
    substrate: 'Chemins humides, labours, lisières, neige fraîche',
    habitat: 'Forêts de feuillus et conifères, bocages, lisières et prairies',
    keyCriteria: [
      'Petite empreinte étroite en forme de cœur effilé.',
      'Pinces jointives au pas calme, écartées seulement dans la course ou la neige molle.',
      'Gardes quasi invisibles en marche normale (contrairement au Sanglier).',
    ],
    confusions: 'Jeune sanglier plus large et rond avec gardes déjà marquées ; Chamois plus divergent.',
    fieldSigns: 'Grattis ovales au pied des jeunes arbres (mars-août), petites crottes noires en grains ovales.',
    pattern: 'hoof_roe',
  },
  {
    id: 'sanglier',
    speciesId: 'sanglier',
    speciesName: 'Sanglier',
    scientificName: 'Sus scrofa',
    category: 'Ongulés',
    sizeLabel: '6–8 × 5–7 cm',
    scaleCm: 10,
    frontVsHind: 'Pieds avant plus grands et plus profondément marqués (poids du train avant).',
    claws: 'sabots',
    gaitType: 'alternating',
    gaitLabel: 'Piste lourde et régulière, parfois en file indienne (« compagnie »)',
    strideCm: '60–85 cm',
    substrate: 'Boue, chemins argileux, neige humide, lisières de prairies',
    habitat: 'Forêts de feuillus, maquis, bocages et vallées montagnardes',
    keyCriteria: [
      'Pinces larges et arrondies formant un trapèze massif.',
      'Deux gardes nettement déportées vers l’EXTÉRIEUR presque à chaque pas.',
      'Talon large et net, sillon profond sur sol souple.',
    ],
    confusions: 'Cerf élaphe : ses gardes restent serrées dans l’axe arrière des pinces.',
    fieldSigns: 'Boutis (terres labourées au groin), arbres frottés de boue résineuse, bauges sèches.',
    pattern: 'hoof_boar',
  },
  {
    id: 'loup',
    speciesId: 'loup',
    speciesName: 'Loup gris',
    scientificName: 'Canis lupus',
    category: 'Carnivores',
    sizeLabel: '9–11 × 7–9 cm',
    scaleCm: 10,
    frontVsHind: 'Patte avant nettement plus grande (environ +1 cm) que la patte arrière.',
    claws: 'visibles',
    gaitType: 'straight',
    gaitLabel: 'Trot économique rectiligne (« à la queue leu leu » en meute)',
    strideCm: '110–140 cm (trot)',
    substrate: 'Neige fraîche de piste forestière, cols enneigés, sable humide',
    habitat: 'Grands massifs forestiers, alpages et cols alpins',
    keyCriteria: [
      'Ovale allongé symétrique avec 4 doigts bien serrés et griffes épaisses.',
      'Test du X : on trace une croix nette entre les doigts centraux et latéraux sans couper les pelotes.',
      'Piste très droite sur de longues distances, là où le chien zigzague.',
    ],
    confusions: 'Grand chien : empreinte plus ronde, doigts plus écartés, pas de X net, piste erratique.',
    fieldSigns: 'Laissées fibreuses pleines de poils/esquilles d’os posées en évidence au milieu des chemins.',
    pattern: 'paw_wolf',
  },
  {
    id: 'renard',
    speciesId: 'renard-roux',
    speciesName: 'Renard roux',
    scientificName: 'Vulpes vulpes',
    category: 'Carnivores',
    sizeLabel: '4,5–5,5 × 3,5–4 cm',
    scaleCm: 5,
    frontVsHind: 'Pieds avant et arrière presque identiques, très souvent superposés (« enregistrés »).',
    claws: 'visibles',
    gaitType: 'straight',
    gaitLabel: 'Trot enregistré parfaitement aligné sur une corde',
    strideCm: '60–80 cm',
    substrate: 'Neige poudreuse, sentiers argileux, chemins ruraux',
    habitat: 'Tous milieux de la plaine jusqu’à 2 900 m',
    keyCriteria: [
      'Silhouette très étroite et allongée en losange.',
      'Une ligne droite passe entre l’arrière des deux doigts avant et l’avant des deux latéraux.',
      'Petit coussinet plantaire en chevron inversé, souvent noyé dans les poils en hiver.',
    ],
    confusions: 'Petit chien : empreinte plus ronde, coussinet plus gros, piste moins droite.',
    fieldSigns: 'Crottes torsadées effilées en pointe déposées sur des pierres ou taupinières ; terriers à forte odeur musquée.',
    pattern: 'paw_fox',
  },
  {
    id: 'lynx',
    speciesId: 'lynx-boreal',
    speciesName: 'Lynx boréal',
    scientificName: 'Lynx lynx',
    category: 'Carnivores',
    sizeLabel: '7–9 × 6,5–8 cm',
    scaleCm: 10,
    frontVsHind: 'Patte avant plus ronde et légèrement plus large que la patte arrière.',
    claws: 'absentes',
    gaitType: 'straight',
    gaitLabel: 'Marche féline feutrée, pattes arrière enregistrées dans les avant',
    strideCm: '80–110 cm',
    substrate: 'Neige fine de forêt jurassienne ou alpine, terre meuble',
    habitat: 'Grands massifs forestiers escarpés (Jura, Vosges, Alpes du Nord)',
    keyCriteria: [
      'Grande empreinte presque circulaire, SANS marques de griffes (rétractiles).',
      'Asymétrie nette : un doigt central (le 3e) avance nettement plus que son voisin.',
      'Coussinet plantaire massif nettement trilobé à l’arrière.',
    ],
    confusions: 'Loup : ovale symétrique avec griffes très marquées et pelote non trilobée.',
    fieldSigns: 'Proie (chevreuil, chamois) partiellement recouverte de feuilles ou de neige pour revenir manger.',
    pattern: 'paw_lynx',
  },
  {
    id: 'chat-forestier',
    speciesId: 'chat-forestier',
    speciesName: 'Chat forestier',
    scientificName: 'Felis silvestris',
    category: 'Carnivores',
    sizeLabel: '3,5–4,5 × 3–3,5 cm',
    scaleCm: 5,
    frontVsHind: 'Avant légèrement plus grand et plus rond que l’arrière.',
    claws: 'absentes',
    gaitType: 'straight',
    gaitLabel: 'Pas mesuré en ligne étroite, pattes enregistrées',
    strideCm: '40–55 cm',
    substrate: 'Neige légère, boue fine en lisière forestière',
    habitat: 'Forêts de feuillus et mixtes calmes avec clairières',
    keyCriteria: [
      'Ronde et compacte, 4 doigts disposés en arc large sans aucune griffe.',
      'Coussinet plantaire nettement trilobé vers l’arrière et un peu concave devant.',
      'Asymétrie du doigt directeur (comme tous les félins).',
    ],
    confusions: 'Chat domestique errant : pratiquement indiscernable par la seule empreinte sans le milieu et l’allure.',
    fieldSigns: 'Crottes souvent enfouies dans le sol meuble en lisière de prairie à campagnols.',
    pattern: 'paw_wildcat',
  },
  {
    id: 'hermine',
    speciesId: 'hermine',
    speciesName: 'Hermine',
    scientificName: 'Mustela erminea',
    category: 'Carnivores',
    sizeLabel: '2–2,5 cm (par paire)',
    scaleCm: 5,
    frontVsHind: 'Les pattes arrière recouvrent souvent les avant, formant des paires compactes.',
    claws: 'variables',
    gaitType: 'paired_bounds',
    gaitLabel: 'Bonds rapides par paires décalées tous les 30–50 cm',
    strideCm: '30–55 cm (entre bonds)',
    substrate: 'Neige poudreuse de prairie, alpages, murets secs',
    habitat: 'Prairies, bocages, haies, éboulis et alpages jusqu’à 3 000 m',
    keyCriteria: [
      'Petite piste caractéristique faite de groupes de 2 empreintes presque côte à côte.',
      'Légère trace de queue possible à la sortie d’un bond dans la poudreuse.',
      'Chaque pied porte 5 doigts en éventail souvent fondus dans la neige.',
    ],
    confusions: 'Belette : empreintes nettement plus petites (~1 cm) et bonds plus courts (20–30 cm) ; Martre : paires plus grandes (3,5–4,5 cm).',
    fieldSigns: 'Petits trous d’entrée verticaux dans la neige ; pelage blanc pur à bout de queue noir en hiver.',
    pattern: 'mustelid_stoat',
  },
  {
    id: 'martre',
    speciesId: 'martre-des-pins',
    extraSpeciesIds: ['fouine'],
    speciesName: 'Martre des pins (et Fouine)',
    scientificName: 'Martes martes',
    category: 'Carnivores',
    sizeLabel: '3,5–4,5 × 3 cm',
    scaleCm: 5,
    frontVsHind: '5 doigts parfois lisibles sur boue ; contours plus flous (poils) chez la Martre.',
    claws: 'variables',
    gaitType: 'paired_bounds',
    gaitLabel: 'Bonds en duo oblique (parfois 3 ou 4 empreintes alignées)',
    strideCm: '60–85 cm',
    substrate: 'Neige humide, pistes forestières boueuses',
    habitat: 'Forêts de conifères et mixtes (Martre) ; villages et lisières (Fouine)',
    keyCriteria: [
      '5 doigts en étoile dont le pouce interne est nettement en retrait.',
      'Coussinet plantaire en croissant étroit.',
      'Sur neige : la Martre a les soles très velues (bords flous), la Fouine les marque plus nettes.',
    ],
    confusions: 'Hermine deux fois plus petite ; Écureuil forme un trapèze de 4 empreintes menant à un arbre.',
    fieldSigns: 'Laissées torsadées noires aux noyaux de cerises/sorbes posées en hauteur sur des souches ou pierres.',
    pattern: 'mustelid_marten',
  },
  {
    id: 'blaireau',
    speciesId: 'blaireau-europeen',
    speciesName: 'Blaireau européen',
    scientificName: 'Meles meles',
    category: 'Carnivores',
    sizeLabel: '5,5–7 × 5–6 cm',
    scaleCm: 10,
    frontVsHind: 'Griffes des pattes avant nettement plus longues et écartées que celles de l’arrière.',
    claws: 'visibles',
    gaitType: 'heavy_inward',
    gaitLabel: 'Démarche plantigrade lourde, doigts tournés vers l’intérieur',
    strideCm: '50–70 cm',
    substrate: 'Terre argileuse, boue, sentiers creux près des terriers',
    habitat: 'Forêts, talus boisés, bocages et vergers jusqu’à 1 800 m',
    keyCriteria: [
      '5 doigts courts alignés presque sur une seule ligne horizontale en éventail.',
      'Longues griffes fouisseuses nettement détachées devant chaque doigt.',
      'Large pelote plantaire en forme de haricot (réniforme).',
    ],
    confusions: 'Loutre : doigts en demi-cercle sans longues griffes ; Chien : seulement 4 doigts.',
    fieldSigns: 'Gros déblais devant un terrier à entrée en arche surbaissée ; « latrines » (petits entonnoirs creusés).',
    pattern: 'paw_badger',
  },
  {
    id: 'loutre',
    speciesId: 'loutre-commune',
    speciesName: 'Loutre commune',
    scientificName: 'Lutra lutra',
    category: 'Carnivores',
    sizeLabel: '6–7,5 × 5,5–6,5 cm',
    scaleCm: 10,
    frontVsHind: 'Patte arrière souvent légèrement plus allongée que la patte avant.',
    claws: 'variables',
    gaitType: 'paired_bounds',
    gaitLabel: 'Marche ondulante ou bonds groupés le long de l’eau, glissades',
    strideCm: '40–60 cm',
    substrate: 'Sable fin, vase de berges, neige au bord des cours d’eau',
    habitat: 'Rivières propres, torrents, lacs et marais',
    keyCriteria: [
      '5 doigts arrondis disposés en demi-cercle étoilé autour du coussinet.',
      'Fine palmure parfois visible entre les doigts dans la vase lisse.',
      'Doigt interne (pouce) souvent bien déporté vers l’arrière.',
    ],
    confusions: 'Vison ou Fouine nettement plus petits (3–4 cm) ; Blaireau aux longues griffes alignées.',
    fieldSigns: 'Épreintes noirâtres pleines d’écailles et d’arêtes de poissons déposées sur des pierres émergentes (odeur de miel/poisson).',
    pattern: 'paw_otter',
  },
  {
    id: 'lievre-variable',
    speciesId: 'lievre-variable',
    extraSpeciesIds: ['lievre-d-europe'],
    speciesName: 'Lièvre variable (et d’Europe)',
    scientificName: 'Lepus timidus',
    category: 'Lagomorphes & Rongeurs',
    sizeLabel: 'Arrière 11–14 cm · Voie en Y',
    scaleCm: 15,
    frontVsHind: 'En bondissant, les 2 grandes pattes arrière se posent DEVANT les 2 petites pattes avant.',
    claws: 'variables',
    gaitType: 'hare_y',
    gaitLabel: 'Bonds formant un motif en « Y » très reconnaissable',
    strideCm: '70–150 cm (entre bonds)',
    substrate: 'Neige fraîche des combes subalpines et crêtes alpines',
    habitat: 'Forêt subalpine, landes à rhododendrons et alpages (1 300 – 3 000 m)',
    keyCriteria: [
      'Deux grandes raquettes arrière larges et velues posées côte à côte en avant.',
      'Deux petites empreintes avant rondes décalées l’une derrière l’autre.',
      'Le sens de marche pointe vers les deux grandes empreintes larges.',
    ],
    confusions: 'Lièvre d’Europe (plus bas en altitude) : patte arrière plus étroite (moins écartée en raquette). Écureuil : motif en trapèze régulier.',
    fieldSigns: 'Crottes rondes et aplaties riches en fibres végétales (pousses de saules/myrtilles) regroupées sur les replats.',
    pattern: 'hare_y',
  },
  {
    id: 'ecureuil',
    speciesId: 'ecureuil-roux',
    speciesName: 'Écureuil roux',
    scientificName: 'Sciurus vulgaris',
    category: 'Lagomorphes & Rongeurs',
    sizeLabel: 'Arrière 5 cm · Avant 3 cm',
    scaleCm: 5,
    frontVsHind: '2 grandes pattes arrière à 5 doigts devant 2 petites pattes avant à 4 doigts.',
    claws: 'visibles',
    gaitType: 'trapezoid',
    gaitLabel: 'Bonds en trapèze reliant un tronc d’arbre à un autre',
    strideCm: '40–70 cm',
    substrate: 'Neige poudreuse sous les épicéas et mélèzes, boue fine',
    habitat: 'Forêts de conifères et feuillus, parcs arborés',
    keyCriteria: [
      'Motif de 4 empreintes formant un trapèze (base large = pattes arrière en avant).',
      'Fins doigts longs écartés aux extrémités pointues.',
      'La piste commence et s’interrompt brusquement au pied d’un tronc.',
    ],
    confusions: 'Lièvre : empreintes avant décalées en file (Y) et jamais interrompues contre un tronc.',
    fieldSigns: 'Cônes d’épicéa épluchés en désordre (axe effiloché) ; noisettes fendues en deux moitiés propres.',
    pattern: 'squirrel_trapezoid',
  },
  {
    id: 'marmotte',
    speciesId: 'marmotte-des-alpes',
    speciesName: 'Marmotte des Alpes',
    scientificName: 'Marmota marmota',
    category: 'Lagomorphes & Rongeurs',
    sizeLabel: 'Avant 4 cm · Arrière 6–7 cm',
    scaleCm: 10,
    frontVsHind: '4 doigts à l’avant (pouce vestigial), 5 doigts longs à l’arrière avec talon.',
    claws: 'visibles',
    gaitType: 'alternating',
    gaitLabel: 'Pas dodelinant près des terriers, courts bonds si alerte',
    strideCm: '25–40 cm',
    substrate: 'Neige tardive de printemps (avril-mai), terre sèche devant terriers',
    habitat: 'Alpages et éboulis ensoleillés (1 400 – 3 000 m)',
    keyCriteria: [
      'Patte arrière plantigrade allongée à 5 doigts fins bien griffus.',
      'Patte avant plus compacte à 4 doigts en éventail.',
      'Souvent observée sur les névés résiduels d’avril-mai dès la sortie d’hibernation.',
    ],
    confusions: 'Écureuil : piste arboricole plus petite et en trapèze ; Blaireau : griffes plus épaisses et 5 doigts devant.',
    fieldSigns: 'Gueules de terriers avec déblais de terre et cailloux, sentiers battus dans l’herbe, sifflement strident.',
    pattern: 'marmot_pair',
  },
  {
    id: 'castor',
    speciesId: 'castor-d-europe',
    speciesName: 'Castor d’Europe',
    scientificName: 'Castor fiber',
    category: 'Lagomorphes & Rongeurs',
    sizeLabel: 'Arrière palmée 14–16 cm',
    scaleCm: 15,
    frontVsHind: 'Patte avant petite (5 cm, rarement visible) souvent effacée par la patte arrière ou la queue.',
    claws: 'visibles',
    gaitType: 'tail_drag',
    gaitLabel: 'Marche lourde sur la berge avec sillon lisse de la queue plate',
    strideCm: '30–45 cm',
    substrate: 'Sable humide, limon et vase molle des berges',
    habitat: 'Rivières, bras morts et plans d’eau à saules et peupliers',
    keyCriteria: [
      'Très grande empreinte arrière entièrement palmée (14 à 16 cm).',
      'Cinq longs doigts reliés par une membrane triangulaire marquée.',
      'Sillon central lisse laissé par la queue plate en montant sur la berge.',
    ],
    confusions: 'Ragondin : empreinte arrière plus petite (9–12 cm) avec le doigt externe libre (non palmé).',
    fieldSigns: 'Troncs de saules/peupliers taillés en forme de « crayon », copeaux de bois frais, réfectoires sur la berge.',
    pattern: 'beaver_webbed',
  },
];

export function getTrackForSpecies(
  speciesId: string,
  scientificName?: string
): AnatomicalTrack | undefined {
  const byId = ANATOMICAL_TRACKS.find(
    (t) => t.speciesId === speciesId || t.extraSpeciesIds?.includes(speciesId)
  );
  if (byId) return byId;
  if (!scientificName) return undefined;
  const sci = scientificName.toLowerCase();
  return ANATOMICAL_TRACKS.find((t) => t.scientificName.toLowerCase() === sci);
}

export interface TrackComparison {
  id: string;
  title: string;
  subtitle: string;
  rule: string;
  items: {
    name: string;
    size: string;
    pattern: TrackPatternId;
    scaleCm: number;
    speciesId?: string;
    key: string;
  }[];
}

export const TRACK_COMPARISONS: TrackComparison[] = [
  {
    id: 'canids',
    title: 'Loup vs Renard roux vs Chien',
    subtitle: 'Distinguer les trois canidés sur piste forestière ou dans la neige',
    rule: 'Observez d’abord la taille, puis la ligne transversale / le X entre les pelotes et enfin la rectitude de la piste sur 50 mètres.',
    items: [
      {
        name: 'Loup gris',
        size: '9–11 × 7–9 cm',
        pattern: 'paw_wolf',
        scaleCm: 10,
        speciesId: 'loup',
        key: 'Test du X dégagé entre doigts avant et latéraux. Piste parfaitement rectiligne.',
      },
      {
        name: 'Renard roux',
        size: '4,5–5,5 × 3,5–4 cm',
        pattern: 'paw_fox',
        scaleCm: 5,
        speciesId: 'renard-roux',
        key: 'Deux fois plus petite, ovale étroit, coussinet en chevron. Trot enregistré en ligne.',
      },
      {
        name: 'Chien domestique (repère)',
        size: 'Variable (4–10 cm)',
        pattern: 'paw_dog_ref',
        scaleCm: 10,
        key: 'Plus ronde, doigts écartés, pas de X net. Trajectoire qui zigzague hors du chemin.',
      },
    ],
  },
  {
    id: 'ungulates',
    title: 'Cerf vs Chevreuil vs Sanglier vs Chamois',
    subtitle: 'Les quatre ongulés les plus fréquents en montagne et en forêt',
    rule: 'Regardez la largeur des pinces et la position des gardes (ergots arrière) sur sol meuble.',
    items: [
      {
        name: 'Cerf élaphe',
        size: '7–9 cm',
        pattern: 'hoof_deer',
        scaleCm: 10,
        speciesId: 'cerf-elaphe',
        key: 'Ovale massif ; gardes alignées derrière les pinces.',
      },
      {
        name: 'Chevreuil',
        size: '4–5 cm',
        pattern: 'hoof_roe',
        scaleCm: 5,
        speciesId: 'chevreuil',
        key: 'Petit cœur fin et effilé ; gardes absentes au pas calme.',
      },
      {
        name: 'Sanglier',
        size: '6–8 cm',
        pattern: 'hoof_boar',
        scaleCm: 10,
        speciesId: 'sanglier',
        key: 'Large trapèze ; gardes très écartées à l’extérieur.',
      },
      {
        name: 'Chamois',
        size: '5–6 cm',
        pattern: 'hoof_chamois',
        scaleCm: 6,
        speciesId: 'chamois',
        key: 'Pinces longues, pointues et légèrement écartées en V.',
      },
    ],
  },
  {
    id: 'lynx_wolf',
    title: 'Lynx boréal vs Loup gris',
    subtitle: 'Deux grands prédateurs de même gabarit aux empreintes opposées',
    rule: 'Le critère absolu est la présence de griffes et la forme du coussinet plantaire.',
    items: [
      {
        name: 'Lynx boréal',
        size: '7–9 × 6,5–8 cm',
        pattern: 'paw_lynx',
        scaleCm: 10,
        speciesId: 'lynx-boreal',
        key: 'Ronde, zéro griffe, un doigt central avancé (asymétrie), coussinet trilobé.',
      },
      {
        name: 'Loup gris',
        size: '9–11 × 7–9 cm',
        pattern: 'paw_wolf',
        scaleCm: 10,
        speciesId: 'loup',
        key: 'Ovale allongé, 4 griffes épaisses bien visibles, symétrique, test du X.',
      },
    ],
  },
  {
    id: 'snow_jumpers',
    title: 'Lièvre variable vs Écureuil vs Martre',
    subtitle: 'Lire les pistes bondissantes sur la neige fraîche de l’étage subalpin',
    rule: 'Comptez le nombre d’empreintes par groupe et vérifiez si la piste aboutit contre un arbre.',
    items: [
      {
        name: 'Lièvre variable',
        size: 'Arrière 11–14 cm',
        pattern: 'hare_y',
        scaleCm: 15,
        speciesId: 'lievre-variable',
        key: 'Motif en Y : 2 grandes raquettes devant, 2 petites pattes en file derrière.',
      },
      {
        name: 'Écureuil roux',
        size: 'Arrière 5 cm',
        pattern: 'squirrel_trapezoid',
        scaleCm: 5,
        speciesId: 'ecureuil-roux',
        key: 'Trapèze de 4 empreintes régulières ; s’arrête brusquement au pied d’un tronc.',
      },
      {
        name: 'Martre / Fouine',
        size: '3,5–4,5 cm',
        pattern: 'mustelid_marten',
        scaleCm: 5,
        speciesId: 'martre-des-pins',
        key: 'Bonds groupés par 2 empreintes obliques régulières tous les 60–85 cm.',
      },
    ],
  },
];

export interface AffutSlot {
  id: string;
  range: string;
  title: string;
  light: string;
  wind: string;
  activity: string;
  strategy: string;
  species: { id: string; name: string }[];
  startHour: number;
  endHour: number;
  color: string;
}

export const AFFUT_SCHEDULE: AffutSlot[] = [
  {
    id: 'aube',
    range: '04 h 30 – 06 h 30',
    title: 'Pré-aube & premier jour',
    light: 'Lumière rasante froide, brume en fond de vallée',
    wind: 'Air encore froid descendant des pentes (brise catabatique)',
    activity: 'Pic d’activité des mammifères nocturnes/crépusculaires et des gallinacés alpins.',
    strategy: 'S’installer 30 à 45 minutes avant le lever du soleil, au-dessus de la lisière ou à l’aval du vent.',
    species: [
      { id: 'tetras-lyre', name: 'Tétras lyre' },
      { id: 'chevreuil', name: 'Chevreuil' },
      { id: 'cerf-elaphe', name: 'Cerf élaphe' },
      { id: 'renard-roux', name: 'Renard roux' },
    ],
    startHour: 4.5,
    endHour: 6.5,
    color: '#2b5b84',
  },
  {
    id: 'matin',
    range: '06 h 30 – 10 h 30',
    title: 'Matinée active',
    light: 'Soleil doux sur les versants est et sud (adret)',
    wind: 'Bascule progressive : les brises thermiques commencent à monter dès 9 h',
    activity: 'Sortie des marmottes, nourrissage des chamois et bouquetins, chants des passereaux.',
    strategy: 'Basculer au-dessus des pentes ensoleillées lorsque l’air remonte. Profiter des jumelles à contre-pente.',
    species: [
      { id: 'chamois', name: 'Chamois' },
      { id: 'bouquetin-des-alpes', name: 'Bouquetin' },
      { id: 'marmotte-des-alpes', name: 'Marmotte' },
      { id: 'gypaete-barbu', name: 'Gypaète barbu' },
    ],
    startHour: 6.5,
    endHour: 10.5,
    color: '#1f5c4a',
  },
  {
    id: 'midi',
    range: '10 h 30 – 16 h 00',
    title: 'Milieu de journée & thermiques',
    light: 'Lumière verticale dure, chaleur en adret',
    wind: 'Brise montante bien établie (anabatique) le long des crêtes',
    activity: 'Ongulés couchés en forêt ou à l’ombre des blocs. Rapaces et vautours exploitent les ascendances.',
    strategy: 'Temps idéal pour le repérage de traces, la lecture des coulées ou l’observation des planeurs depuis un col.',
    species: [
      { id: 'aigle-royal', name: 'Aigle royal' },
      { id: 'vautour-fauve', name: 'Vautour fauve' },
      { id: 'apollon', name: 'Apollon' },
      { id: 'tichodrome-echelette', name: 'Tichodrome' },
    ],
    startHour: 10.5,
    endHour: 16,
    color: '#8a5422',
  },
  {
    id: 'crepuscule',
    range: '16 h 00 – 21 h 00',
    title: 'Fin de journée & crépuscule',
    light: 'Lumière chaude rasante ; ombres longues en lisière',
    wind: 'Refroidissement : le vent redescend progressivement vers le fond de vallée',
    activity: 'Sortie au gagnage (cerf, chevreuil, sanglier) ; apparition du castor, de la loutre et du blaireau.',
    strategy: 'Se poster dans l’ombre d’un couvert face aux prairies ouvertes, vent venant du gagnage vers soi.',
    species: [
      { id: 'sanglier', name: 'Sanglier' },
      { id: 'blaireau-europeen', name: 'Blaireau' },
      { id: 'castor-d-europe', name: 'Castor d’Europe' },
      { id: 'chouette-hulotte', name: 'Chouette hulotte' },
    ],
    startHour: 16,
    endHour: 21,
    color: '#6b4f3a',
  },
  {
    id: 'nuit',
    range: '21 h 00 – 04 h 30',
    title: 'Nuit calme',
    light: 'Obscurité totale ou clair de lune',
    wind: 'Flux catabatique froid régulier au fond des vallons',
    activity: 'Activité maximale des nocturnes : chouettes, grand-duc, chauves-souris, loup et lynx.',
    strategy: 'Écoute passive sans lampe frontale puissante (préférer la lumière rouge très faible si nécessaire).',
    species: [
      { id: 'grand-duc-d-europe', name: 'Grand-duc' },
      { id: 'loup', name: 'Loup gris' },
      { id: 'lynx-boreal', name: 'Lynx boréal' },
      { id: 'loutre-commune', name: 'Loutre commune' },
    ],
    startHour: 21,
    endHour: 4.5,
    color: '#344149',
  },
];

export const HIDE_PRINCIPLES = [
  {
    title: 'Casser la silhouette',
    detail: 'Ne jamais se découper sur une ligne de crête ou un ciel clair. Rester adossé à un tronc, un rocher ou un talus sombre et couvrir le visage et les mains.',
  },
  {
    title: 'Maîtriser le vent',
    detail: 'Un cerf ou un chamois repère l’odeur humaine à plusieurs centaines de mètres. Tester régulièrement le vent (brin d’herbe sèche, poudre fine) et toujours se placer sous le vent.',
  },
  {
    title: 'Réduire la signature sonore',
    detail: 'Vêtements mats et silencieux (laine, coton brossé — éviter les membranes synthétiques bruyantes). Poser d’abord le bord externe ou l’avant du pied pour sentir les brindilles.',
  },
  {
    title: 'Immobilisme et rythme lent',
    detail: 'La majorité des mammifères détectent le mouvement bien avant la couleur. Lever les jumelles très lentement, éviter de bouger lorsqu’un animal fixe votre direction.',
  },
  {
    title: 'L’approche (billebaude lente)',
    detail: 'Avancer de 10 pas, observer 2 minutes aux jumelles. Chercher des fragments (une oreille horizontale, la courbe d’un dos, un reflet sombre d’œil) plutôt que l’animal entier.',
  },
  {
    title: 'Types d’affûts adaptés',
    detail: 'Affût naturel (buisson, creux de rocher), filet de camouflage léger tendu devant soi, ou tente d’affût installée la veille au crépuscule pour que la faune s’habitue à sa forme.',
  },
];

export const ALERT_SIGNALS = [
  {
    species: 'Chamois',
    signal: 'Chuintement nasal sec « chhhuit » et piétinement de la patte avant.',
    action: 'Cessez tout mouvement ; si l’animal reste tendu, reculez lentement hors de sa vue.',
  },
  {
    species: 'Chevreuil',
    signal: 'Aboiement grave et répété (« bouh-bouh ») qui alerte tout le secteur.',
    action: 'L’animal vous a identifié : inutile de poursuivre l’approche, changez de vallon.',
  },
  {
    species: 'Marmotte des Alpes',
    signal: 'Sifflement bref et aigu (danger aérien) ou série répétée (danger terrestre).',
    action: 'Écartez-vous du terrier et contournez la zone tranquillement.',
  },
  {
    species: 'Cerf / Bouquetin / Oiseaux',
    signal: 'Corps figé, oreilles pointées dans votre direction, queue relevée ou bec ouvert.',
    action: 'Un bon naturaliste se retire avant le départ en fuite, surtout en hiver (économie d’énergie vitale).',
  },
];

export const PASSAGE_FEATURES = [
  {
    id: 'coulees',
    title: 'Coulées & passages forcés',
    clue: 'Petits sentiers étroits (15–30 cm) foulés régulièrement dans la végétation, sous les barbelés ou entre deux blocs.',
    howToRead: 'Des poils accrochés sur le fil du bas ou une branche cassée confirment un passage actif. Se poster à 20–40 m en retrait et sous le vent, jamais dans la coulée même.',
    target: 'Renard, Blaireau, Chevreuil, Sanglier, Lièvre',
  },
  {
    id: 'ecotones',
    title: 'Écotones & anses de lisière',
    clue: 'Frontière entre deux milieux (forêt / prairie, haie / pâturage, éboulis / pelouse).',
    howToRead: 'La biodiversité y est maximale : abri immédiat d’un côté, nourriture de l’autre. Les angles rentrants de lisière concentrent les sorties du crépuscule.',
    target: 'Chevreuil, Cerf, Renard, Rapaces, Passereaux',
  },
  {
    id: 'eau',
    title: 'Points d’eau, gués & souilles',
    clue: 'Mares forestières, zones calmes de torrent, bancs de sable et flaques argileuses.',
    howToRead: 'C’est le carnet d’adresses du secteur : chaque visite y laisse des empreintes lisibles et fixe des rendez-vous réguliers le soir et tôt le matin.',
    target: 'Sanglier, Cerf, Loutre, Castor, Amphibiens',
  },
  {
    id: 'cols',
    title: 'Cols forestiers & ruptures de pente',
    clue: 'Passages bas naturels entre deux versants ou replats en balcon sur un flanc escarpé.',
    howToRead: 'La faune suit les lignes de moindre effort énergétique. Loup, lynx et ongulés franchissent presque toujours les mêmes seuils et cols d’année en année.',
    target: 'Loup, Lynx, Chamois, Bouquetin, Cerf',
  },
  {
    id: 'adret_ubac',
    title: 'Adret, ubac & pierres à sel',
    clue: 'Opposition entre versant sud (chaud, précoce) et versant nord (frais, enneigé tard).',
    howToRead: 'Au printemps, la fonte plus précoce sur l’adret attire chamois et bouquetins dès les premières herbes. En canicule d’été, basculez en ubac à l’ombre des mélèzes.',
    target: 'Bouquetin, Chamois, Marmotte, Perdrix bartavelle',
  },
  {
    id: 'neige_rosee',
    title: 'Neige fraîche & rosée du matin',
    clue: 'Couverture fine tombée la nuit ou herbe couchée par un passage matinal.',
    howToRead: 'Sur neige fraîche, suivre une piste à rebours (dans le sens inverse de la marche) évite de déranger l’animal et permet d’étudier son comportement d’alimentation.',
    target: 'Lièvre variable, Hermine, Loup, Lynx, Martre',
  },
];

export const HABITAT_STRATEGIES = [
  {
    habitat: 'Forêt de plaine & moyenne montagne',
    where: 'Carrefours d’allées enherbées, clairières calmes, chablis et bords de futaie âgée.',
    bestTiming: '30 min avant l’aube et dernière heure avant la nuit.',
    tip: 'Privilégiez un poste assis avec appui dorsal contre un tronc épais et une ligne de fuite claire.',
  },
  {
    habitat: 'Alpages & parois rocheuses',
    where: 'Replats surplombant une combe ensoleillée, barres rocheuses avec vires herbeuses, cols ventés.',
    bestTiming: '06 h 30 – 10 h 00 (balayage à la longue-vue) ; 17 h 00 – 20 h 00.',
    tip: 'Anticipez la bascule des brises thermiques : abordez par le haut en fin de matinée ou par le bas très tôt.',
  },
  {
    habitat: 'Rivières, torrents & berges',
    where: 'Confluences, tronçons à faible courant, pierres plates émergentes et troncs tombés.',
    bestTiming: 'Dernière heure avant la nuit pour Castor et Loutre ; matin clair pour Cincle plongeur.',
    tip: 'Inspectez d’abord les berges sableuses de jour pour repérer une zone active avant un affût silencieux.',
  },
];

export interface SpruceConeItem {
  id: 'ecureuil' | 'mulot' | 'bec_croise' | 'pic_epeiche';
  species: string;
  speciesId: string;
  title: string;
  description: string;
  clue: string;
}

export const SPRUCE_CONES_DATA: SpruceConeItem[] = [
  {
    id: 'ecureuil',
    species: 'Écureuil roux',
    speciesId: 'ecureuil-roux',
    title: 'Axe effiloché en désordre',
    description: 'Écailles arrachées grossièrement de la base vers la pointe, laissant une tige centrale hérissée de lambeaux.',
    clue: 'Toujours un petit bouquet d’écailles intactes tout au sommet ; amas de cônes au pied d’un même arbre.',
  },
  {
    id: 'mulot',
    species: 'Mulot / Campagnol',
    speciesId: 'mulot-sylvestre',
    title: 'Axe rasé proprement',
    description: 'Écailles grignotées avec minutie jusqu’à la tige centrale, qui reste lisse et nette comme une épi rasé.',
    clue: 'Souvent dissimulé à l’abri d’une souche creuse ou sous des racines.',
  },
  {
    id: 'bec_croise',
    species: 'Bec-croisé des sapins',
    speciesId: 'bec-croise-des-sapins',
    title: 'Écailles fendues dans la longueur',
    description: 'L’oiseau glisse ses mandibules croisées sous l’écaille pour prélever la graine sans tout arracher.',
    clue: 'Le cône reste entier mais ses écailles sont ébouriffées et nettement fendues en deux.',
  },
  {
    id: 'pic_epeiche',
    species: 'Pic épeiche',
    speciesId: 'pic-epeiche',
    title: 'Coincé dans une « forge »',
    description: 'Le pic cale le cône verticalement dans une fissure d’écorce avant de le marteler au bec.',
    clue: 'Aspect déchiqueté ; dizaines de cônes vides accumulés juste sous l’enclume d’écorce.',
  },
];

export type SignCategory = 'alimentation' | 'crottes' | 'gites';

export interface FieldSign {
  id: string;
  category: SignCategory;
  species: string;
  speciesId?: string;
  title: string;
  size: string;
  description: string;
  where: string;
}

export const FIELD_SIGNS_CATALOG: FieldSign[] = [
  {
    id: 'castor_crayon',
    category: 'alimentation',
    species: 'Castor d’Europe',
    speciesId: 'castor-d-europe',
    title: 'Troncs taillés en « crayon »',
    size: 'Traces d’incisives ~8 mm de large',
    description: 'Bois de saule ou peuplier rongé circulairement en forme de pointe de sablier, entouré de larges copeaux frais couleur crème.',
    where: 'Berges boisées des cours d’eau calmes et bras morts.',
  },
  {
    id: 'boutis_sanglier',
    category: 'alimentation',
    species: 'Sanglier',
    speciesId: 'sanglier',
    title: 'Boutis (sol labouré)',
    size: 'Parfois plusieurs m²',
    description: 'Plaques de mousse, d’humus ou de prairie soulevées au groin pour trouver vers, bulbes et racines.',
    where: 'Prairies humides en lisière forestière, sous-bois de chênes et hêtres.',
  },
  {
    id: 'frottis_cerf',
    category: 'alimentation',
    species: 'Cerf élaphe & Chevreuil',
    speciesId: 'cerf-elaphe',
    title: 'Frottis & écorçage',
    size: 'Chevreuil : 30–70 cm · Cerf : 80–150 cm',
    description: 'Écorce arrachée verticalement par le frottement des bois (velours ou marquage territorial) sur de jeunes tiges souples.',
    where: 'Lisières et régénérations forestières.',
  },
  {
    id: 'noisettes',
    category: 'alimentation',
    species: 'Écureuil vs Mulot vs Sitelle',
    speciesId: 'ecureuil-roux',
    title: 'Noisettes ouvertes',
    size: '1,5–2 cm',
    description: 'Écureuil : coque fendue en deux moitiés nettes. Mulot/Muscardin : petit trou rond finement grignoté. Sittelle : coque coincée dans une écorce et fendue au bec.',
    where: 'Sous les noisetiers en automne et hiver.',
  },
  {
    id: 'epreinte_loutre',
    category: 'crottes',
    species: 'Loutre commune',
    speciesId: 'loutre-commune',
    title: 'Épreintes sur pierre émergente',
    size: '3–6 cm',
    description: 'Amas noirâtres composés d’arêtes, écailles de poissons et fragments de crustacés, déposés bien en vue. Odeur typique musquée (souvent décrite comme miel/thé).',
    where: 'Grosses pierres au milieu du lit, sous les ponts et confluences.',
  },
  {
    id: 'laissee_loup',
    category: 'crottes',
    species: 'Loup gris',
    speciesId: 'loup',
    title: 'Laissée de grand canidé',
    size: '10–15 × 2,5–3,5 cm',
    description: 'Très fibreuse, riche en poils de cervidés et éclats d’os blanchâtres ; posée en évidence au milieu des chemins et intersections.',
    where: 'Pistes forestières d’altitude et cols.',
  },
  {
    id: 'crotte_renard',
    category: 'crottes',
    species: 'Renard roux',
    speciesId: 'renard-roux',
    title: 'Crotte torsadée effilée',
    size: '6–10 × 1,5–2 cm',
    description: 'Forme allongée souvent repliée en spirale et terminée par une pointe fine (poils, baies, élytres de scarabées).',
    where: 'En relief sur une pierre, souche ou taupinière au bord d’un sentier.',
  },
  {
    id: 'crotte_tetra',
    category: 'crottes',
    species: 'Tétras lyre / Lagopède alpin',
    speciesId: 'tetras-lyre',
    title: 'Crottes cylindriques en « J »',
    size: '2–3 × 0,6 cm',
    description: 'Tubes fibreux jaunâtres ou brun-roux légèrement courbés, composés d’aiguilles de mélèze/pin ou bourgeons de myrtille.',
    where: 'Regroupées à la sortie d’un igloo de neige en hiver ou sous les pins cembros.',
  },
  {
    id: 'pelote_rapace',
    category: 'crottes',
    species: 'Chouettes, Hiboux & Rapaces',
    speciesId: 'chouette-hulotte',
    title: 'Pelotes de réjection',
    size: '3–7 cm selon l’espèce',
    description: 'Boulettes compactes d’os intacts, de poils et de plumes régurgitées. Celles du Grand-duc peuvent dépasser 8 cm.',
    where: 'Au pied des vieux arbres creux, falaises, granges et clochers.',
  },
  {
    id: 'terrier_blaireau',
    category: 'gites',
    species: 'Blaireau vs Renard',
    speciesId: 'blaireau-europeen',
    title: 'Gueules de terrier',
    size: 'Ø 25–35 cm',
    description: 'Blaireau : entrée basse en arche large avec énorme tas de terre (« cône de déblais ») et litière d’herbes sèches ; plusieurs entrées. Renard : entrée plus ovale/haute, peu de terre remuée.',
    where: 'Talus boisés en pente douce et sols sablonneux ou calcaires.',
  },
  {
    id: 'terrier_marmotte',
    category: 'gites',
    species: 'Marmotte des Alpes',
    speciesId: 'marmotte-des-alpes',
    title: 'Terrier d’alpage',
    size: 'Ø 20–30 cm',
    description: 'Plusieurs orifices reliés par des sentiers lisses dans l’herbe courte, avec pierres dégagées servant de poste de guet.',
    where: 'Versants ensoleillés entre 1 400 et 3 000 m.',
  },
  {
    id: 'loge_pic',
    category: 'gites',
    species: 'Pic noir & Pic épeiche',
    speciesId: 'pic-noir',
    title: 'Loge creusée dans le tronc',
    size: 'Pic noir : ovale 9×13 cm · Pic épeiche : ronde Ø 5 cm',
    description: 'Ouverture géométrique haute dans un tronc sain de hêtre ou épicéa, souvent signalée par un tapis de copeaux au sol.',
    where: 'Vieilles hêtraies-sapinières et pessières subalpines.',
  },
];
