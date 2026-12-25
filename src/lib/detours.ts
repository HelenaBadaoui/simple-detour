import { ADRESSES, TAGS, TRAJET, type Adresse, type Lieu, type TagId } from "@/data/trajet";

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

/** Lit les tags choisis depuis l'adresse de la page (« cafe,boutique »). */
export function lireTags(param: string | undefined): TagId[] {
  if (!param) return [];
  const demandes = param.split(",");
  return TAGS.map((tag) => tag.id).filter((id) => demandes.includes(id));
}

/**
 * Lieux à afficher : ceux qui portent tous les tags choisis (tous les lieux si aucun tag),
 * toujours du plus petit au plus grand détour.
 */
export function lieuxPourFiltre(lieux: Lieu[], tags: TagId[]): Lieu[] {
  return lieux
    .filter((lieu) => tags.length === 0 || tags.every((tag) => lieu.tags.includes(tag)))
    .sort((a, b) => a.detourMin - b.detourMin);
}
