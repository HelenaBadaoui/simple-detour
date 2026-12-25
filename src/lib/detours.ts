import { ADRESSES, TRAJET, type Adresse, type Lieu, type Point } from "@/data/trajet";
import type { LieuEnregistre } from "@/lib/lieux-mapstr";

/** Minuscules, sans accents ni espaces superflus, pour comparer ce qui est saisi. */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function trouverAdresse(texte: string): Adresse | undefined {
  const cherche = normaliser(texte);
  if (!cherche) return undefined;
  return ADRESSES.find((adresse) => normaliser(adresse.nom) === cherche);
}

export function suggererAdresses(texte: string): Adresse[] {
  const cherche = normaliser(texte);
  if (!cherche) return ADRESSES;
  return ADRESSES.filter((adresse) => {
    const nom = normaliser(adresse.nom);
    return nom !== cherche && (nom.includes(cherche) || normaliser(adresse.precision).includes(cherche));
  });
}

export type Recherche =
  | { ok: true; depart: Adresse; arrivee: Adresse; inverse: boolean }
  | { ok: false; message: string };

export function resoudreRecherche(departTexte: string, arriveeTexte: string): Recherche {
  const depart = trouverAdresse(departTexte);
  const arrivee = trouverAdresse(arriveeTexte);
  if (!depart || !arrivee) {
    return { ok: false, message: "Choisissez un départ et une arrivée parmi les suggestions." };
  }
  if (depart.id === arrivee.id) {
    return { ok: false, message: "Le départ et l'arrivée sont identiques." };
  }
  const direct = depart.id === TRAJET.departId && arrivee.id === TRAJET.arriveeId;
  const inverse = depart.id === TRAJET.arriveeId && arrivee.id === TRAJET.departId;
  if (!direct && !inverse) {
    return {
      ok: false,
      message: "Ce prototype ne connaît que le trajet République → Jardin du Luxembourg.",
    };
  }
  return { ok: true, depart, arrivee, inverse };
}

/** Au-delà, un lieu n'est plus « en chemin » et n'est pas affiché. */
export const DETOUR_MAX_MIN = 15;

/** Distance à vol d'oiseau, en mètres. */
function distance([latA, lonA]: Point, [latB, lonB]: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((latB - latA) * rad) / 2) ** 2 +
    Math.cos(latA * rad) * Math.cos(latB * rad) * Math.sin(((lonB - lonA) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/**
 * Estimation provisoire, à vol d'oiseau, au rythme du trajet direct (sa durée rapportée à sa
 * distance). À remplacer par les temps de marche d'une API d'itinéraires.
 */
export function estimerDetours(lieux: LieuEnregistre[]): Lieu[] {
  const depart = TRAJET.trace[0];
  const arrivee = TRAJET.trace[TRAJET.trace.length - 1];
  if (!depart || !arrivee) return [];
  const direct = distance(depart, arrivee);
  return lieux.flatMap((lieu) => {
    const ajout = distance(depart, lieu.position) + distance(lieu.position, arrivee) - direct;
    const detourMin = Math.round((ajout / direct) * TRAJET.dureeMin);
    if (detourMin > DETOUR_MAX_MIN) return [];
    return [{ ...lieu, detourMin, trace: [depart, lieu.position, arrivee] }];
  });
}

/** Tous les tags présents, du plus utilisé au moins utilisé. */
export function listerTags(lieux: { tags: string[] }[]): string[] {
  const nombres = new Map<string, number>();
  for (const tag of lieux.flatMap((lieu) => lieu.tags)) {
    nombres.set(tag, (nombres.get(tag) ?? 0) + 1);
  }
  return [...nombres].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "fr")).map(([tag]) => tag);
}

/** Lit les tags choisis depuis l'adresse de la page (« Café,Boutique »). */
export function lireTags(param: string | undefined, connus: string[]): string[] {
  if (!param) return [];
  const demandes = param.split(",");
  return connus.filter((tag) => demandes.includes(tag));
}

/**
 * Lieux à afficher : ceux qui portent tous les tags choisis (tous les lieux si aucun tag),
 * toujours du plus petit au plus grand détour.
 */
export function lieuxPourFiltre(lieux: Lieu[], tags: string[]): Lieu[] {
  return lieux
    .filter((lieu) => tags.every((tag) => lieu.tags.includes(tag)))
    .sort((a, b) => a.detourMin - b.detourMin);
}
