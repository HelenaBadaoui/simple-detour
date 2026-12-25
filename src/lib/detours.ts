import type { Point } from "@/data/trajet";
import type { LieuEnregistre } from "@/lib/lieux-mapstr";

export type Adresse = { id: string; nom: string; precision: string; position: Point };

export type Trajet = { depart: Adresse; arrivee: Adresse };

export type Lieu = LieuEnregistre & {
  /** Minutes de marche ajoutées au trajet direct. */
  detourMin: number;
  /** Minutes de marche départ → lieu → arrivée. */
  totalMin: number;
};

export type Recherche = ({ ok: true } & Trajet) | { ok: false; message: string };

export function resoudreRecherche(depart: Adresse | null, arrivee: Adresse | null): Recherche {
  if (!depart || !arrivee) {
    return { ok: false, message: "Choisissez un départ et une arrivée parmi les suggestions." };
  }
  if (distance(depart.position, arrivee.position) < 1) {
    return { ok: false, message: "Le départ et l'arrivée sont identiques." };
  }
  return { ok: true, depart, arrivee };
}

/** Au-delà, un lieu n'est plus « en chemin » et n'est pas affiché. */
export const DETOUR_MAX_MIN = 15;

/**
 * Minutes de marche par kilomètre à vol d'oiseau, pour la présélection seulement. Calé sur un
 * temps réel de Geoapify : République → Jardin du Luxembourg, 55 min pour 3,05 km.
 */
const MINUTES_PAR_KM = 18;

/** Distance à vol d'oiseau, en mètres. */
function distance([latA, lonA]: Point, [latB, lonB]: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((latB - latA) * rad) / 2) ** 2 +
    Math.cos(latA * rad) * Math.cos(latB * rad) * Math.sin(((lonB - lonA) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/**
 * Lieux assez proches du trajet pour mériter un vrai calcul, du plus proche au plus éloigné.
 * Tri à vol d'oiseau : il choisit quoi demander à Geoapify, ses minutes ne sont pas affichées.
 */
export function preselectionner(lieux: LieuEnregistre[], trajet: Trajet): LieuEnregistre[] {
  const depart = trajet.depart.position;
  const arrivee = trajet.arrivee.position;
  const direct = distance(depart, arrivee);
  return lieux
    .map((lieu) => ({
      lieu,
      ajout: distance(depart, lieu.position) + distance(lieu.position, arrivee) - direct,
    }))
    .filter(({ ajout }) => (ajout / 1000) * MINUTES_PAR_KM <= DETOUR_MAX_MIN)
    .sort((a, b) => a.ajout - b.ajout)
    .map(({ lieu }) => lieu);
}

/**
 * Lieux à afficher d'après les vrais temps de marche (en secondes, dans l'ordre des lieux),
 * du plus petit au plus grand détour.
 */
export function classerParDetour(
  lieux: LieuEnregistre[],
  temps: { direct: number; parLieu: (number | null)[] },
): Lieu[] {
  const directMin = Math.round(temps.direct / 60);
  return lieux
    .flatMap((lieu, index) => {
      const total = temps.parLieu[index];
      return total == null ? [] : [{ lieu, detour: Math.max(0, total - temps.direct) }];
    })
    .sort((a, b) => a.detour - b.detour)
    .map(({ lieu, detour }) => {
      const detourMin = Math.round(detour / 60);
      return { ...lieu, detourMin, totalMin: directMin + detourMin };
    })
    .filter(({ detourMin }) => detourMin <= DETOUR_MAX_MIN);
}

/** Tous les tags présents, du plus utilisé au moins utilisé. */
export function listerTags(lieux: { tags: string[] }[]): string[] {
  const nombres = new Map<string, number>();
  for (const tag of lieux.flatMap((lieu) => lieu.tags)) {
    nombres.set(tag, (nombres.get(tag) ?? 0) + 1);
  }
  return [...nombres]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, "fr"))
    .map(([tag]) => tag);
}

/** Lit les tags choisis depuis l'adresse de la page (« Café,Boutique »). */
export function lireTags(param: string | undefined, connus: string[]): string[] {
  if (!param) return [];
  const demandes = param.split(",");
  return connus.filter((tag) => demandes.includes(tag));
}

/** Lieux qui portent tous les tags choisis (tous les lieux si aucun tag). */
export function filtrerParTags<T extends { tags: string[] }>(lieux: T[], tags: string[]): T[] {
  return lieux.filter((lieu) => tags.every((tag) => lieu.tags.includes(tag)));
}
