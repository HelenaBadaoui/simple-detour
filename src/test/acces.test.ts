import { describe, expect, it } from "vitest";
import { controlerAcces } from "@/lib/acces";

const MOT = "phrase-de-test-assez-longue";
const visiter = (cookie = "", chemin = "/") =>
  new Request(`https://exemple.test${chemin}`, { headers: { cookie } });
const essayer = (mot: string) =>
  new Request("https://exemple.test/connexion", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "mot-de-passe": mot }).toString(),
  });

describe("mot de passe", () => {
  it("bloque sans cookie, ou avec un faux cookie, sur toutes les pages", async () => {
    expect((await controlerAcces(visiter(), MOT))?.status).toBe(401);
    expect((await controlerAcces(visiter("", "/_serverFn/x"), MOT))?.status).toBe(401);
    expect((await controlerAcces(visiter(`__Host-acces=${"0".repeat(64)}`), MOT))?.status).toBe(
      401,
    );
  });

  it("reste fermé si le mot de passe manque ou est trop court", async () => {
    expect((await controlerAcces(visiter(), undefined))?.status).toBe(503);
    expect((await controlerAcces(essayer("court"), "court"))?.status).toBe(503);
  });

  it("refuse un mauvais mot de passe", async () => {
    const reponse = await controlerAcces(essayer("mauvais"), MOT);
    expect(reponse?.status).toBe(401);
    expect(reponse?.headers.get("set-cookie")).toBeNull();
  });

  it("ouvre avec le bon, et le cookie ne vaut plus rien si le mot de passe change", async () => {
    const reponse = await controlerAcces(essayer(MOT), MOT);
    expect(reponse?.status).toBe(303);
    const cookie = reponse?.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/);
    expect(cookie).not.toContain(MOT);
    const jeton = cookie.split(";")[0] ?? "";
    expect(await controlerAcces(visiter(jeton), MOT)).toBeNull();
    expect((await controlerAcces(visiter(jeton), `${MOT}-change`))?.status).toBe(401);
  });
});
