# Simple Detour

## Contexte

Sur un trajet à pied de A à B, l'application classe mes adresses Mapstr selon le détour qu'elles ajoutent. C'est un projet d'entraînement personnel à la démarche Product Manager : l'utilisateur, c'est moi, et chaque choix est documenté.

Présentation complète, étapes et statuts : `README.md`.

## Périmètre V1

- **Inclus** : trajet à pied, un seul utilisateur, un seul trajet, import d'un export Mapstr (CSV ou KML), classement par détour minimal.
- **Écarté** : transport en commun, point de rencontre équitable, requête en langage naturel, explication du choix d'un lieu.

Les décisions et leurs raisons sont dans `docs/decisions.md`. Ne pas élargir le périmètre sans une nouvelle décision notée dans ce fichier.

## Règles de travail

- Rédiger la documentation en français.
- Avancer par petites étapes : une à la fois, validée avant de passer à la suivante.
- Le prototype Lovable est rapatrié et Lovable n'est plus utilisé : le vrai produit se construit dans `src/`, un morceau à la fois.

## Lancer l'application

- `npm install` : installer les dépendances (la première fois).
- `npm run dev` : lancer l'application, puis ouvrir http://localhost:8080.
- `npm test` : lancer les tests.

## Structure du code

React et TypeScript, TanStack Start, Vite, Tailwind, Leaflet avec OpenStreetMap. Gestionnaire de paquets : npm.

- `src/routes/index.tsx` : l'écran unique (formulaire, filtres, liste).
- `src/components/` : `CarteTrajet.tsx` (carte), `ChampAdresse.tsx` (champs d'adresse), `ui/` (composants génériques).
- `src/data/trajet.ts` : toutes les données, fictives pour l'instant.
- `src/lib/detours.ts` : tri, filtres et recherche.
- `src/test/` : tests.
- `data/` : export Mapstr personnel, jamais publié.

## Règles du code

- Garder toutes les données d'exemple dans `src/data/trajet.ts`, jamais dans les composants, pour pouvoir les remplacer à un seul endroit.
- Garder le tri, les filtres et la recherche dans `src/lib/detours.ts`, couverts par `src/test/detours.test.ts`.
- N'importer Leaflet que dans `src/components/CarteTrajet.tsx`, chargé avec `React.lazy` dans `<ClientOnly>` : Leaflet ne fonctionne que dans le navigateur.
- Garder les filtres et le lieu choisi dans l'adresse de la page (paramètres `tags` et `lieu`), pas dans l'état d'un composant.
