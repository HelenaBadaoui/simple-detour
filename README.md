# Simple Detour

> Sur un trajet à pied de A à B, trouve parmi mes adresses Mapstr les lieux qui rallongent le moins mon chemin.

**Application en ligne : [simple-detour.vercel.app](https://simple-detour.vercel.app)** (accès protégé par un code, car elle contient mes adresses personnelles)

**Simple Detour** est un side project de Product Manager, construit de A à Z avec des outils d'IA (Claude, Lovable, Claude Code). Le but est double : résoudre un vrai besoin personnel et s'entraîner à la démarche produit complète, de la découverte du problème jusqu'à la mesure des résultats.

> **Projet d'entraînement.** L'utilisateur, c'est moi, et c'est assumé. L'objectif n'est pas de valider un marché mais de pratiquer la démarche produit et les outils d'IA, et de documenter chaque choix.

<p>
  <img src="docs/captures/trajet.png" width="300" alt="Trajet à pied de République au Jardin du Luxembourg : 55 minutes, avec les lieux en chemin sous la carte" />
  <img src="docs/captures/lieu-choisi.png" width="300" alt="Café Lumen choisi : le chemin qui y passe s'affiche en couleur, avec 4 minutes de détour et 59 minutes au total" />
</p>

*Captures réalisées avec des lieux inventés. Les temps de marche et les chemins sont réels.*

## Le problème

J'ai beaucoup d'adresses sauvegardées sur [Mapstr](https://mapstr.com), avec des tags. Quand je vais d'un point A à un point B, j'aimerais m'arrêter dans l'un de mes cafés (ou autres lieux), à condition que le détour reste minime. Aujourd'hui, je n'ai aucun moyen simple de savoir lesquels sont vraiment sur mon chemin.

## La solution (V1)

À partir d'un point de départ A et d'un point d'arrivée B, Simple Detour :

1. charge mes adresses Mapstr (export GeoJSON) ;
2. retient les lieux situés près du trajet ;
3. calcule, pour chacun, le temps de marche A → C → B ;
4. classe les lieux par détour, du plus court au plus long, avec le temps ajouté pour chacun.

Le tout est gratuit et pensé pour un usage à pied.

## Périmètre

| V1 | Pistes pour la suite |
|---|---|
| Trajet à pied | Trajets en transport en commun |
| Un seul utilisateur, un seul trajet | Point de rencontre équitable pour plusieurs personnes |
| Classement par détour minimal | Requête en langage naturel appuyée sur mes tags |
| Import d'un export Mapstr | Explication du choix d'un lieu |

Ces éléments sont écartés de la V1 par choix de priorisation, pas par oubli : voir le [journal de décisions](docs/decisions.md).

## À propos des données Mapstr

Je n'ai trouvé aucune API publique chez Mapstr. Le projet repose donc sur l'import d'un export de mes adresses (GeoJSON), ce qui n'implique pas de synchronisation automatique.

Simple Detour est un projet indépendant, non affilié à Mapstr.

## Démarche produit

Ce dépôt est aussi un portfolio de la démarche. Les documents sont ajoutés au fil des étapes.

| Étape | Contenu | Livrables | Statut |
|---|---|---|---|
| 1. Données | Export de mes adresses Mapstr et examen de son contenu | Export dans `data/` (non publié) | Terminé |
| 2. Prototype Lovable | Maquette interactive avec de fausses données | Prototype Lovable | Terminé |
| 3. Rapatriement | Récupération du prototype dans ce dépôt | Code dans `src/` | Terminé |
| 4. Construction | Développement du vrai produit avec Claude Code, un morceau à la fois | Code dans `src/` | En cours |
| 5. Usage et bilan | Usage réel, résultats, rétrospective | `docs/results.md`, `docs/retro.md` | À venir |

## Structure du dépôt

```
simple-detour/
├── docs/        # documents produit (PRD, métriques, roadmap, décisions, rétrospective)
├── research/    # journal d'usage et notes de recherche
├── src/         # code de l'application
└── README.md
```

## Stack technique

- **Interface** : React, TypeScript, TanStack Start, Tailwind CSS
- **Carte** : Leaflet et OpenStreetMap
- **Outils** : Vite, Vitest, npm
- **Adresses, temps de marche et chemins** : Geoapify (offre gratuite)
- **Hébergement** : Vercel (offre gratuite), accès protégé par mot de passe

## Lancer le projet

Il faut [Node.js](https://nodejs.org), npm et une clé gratuite [Geoapify](https://www.geoapify.com), à écrire dans un fichier `.env` à la racine (jamais publié) :

```
GEOAPIFY_API_KEY=votre_cle
```

Ensuite :

```sh
npm install
npm run dev
```

Puis ouvrir http://localhost:8080. Pour lancer les tests : `npm test`.

L'application lit mes adresses dans `data/mapstr.geojson`, un fichier personnel absent du dépôt. Sans lui, elle affiche huit lieux inventés. Le départ et l'arrivée peuvent être n'importe quelle adresse en Europe. Les temps de marche et les chemins sont réels : ils sont calculés pour les 40 lieux les plus proches du trajet, ou les 40 plus proches avec les tags choisis.

## Mettre en ligne

L'application est hébergée sur Vercel : [simple-detour.vercel.app](https://simple-detour.vercel.app). Trois variables d'environnement sont à régler, jamais publiées dans le dépôt :

| Variable | Contenu |
|---|---|
| `GEOAPIFY_API_KEY` | La clé Geoapify |
| `MOT_DE_PASSE` | Le mot de passe d'accès, 16 caractères minimum. Sans lui, l'application reste fermée. |
| `LIEUX_MAPSTR` | Le contenu de `data/lieux-en-ligne.txt`, créé par `npm run preparer-lieux` |

## Auteur

Projet réalisé par moi-même dans le cadre de ma recherche de poste de Product Manager.
[LinkedIn](https://www.linkedin.com/in/helena-badaoui/)
