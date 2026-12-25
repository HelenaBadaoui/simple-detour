// Appels à Geoapify. À n'utiliser que dans une fonction serveur : la clé ne doit jamais
// arriver dans le navigateur.

export type Echec = { ok: false; message: string };

export async function appelerGeoapify(
  chemin: string,
  parametres: Record<string, string>,
  corps?: unknown,
): Promise<{ ok: true; contenu: unknown } | Echec> {
  const cle = process.env["GEOAPIFY_API_KEY"]?.trim();
  if (!cle) return { ok: false, message: "Clé GEOAPIFY_API_KEY absente du fichier .env." };

  const adresse = `https://api.geoapify.com/v1/${chemin}?${new URLSearchParams({ ...parametres, apiKey: cle })}`;
  try {
    const reponse = await fetch(adresse, {
      signal: AbortSignal.timeout(15_000),
      ...(corps !== undefined && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corps),
      }),
    });
    if (reponse.ok) return { ok: true, contenu: await reponse.json() };
    // Ne pas journaliser l'adresse appelée : elle contient la clé.
    console.error(`Geoapify (${chemin}) a répondu ${reponse.status}`);
    if (reponse.status === 401) return { ok: false, message: "La clé Geoapify est refusée." };
    if (reponse.status === 429) {
      return { ok: false, message: "Limite de Geoapify atteinte, réessayez plus tard." };
    }
  } catch (erreur) {
    console.error(`Geoapify (${chemin}) :`, erreur instanceof Error ? erreur.name : "échec");
  }
  return { ok: false, message: "Geoapify ne répond pas." };
}
