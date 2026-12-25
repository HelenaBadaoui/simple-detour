import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Adresse } from "@/lib/detours";
import { appelerGeoapify, type Echec } from "@/lib/geoapify";
import { estEnEurope } from "@/lib/lieux-mapstr";

export type Suggestions = { ok: true; adresses: Adresse[] } | Echec;

const reponseGeoapify = z.object({
  results: z.array(
    z.object({
      place_id: z.string(),
      address_line1: z.string(),
      address_line2: z.string().default(""),
      lat: z.number(),
      lon: z.number(),
    }),
  ),
});

/** Traduit la réponse de Geoapify, sans doublon ni adresse hors d'Europe. */
export function lireSuggestions(contenu: unknown): Adresse[] {
  const vues = new Set<string>();
  return reponseGeoapify.parse(contenu).results.flatMap((resultat): Adresse[] => {
    const libelle = `${resultat.address_line1}|${resultat.address_line2}`;
    if (vues.has(libelle) || !estEnEurope([resultat.lat, resultat.lon])) return [];
    vues.add(libelle);
    return [
      {
        id: resultat.place_id,
        nom: resultat.address_line1,
        precision: resultat.address_line2,
        position: [resultat.lat, resultat.lon],
      },
    ];
  });
}

/** Interroge Geoapify depuis le serveur : la clé n'arrive jamais dans le navigateur. */
export const chercherAdresses = createServerFn({ method: "POST" })
  .validator(z.object({ texte: z.string().trim().min(3).max(200) }))
  .handler(async ({ data }): Promise<Suggestions> => {
    const reponse = await appelerGeoapify("geocode/autocomplete", {
      text: data.texte,
      lang: "fr",
      limit: "5",
      format: "json",
      filter: "rect:-25,34,45,72",
      bias: "proximity:2.35,48.85",
    });
    if (!reponse.ok) return reponse;
    try {
      return { ok: true, adresses: lireSuggestions(reponse.contenu) };
    } catch {
      return { ok: false, message: "Réponse inattendue de Geoapify." };
    }
  });
