import { createServerFn } from "@tanstack/react-start";

import { lireExportMapstr, lireLieuxPrepares, type LieuEnregistre } from "@/lib/lieux-mapstr";

/**
 * En ligne, lit les lieux dans la variable secrète LIEUX_MAPSTR ; sur l'ordinateur, dans
 * l'export personnel. Ne jamais importer l'export directement : il serait copié dans
 * l'application construite, donc publié avec elle. Renvoie null si aucun des deux n'existe.
 */
export const chargerLieux = createServerFn({ method: "GET" }).handler(
  async (): Promise<LieuEnregistre[] | null> => {
    const prepares = process.env["LIEUX_MAPSTR"]?.trim();
    if (prepares) {
      const { gunzipSync } = await import("node:zlib");
      return lireLieuxPrepares(
        JSON.parse(gunzipSync(Buffer.from(prepares, "base64")).toString("utf-8")),
      );
    }
    const { readFile } = await import("node:fs/promises");
    let texte: string;
    try {
      texte = await readFile("data/mapstr.geojson", "utf-8");
    } catch (erreur) {
      if ((erreur as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw erreur;
    }
    return lireExportMapstr(JSON.parse(texte));
  },
);
