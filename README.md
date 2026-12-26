# Faune — Atlas Naturaliste France & Alpes

Application web progressive (PWA) hors-ligne et pédagogique répertoriant **1 320 espèces de France métropolitaine**, avec un focus approfondi sur les **Alpes françaises**, un **Briefing Rando Alpes**, une **école de pistage et d’affût**, une **révision audio mains-libres**, un **mode refuge sans réseau** et une **synchronisation multi-profils avec PIN & photos WebP** auto-hébergée sur Portainer.

## Contenu naturaliste (6 classes, 57 ordres, 190 familles)

- **645 oiseaux** (AviList 2026 / UICN France)
- **188 mammifères** (Bouquetin, Chamois, Marmotte, Lièvre variable, Hermine, Loup, Lynx, Cerf, Chauves-souris, Cétacés…)
- **49 reptiles** (Vipères, Couleuvres, Orvet, Lézards, Tortues…)
- **47 amphibiens** (Salamandres, Triton alpestre, Grenouille rousse, Crapaud, Rainette…)
- **135 poissons d’eau douce** (Truite brune / fario, Omble chevalier, Ombre commun, Chabot, Brochet, Perche…)
- **256 papillons de jour / Rhopalocères** (Apollon, Machaon, Flambé, Citron, Vulcain, Paon-du-jour, Argus…)
- **754 espèces présentes dans les Alpes** (202 spécialistes/montagnardes) + **flore indicatrice** des 5 étages altitudinaux.

## Modules principaux

- **Atlas** : *Espèce du jour* avec *Question éclair*, vues *Grille / Liste / Ordres*, **recherche floue multi-mots** (`gipaete` → Gypaète barbu, `truite fario` → Truite brune), filtre saisonnier *« En [mois] »*, **échelle de taille visuelle SVG**, **statut de protection légale en France**, passerelles **Faune-France (LPO)** / **Oiseaux de France** / **INPN** / **iNaturalist**.
- **Alpes & Briefing Rando Alpes** :
  - Transect altitudinal interactif (Collinéen → Nival), flore indicatrice et **réglementation par Parc national / massif** (chiens, drones, bivouac, quiétude hivernale).
  - **Briefing Rando Alpes** : choix du massif, dénivelé et mois → 18 espèces probables, checklist terrain 1-tap reliée au Carnet, **quiz express pré-rando** et **impression / PDF de poche** (`@media print`).
- **Pistage & Affût** : brises thermiques interactives (matin/soir) & cône d’odeur, horloge d’activité 24 h, coulées/passages, **17 planches d’empreintes anatomiques SVG à l’échelle** (comparateur 4 duels + quiz + intégration dans les fiches mammifères), et indices de présence (dont les 4 cônes d’épicéa).
- **Apprendre** : **18 parcours guidés**, cartes mémoire **SM-2**, tracker **« Mes bêtes noires »** (confusions personnelles), **14 fiches & quiz « Femelles, Juvéniles & Hivernaux »**, **Contre-jour / Silhouette**, **spectrogramme temps réel Web Audio API** dans le lecteur audio et **mode Audio mains-libres** (synthèse vocale française `speechSynthesis`).
- **Carnet, Écussons & Hors-Ligne** : relevés GPS, carte personnelle **Leaflet** (*OpenTopoMap*), **photos persos compressées en WebP** + *Album photos*, **6 Écussons de Parcs Nationaux** en SVG gravé, exports **CSV / GPX / GeoJSON / JSON**, **Pack Alpes hors-ligne** (Service Worker Workbox) et synchronisation **multi-profils avec code PIN optionnel** (`Node.js 24 + node:sqlite`).

## Développement local

```bash
npm install
# Optionnel (sync multi-profils, PIN & photos WebP en local) :
# DB_PATH=./tmp-faune.db node server/index.mjs
npm run dev
```

Build de production (génère aussi `dist/sw.js` et `dist/manifest.webmanifest`) :

```bash
npm run build
```

Rafraîchir la base officielle depuis Wikipédia FR & iNaturalist (Python 3 requis) :

```bash
npm run build:data
```

## Déploiement sur Portainer (GitHub + Volume persistant + GitOps)

`docker-compose.yml` lance **2 conteneurs** derrière le **même port unique** (`APP_PORT`, défaut `41873`) :
- **`faune-api`** : serveur Node.js 24 + SQLite intégré stockant `/data/faune.db` (profils, PINs chiffrés `scrypt` et photos WebP) dans le volume persistant `faune_data`.
- **`avifaune`** : Nginx servant la PWA compilée (gzip) et faisant le reverse-proxy `/api/` (jusqu’à 10 Mo) vers `faune-api:3001`.

### Installation dans Portainer
1. **Stacks → Add stack → Repository**.
2. **Repository URL** : `https://github.com/MrVal1/birdy`
3. **Repository reference** : `refs/heads/main` · **Compose path** : `docker-compose.yml`.
4. *(Optionnel)* Variable d’environnement **`APP_PORT`** (ex. `48291`) ou remplacer `- "${APP_PORT:-41873}:80"` par `- "80"` pour un port libre automatique.
5. **Redéploiement automatique (GitOps)** : activez *« GitOps updates »* (polling ou **Webhook** GitHub sur événement *push*) ; vos données, profils et photos sont conservés dans le volume `faune_data`.
6. Cliquez sur **Deploy the stack**.
