// Données d'exemple : le trajet proposé à l'ouverture, et des lieux inventés utilisés quand
// data/mapstr.geojson est absent.

import type { Adresse } from "@/lib/detours";
import type { LieuEnregistre } from "@/lib/lieux-mapstr";

export type Point = [latitude: number, longitude: number];

export const EXEMPLE: { depart: Adresse; arrivee: Adresse } = {
  depart: {
    id: "republique",
    nom: "République",
    precision: "Place de la République, Paris 3e",
    position: [48.8674, 2.3636],
  },
  arrivee: {
    id: "luxembourg",
    nom: "Jardin du Luxembourg",
    precision: "Rue de Médicis, Paris 6e",
    position: [48.8462, 2.3371],
  },
};

export const LIEUX: LieuEnregistre[] = [
  {
    id: "atelier-pivoine",
    nom: "Atelier Pivoine",
    adresse: "Arts-et-Métiers",
    tags: ["Boutique"],
    position: [48.8627, 2.352],
  },
  {
    id: "cafe-lumen",
    nom: "Café Lumen",
    adresse: "Haut-Marais",
    tags: ["Café"],
    position: [48.8618, 2.3584],
  },
  {
    id: "table-anselme",
    nom: "La Table d'Anselme",
    adresse: "Saint-Germain-des-Prés",
    tags: ["Restaurant"],
    position: [48.8535, 2.334],
  },
  {
    id: "heures-lentes",
    nom: "Les Heures Lentes",
    adresse: "Saint-Merri",
    tags: ["Boutique", "Café"],
    position: [48.8586, 2.3508],
  },
  {
    id: "maison-celadon",
    nom: "Maison Céladon",
    adresse: "Montorgueil",
    tags: ["Boutique"],
    position: [48.8643, 2.3466],
  },
  {
    id: "chez-odile",
    nom: "Chez Odile",
    adresse: "Marais",
    tags: ["Restaurant"],
    position: [48.8594, 2.3612],
  },
  {
    id: "torrefaction-maubert",
    nom: "Torréfaction Maubert",
    adresse: "Maubert",
    tags: ["Café", "Boutique"],
    position: [48.8497, 2.3487],
  },
  {
    id: "comptoir-des-quais",
    nom: "Le Comptoir des Quais",
    adresse: "Île Saint-Louis",
    tags: ["Restaurant", "Café"],
    position: [48.8522, 2.3562],
  },
];
