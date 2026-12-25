// Données fictives du prototype : tout ce qui est affiché vient de ce fichier.

export type Point = [latitude: number, longitude: number];

export type TagId = "cafe" | "restaurant" | "boutique";

export const TAGS: { id: TagId; nom: string }[] = [
  { id: "cafe", nom: "Café" },
  { id: "restaurant", nom: "Restaurant" },
  { id: "boutique", nom: "Boutique" },
];

export type Adresse = { id: string; nom: string; precision: string };

/** Adresses proposées pendant la saisie. Seules les deux premières ont un trajet. */
export const ADRESSES: Adresse[] = [
  { id: "republique", nom: "République", precision: "Place de la République, Paris 3e" },
  { id: "luxembourg", nom: "Jardin du Luxembourg", precision: "Rue de Médicis, Paris 6e" },
  { id: "bastille", nom: "Bastille", precision: "Place de la Bastille, Paris 11e" },
  { id: "chatelet", nom: "Châtelet", precision: "Place du Châtelet, Paris 1er" },
  { id: "pantheon", nom: "Panthéon", precision: "Place du Panthéon, Paris 5e" },
  { id: "palais-royal", nom: "Palais-Royal", precision: "Place Colette, Paris 1er" },
];

/** Tracé simplifié du trajet direct, de République au Jardin du Luxembourg. */
const TRACE_DIRECT: Point[] = [
  [48.8674, 2.3636], // 0 · République
  [48.8641, 2.3597], // 1 · rue du Temple
  [48.8606, 2.3558], // 2 · Marais
  [48.8573, 2.3525], // 3 · Hôtel de Ville
  [48.8553, 2.3478], // 4 · île de la Cité
  [48.8534, 2.3443], // 5 · place Saint-Michel
  [48.8499, 2.3421], // 6 · boulevard Saint-Michel
  [48.8477, 2.3404], // 7 · rue Soufflot
  [48.8462, 2.3371], // 8 · Jardin du Luxembourg
];

export const TRAJET = {
  departId: "republique",
  arriveeId: "luxembourg",
  dureeMin: 42,
  trace: TRACE_DIRECT,
};

export type Lieu = {
  id: string;
  nom: string;
  quartier: string;
  tags: TagId[];
  position: Point;
  /** Minutes ajoutées au trajet direct. */
  detourMin: number;
  /** Tracé simplifié départ → lieu → arrivée. */
  trace: Point[];
};

/** Quitte le trajet direct après le point `quitte`, passe par `via`, le rejoint au point `rejoint`. */
function tracePar(quitte: number, via: Point[], rejoint: number): Point[] {
  return [...TRACE_DIRECT.slice(0, quitte + 1), ...via, ...TRACE_DIRECT.slice(rejoint)];
}

export const LIEUX: Lieu[] = [
  {
    id: "atelier-pivoine",
    nom: "Atelier Pivoine",
    quartier: "Arts-et-Métiers",
    tags: ["boutique"],
    position: [48.8627, 2.352],
    detourMin: 5,
    trace: tracePar(1, [[48.8636, 2.3556], [48.8627, 2.352], [48.86, 2.3518]], 3),
  },
  {
    id: "cafe-lumen",
    nom: "Café Lumen",
    quartier: "Haut-Marais",
    tags: ["cafe"],
    position: [48.8618, 2.3584],
    detourMin: 1,
    trace: tracePar(1, [[48.8618, 2.3584]], 2),
  },
  {
    id: "table-anselme",
    nom: "La Table d'Anselme",
    quartier: "Saint-Germain-des-Prés",
    tags: ["restaurant"],
    position: [48.8535, 2.334],
    detourMin: 12,
    trace: tracePar(5, [[48.8537, 2.339], [48.8535, 2.334], [48.8502, 2.3352]], 8),
  },
  {
    id: "heures-lentes",
    nom: "Les Heures Lentes",
    quartier: "Saint-Merri",
    tags: ["boutique", "cafe"],
    position: [48.8586, 2.3508],
    detourMin: 2,
    trace: tracePar(2, [[48.8586, 2.3508]], 4),
  },
  {
    id: "maison-celadon",
    nom: "Maison Céladon",
    quartier: "Montorgueil",
    tags: ["boutique"],
    position: [48.8643, 2.3466],
    detourMin: 15,
    trace: tracePar(
      1,
      [[48.8646, 2.3532], [48.8643, 2.3466], [48.8603, 2.3462], [48.8571, 2.3455]],
      5,
    ),
  },
  {
    id: "chez-odile",
    nom: "Chez Odile",
    quartier: "Marais",
    tags: ["restaurant"],
    position: [48.8594, 2.3612],
    detourMin: 4,
    trace: tracePar(1, [[48.862, 2.3611], [48.8594, 2.3612], [48.8578, 2.357]], 3),
  },
  {
    id: "torrefaction-maubert",
    nom: "Torréfaction Maubert",
    quartier: "Maubert",
    tags: ["cafe", "boutique"],
    position: [48.8497, 2.3487],
    detourMin: 9,
    trace: tracePar(4, [[48.8527, 2.3492], [48.8497, 2.3487], [48.8483, 2.3445]], 7),
  },
  {
    id: "comptoir-des-quais",
    nom: "Le Comptoir des Quais",
    quartier: "Île Saint-Louis",
    tags: ["restaurant", "cafe"],
    position: [48.8522, 2.3562],
    detourMin: 7,
    trace: tracePar(3, [[48.8546, 2.3553], [48.8522, 2.3562], [48.851, 2.3498]], 6),
  },
];
