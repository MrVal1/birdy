# Faune — Atlas & École Naturaliste France & Alpes

Application web interactive et pédagogique répertoriant les **929 espèces de vertébrés terrestres de France métropolitaine**, avec un focus approfondi sur les **Alpes françaises** et leurs étages altitudinaux.

- **645 oiseaux** (taxonomie AviList 2026 / UICN France)
- **188 mammifères** (Bouquetin, Chamois, Marmotte, Loup, Lynx, Cerf, Chauves-souris, Cétacés…)
- **49 reptiles** (Vipères, Couleuvres, Orvet, Lézards, Tortues…)
- **47 amphibiens** (Salamandres, Triton alpestre, Grenouille rousse, Crapaud, Rainette…)

## Fonctionnalités principales

- **Atlas complet (929 espèces, 37 ordres, 149 familles)** : sélection instantanée par classe animale, descriptions brèves, recherche insensible aux accents, filtres multi-critères et vue Grille / Liste.
- **Focus Alpes & Altitude** : transect altitudinal SVG interactif (du Collinéen au Nival), filtre par classe, 81 spécialistes/montagnards et 7 grands massifs alpins.
- **Fiche espèce détaillée à 6 onglets** : critères d’identification & biométrie, monographie Wikipédia FR en direct, sons & cris audio (iNaturalist / Xeno-canto), carte interactive **Leaflet** (*OpenTopoMap* + heatmap iNaturalist) & phénologie mensuelle, galerie photo, notes & carnet d’observations.
- **Outils d’apprentissage** : **16 parcours guidés**, flashcards à répétition espacée (**SM-2**), quiz multi-modes (distracteurs intelligents de la même classe/famille), comparateur côte à côte (**24 duels classiques** dont *Chamois vs Bouquetin* et *Vipère vs Couleuvre vs Orvet*), clé d’identification interactive, arbre taxonomique, clés de terrain (*Vipère/Couleuvre/Orvet*, *Traces de montagne*), topographie aviaire SVG et glossaire.
- **Mode clair / sombre** et sauvegarde locale (`localStorage`) avec export/import JSON et export CSV du carnet.

## Développement local

```bash
npm install
npm run dev
```

Build de production :

```bash
npm run build
```

Rafraîchir la base de données depuis Wikipédia FR et iNaturalist (Python 3 requis) :

```bash
npm run build:data
```

## Déploiement sur Portainer (depuis GitHub)

Les fichiers `public/data/species.json` et `public/data/taxonomy.json` sont inclus dans le dépôt : aucun script Python n’est nécessaire au déploiement.

1. Poussez ce dépôt sur GitHub.
2. Dans **Portainer**, allez dans **Stacks → Add stack**.
3. Choisissez la méthode de build **Repository**.
4. Renseignez :
   - **Repository URL** : `https://github.com/MrVal1/birdy`
   - **Repository reference** : `refs/heads/main`.
   - **Compose path** : `docker-compose.yml`.
5. **Gestion du port** :
   - Par défaut, le site est exposé sur le port **`41873`** (`http://<ip-serveur>:41873`), stable après redémarrage et peu susceptible d’entrer en conflit.
   - Pour choisir un autre port dans Portainer, ajoutez simplement la variable d’environnement **`APP_PORT`** (ex. `48291`).
   - Pour laisser Docker choisir automatiquement un port éphémère libre à chaque démarrage, remplacez `- "${APP_PORT:-41873}:80"` par `- "80"` dans `docker-compose.yml` (le port attribué apparaît alors dans la colonne *Published Ports* de Portainer).
6. Cliquez sur **Deploy the stack**.
