# Faune — Atlas Naturaliste France & Alpes

Application web progressive (PWA) hors-ligne et pédagogique répertoriant **1 320 espèces de France métropolitaine**, avec un focus approfondi sur les **Alpes françaises**, une **école de pistage et d’affût**, un **mode refuge sans réseau** et une **synchronisation multi-appareils** auto-hébergée sur Portainer.

## Contenu naturaliste (6 classes, 57 ordres, 190 familles)

- **645 oiseaux** (AviList 2026 / UICN France)
- **188 mammifères** (Bouquetin, Chamois, Marmotte, Lièvre variable, Hermine, Loup, Lynx, Cerf, Chauves-souris, Cétacés…)
- **49 reptiles** (Vipères, Couleuvres, Orvet, Lézards, Tortues…)
- **47 amphibiens** (Salamandres, Triton alpestre, Grenouille rousse, Crapaud, Rainette…)
- **135 poissons d’eau douce** (Truite brune / fario, Omble chevalier, Ombre commun, Chabot, Brochet, Perche…)
- **256 papillons de jour / Rhopalocères** (Apollon, Machaon, Flambé, Citron, Vulcain, Paon-du-jour, Argus…)
- **754 espèces présentes dans les Alpes** (202 spécialistes/montagnardes) + **flore indicatrice** des 5 étages altitudinaux.

## Modules principaux

- **Atlas** : vues *Grille*, *Liste* et *Ordres* (taxonomie), **recherche floue multi-mots** (`gipaete` → Gypaète barbu, `truite fario` → Truite brune), filtre saisonnier *« En [mois] »*, cartes épurées et fiches détaillées avec encyclopédie Wikipédia FR, sons iNaturalist, phénologie, carte de répartition et empreintes associées.
- **Alpes** : transect altitudinal interactif (Collinéen → Nival), flore indicatrice reliée à la faune, quiétude hivernale et quiz par étage.
- **Pistage & Affût** :
  - *Affût & Approche* : diagramme SVG interactif des brises thermiques en montagne (matin/soir) et du cône d’odeur, horloge d’activité 24 h, camouflage, approche silencieuse et signaux d’alerte.
  - *Passages & Coulées* : lecture des coulées, écotones, points d’eau, cols, adret/ubac et stratégies par milieu.
  - *Empreintes (17 planches SVG à l’échelle)* : catalogue filtrable avec barre en cm, repères d’analyse (X du loup, ligne du renard, Y du lièvre), schémas d’allures, **4 comparateurs piégeux** (Loup vs Renard vs Chien, Cerf vs Chevreuil vs Sanglier vs Chamois, Lynx vs Loup, Lièvre vs Écureuil vs Martre) et **quiz empreintes**. Les fiches des mammifères concernés intègrent directement leur planche.
  - *Indices de présence* : planche comparative des 4 façons de décortiquer un cône d’épicéa (Écureuil, Mulot, Bec-croisé, Pic épeiche), laissées/épreintes/pelotes, terriers et loges.
- **Apprendre** : **18 parcours guidés**, cartes mémoire **SM-2**, **28 duels de confusions**, quiz multi-modes dont **Contre-jour / Silhouette** et audio.
- **Comparer & Identifier** : comparateur côte à côte (jusqu’à 3 espèces) et clé d’identification interactive.
- **Carnet & Hors-Ligne** : relevés avec bouton 1-clic *Ma position GPS*, carte personnelle **Leaflet** (*OpenTopoMap*), exports **CSV / GPX / GeoJSON / JSON**, **Pack Alpes hors-ligne** (Service Worker Workbox) et synchronisation **Node.js + `node:sqlite`** entre téléphone et PC.

## Développement local

```bash
npm install
# Optionnel (sync multi-appareils locale) :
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
- **`faune-api`** : serveur Node.js 24 + SQLite intégré stockant `/data/faune.db` dans le volume persistant `faune_data`.
- **`avifaune`** : Nginx servant la PWA compilée (gzip) et faisant le reverse-proxy `/api/` vers `faune-api:3001`.

### Installation dans Portainer
1. **Stacks → Add stack → Repository**.
2. **Repository URL** : `https://github.com/MrVal1/birdy`
3. **Repository reference** : `refs/heads/main` · **Compose path** : `docker-compose.yml`.
4. *(Optionnel)* Variable d’environnement **`APP_PORT`** (ex. `48291`) ou remplacer `- "${APP_PORT:-41873}:80"` par `- "80"` pour un port libre automatique.
5. **Redéploiement automatique (GitOps)** : activez *« GitOps updates »* (polling ou **Webhook** GitHub sur événement *push*) ; vos données sont conservées dans le volume `faune_data`.
6. Cliquez sur **Deploy the stack**.
