import { renderPageAcces } from "@/lib/page-acces";

// Protège l'application en ligne par un mot de passe unique, lu dans MOT_DE_PASSE.

const COOKIE = "__Host-acces";
const SIX_MOIS = 60 * 60 * 24 * 180;
/** Sans limite d'essais côté serveur, seule la longueur empêche de deviner le mot de passe. */
export const LONGUEUR_MIN = 16;

async function signer(cle: string, message: string): Promise<string> {
  const encodeur = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    "raw",
    encodeur.encode(cle),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", secret, encodeur.encode(message));
  return Array.from(new Uint8Array(signature), (o) => o.toString(16).padStart(2, "0")).join("");
}

/** Compare deux signatures de même longueur sans s'arrêter à la première différence. */
function identiques(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let ecart = 0;
  for (let i = 0; i < a.length; i++) ecart |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return ecart === 0;
}

function lireCookie(requete: Request): string {
  const cookies = (requete.headers.get("cookie") ?? "").split(";").map((c) => c.trim());
  return cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? "";
}

function page(statut: number, message?: string): Response {
  return new Response(renderPageAcces(message), {
    status: statut,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Renvoie null si l'accès est autorisé, sinon la réponse à envoyer à la place de la page. */
export async function controlerAcces(
  requete: Request,
  motDePasse: string | undefined,
): Promise<Response | null> {
  // Mal réglée, l'application se ferme au lieu de s'ouvrir à tout le monde.
  if (!motDePasse || motDePasse.length < LONGUEUR_MIN) {
    return page(
      503,
      `Réglage à corriger : MOT_DE_PASSE doit avoir au moins ${LONGUEUR_MIN} caractères.`,
    );
  }
  const jeton = await signer(motDePasse, "acces-simple-detour");
  if (identiques(lireCookie(requete), jeton)) return null;

  const { pathname } = new URL(requete.url);
  if (requete.method !== "POST" || pathname !== "/connexion") return page(401);

  let essai: FormDataEntryValue | null = null;
  try {
    essai = (await requete.formData()).get("mot-de-passe");
  } catch {
    // Formulaire illisible : traité comme un mauvais mot de passe.
  }
  const juste =
    typeof essai === "string" &&
    identiques(await signer(motDePasse, essai), await signer(motDePasse, motDePasse));
  if (!juste) {
    await new Promise((fin) => setTimeout(fin, 1000));
    return page(401, "Mot de passe incorrect.");
  }
  return new Response(null, {
    status: 303,
    headers: {
      location: "/",
      "cache-control": "no-store",
      "set-cookie": `${COOKIE}=${jeton}; Path=/; Max-Age=${SIX_MOIS}; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}
