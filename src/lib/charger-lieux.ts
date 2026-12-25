import { createServerFn } from "@tanstack/react-start";

import { lireExportMapstr, type LieuEnregistre } from "@/lib/lieux-mapstr";

/**
 * Lit l'export personnel sur le disque au moment de la demande. Ne jamais l'importer
 * directement : il serait copié dans l'application construite, donc publié avec elle.
 * Renvoie null si le fichier n'existe pas.
 */
export const chargerLieux = createServerFn({ method: "GET" }).handler(
  async (): Promise<LieuEnregistre[] | null> => {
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
