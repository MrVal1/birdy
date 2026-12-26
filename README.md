# Avifaune — Atlas & École Ornithologique France & Alpes

Application web interactive et pédagogique répertoriant les **645 espèces d’oiseaux de France métropolitaine**, avec un focus approfondi sur les **Alpes françaises** et leurs étages altitudinaux.

## Fonctionnalités principales

- **Atlas complet (645 espèces, 25 ordres, 85 familles)** : taxonomie AviList 2026 / UICN France, descriptions brèves, recherche instantanée insensible aux accents, filtres multi-critères et vue Grille / Liste.
- **Focus Alpes & Altitude** : transect altitudinal SVG interactif (du Collinéen au Nival), fiches spécialistes et grands massifs/parcs alpins.
- **Fiche espèce détaillée à 6 onglets** : critères d’identification & biométrie, monographie Wikipédia FR en direct, chants audio (iNaturalist / Xeno-canto), carte interactive **Leaflet** (*OpenTopoMap* + heatmap iNaturalist) & phénologie mensuelle, galerie photo, notes & carnet d’observations.
- **Outils d’apprentissage** : 12 parcours guidés, flashcards à répétition espacée (**SM-2**), quiz multi-modes (photo, indices, étage alpin, duel de sosies, audio), comparateur côte à côte (16 duels classiques), clé d’identification interactive, arbre taxonomique, anatomie topographique SVG et glossaire.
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

Les fichiers `public/data/birds.json` et `public/data/taxonomy.json` sont inclus dans le dépôt : aucun script Python n’est nécessaire au déploiement.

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
