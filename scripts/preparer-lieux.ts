// Prépare la valeur de LIEUX_MAPSTR à coller dans l'hébergeur : lieux d'Europe, sans les
// commentaires, compressés. Le résultat reste dans data/, jamais publié sur GitHub.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { lireExportMapstr } from "../src/lib/lieux-mapstr.ts";

const SORTIE = "data/lieux-en-ligne.txt";
const lieux = lireExportMapstr(JSON.parse(readFileSync("data/mapstr.geojson", "utf-8")));
const valeur = gzipSync(JSON.stringify(lieux), { level: 9 }).toString("base64");
writeFileSync(SORTIE, valeur);
console.log(
  `${lieux.length} lieux écrits dans ${SORTIE} (${(valeur.length / 1024).toFixed(1)} Ko).`,
);
