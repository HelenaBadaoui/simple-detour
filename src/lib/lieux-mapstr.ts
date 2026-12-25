import { z } from "zod";

import type { Point } from "@/data/trajet";

/** Un lieu enregistré, avant tout calcul de détour. */
export type LieuEnregistre = {
  id: string;
  nom: string;
  adresse: string;
  tags: string[];
  position: Point;
};

// Seuls ces champs sont lus : les commentaires personnels de l'export sont laissés de côté.
const exportMapstr = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]).rest(z.number()) }),
      properties: z.object({
        name: z.string(),
        address: z.string(),
        tags: z.array(z.object({ name: z.string() })),
      }),
    }),
  ),
});

/** Zone approximative, sur les coordonnées : les adresses sont écrites en plusieurs langues. */
export function estEnEurope([latitude, longitude]: Point): boolean {
  const dansLeCadre = latitude >= 34 && latitude <= 72 && longitude >= -25 && longitude <= 45;
  const procheOrient = latitude < 37 && longitude > 34.9;
  const espagneDuSud = latitude >= 36 && longitude < 0;
  const maghreb = latitude < 37.6 && longitude < 11.5 && !espagneDuSud;
  return dansLeCadre && !procheOrient && !maghreb;
}

/** Transforme l'export GeoJSON de Mapstr en lieux, en ne gardant que l'Europe. */
export function lireExportMapstr(contenu: unknown): LieuEnregistre[] {
  return exportMapstr
    .parse(contenu)
    .features.map(({ geometry, properties }, index) => {
      // GeoJSON écrit [longitude, latitude], la carte attend l'inverse.
      const [longitude, latitude] = geometry.coordinates;
      return {
        id: `mapstr-${index}`,
        nom: properties.name.trim(),
        adresse: properties.address.trim(),
        tags: properties.tags.map((tag) => tag.name),
        position: [latitude, longitude] as Point,
      };
    })
    .filter((lieu) => estEnEurope(lieu.position));
}

const lieuxPrepares = z.array(
  z.object({
    id: z.string(),
    nom: z.string(),
    adresse: z.string(),
    tags: z.array(z.string()),
    position: z.tuple([z.number(), z.number()]),
  }),
);

/** Relit les lieux préparés par scripts/preparer-lieux.ts pour la mise en ligne. */
export function lireLieuxPrepares(contenu: unknown): LieuEnregistre[] {
  return lieuxPrepares.parse(contenu);
}
