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
- Lovable sert au prototype avec de fausses données ; le vrai produit se construit dans `src/`, un morceau à la fois.
