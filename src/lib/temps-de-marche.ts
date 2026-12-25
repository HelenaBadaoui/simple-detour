import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Point } from "@/data/trajet";
import { appelerGeoapify, type Echec } from "@/lib/geoapify";

const point = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);

/** Nombre de lieux dont on demande le temps de marche à la fois. */
export const LIEUX_MAX = 40;

const reponseMatrice = z.object({
  sources_to_targets: z.array(z.array(z.object({ time: z.number().nullish() }))),
});

const reponseChemin = z.object({
  features: z
    .array(
      z.object({
        geometry: z.object({
          coordinates: z.array(z.array(z.tuple([z.number(), z.number()]).rest(z.number()))),
        }),
      }),
    )
    .min(1),
});

/** Secondes de marche déjà obtenues (null : pas de chemin), pour ne pas les redemander. */
const memoire = new Map<string, number | null>();
const MEMOIRE_MAX = 20_000;

const cleDe = (de: Point, a: Point) => `${de.join(",")}>${a.join(",")}`;
const versGeoapify = ([latitude, longitude]: Point) => ({ location: [longitude, latitude] });

/** Complète la mémoire avec les temps manquants, d'un point vers plusieurs ou l'inverse. */
async function completer(sources: Point[], cibles: Point[]): Promise<Echec | null> {
  if (sources.length === 0 || cibles.length === 0) return null;
  const reponse = await appelerGeoapify(
    "routematrix",
    {},
    {
      mode: "walk",
      sources: sources.map(versGeoapify),
      targets: cibles.map(versGeoapify),
    },
  );
  if (!reponse.ok) return reponse;
  const matrice = reponseMatrice.safeParse(reponse.contenu);
  if (!matrice.success) return { ok: false, message: "Réponse inattendue de Geoapify." };
  if (memoire.size > MEMOIRE_MAX) memoire.clear();
  sources.forEach((source, i) =>
    cibles.forEach((cible, j) => {
      memoire.set(cleDe(source, cible), matrice.data.sources_to_targets[i]?.[j]?.time ?? null);
    }),
  );
  return null;
}

export type Temps =
  | {
      ok: true;
      /** Secondes de marche du trajet direct. */
      direct: number;
      /** Secondes départ → lieu → arrivée, dans l'ordre demandé. Null : pas de chemin. */
      parLieu: (number | null)[];
    }
  | Echec;

export const calculerTemps = createServerFn({ method: "POST" })
  .validator(z.object({ depart: point, arrivee: point, lieux: z.array(point).max(LIEUX_MAX) }))
  .handler(async ({ data: { depart, arrivee, lieux } }): Promise<Temps> => {
    const echecs = await Promise.all([
      completer(
        [depart],
        [arrivee, ...lieux].filter((a) => !memoire.has(cleDe(depart, a))),
      ),
      completer(
        lieux.filter((de) => !memoire.has(cleDe(de, arrivee))),
        [arrivee],
      ),
    ]);
    const echec = echecs.find((resultat) => resultat !== null);
    if (echec) return echec;

    const direct = memoire.get(cleDe(depart, arrivee));
    if (direct == null)
      return { ok: false, message: "Aucun chemin à pied entre ces deux adresses." };
    return {
      ok: true,
      direct,
      parLieu: lieux.map((lieu) => {
        const aller = memoire.get(cleDe(depart, lieu));
        const suite = memoire.get(cleDe(lieu, arrivee));
        return aller == null || suite == null ? null : aller + suite;
      }),
    };
  });

/** Assemble les tronçons de Geoapify en une seule ligne, dans l'ordre attendu par la carte. */
export function lireChemin(contenu: unknown): Point[] {
  const troncons = reponseChemin.parse(contenu).features[0]?.geometry.coordinates ?? [];
  return troncons.flat().map(([longitude, latitude]): Point => [latitude, longitude]);
}

/** Chemin à pied qui suit les rues et passe par tous les points, dans l'ordre. */
export const tracerChemin = createServerFn({ method: "POST" })
  .validator(z.object({ points: z.array(point).min(2).max(3) }))
  .handler(async ({ data }): Promise<{ ok: true; trace: Point[] } | Echec> => {
    const reponse = await appelerGeoapify("routing", {
      waypoints: data.points.map((p) => p.join(",")).join("|"),
      mode: "walk",
    });
    if (!reponse.ok) return reponse;
    try {
      return { ok: true, trace: lireChemin(reponse.contenu) };
    } catch {
      return { ok: false, message: "Réponse inattendue de Geoapify." };
    }
  });
