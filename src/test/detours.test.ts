import { describe, expect, it } from "vitest";
import { LIEUX } from "@/data/trajet";
import {
  DETOUR_MAX_MIN,
  estimerDetours,
  lieuxPourFiltre,
  lireTags,
  listerTags,
  resoudreRecherche,
} from "@/lib/detours";

describe("liste des lieux", () => {
  it("trie du plus petit au plus grand détour", () => {
    const minutes = lieuxPourFiltre(LIEUX, []).map((lieu) => lieu.detourMin);
    expect(minutes).toEqual([1, 2, 4, 5, 7, 9, 12, 15]);
  });

  it("ne garde que les lieux qui ont tous les tags choisis, dans le même ordre", () => {
    const lieux = lieuxPourFiltre(LIEUX, ["Café", "Boutique"]);
    expect(lieux.map((lieu) => lieu.detourMin)).toEqual([2, 9]);
  });

  it("ne renvoie aucun lieu quand aucun ne porte tous les tags", () => {
    expect(lieuxPourFiltre(LIEUX, ["Restaurant", "Boutique"])).toEqual([]);
  });
});

describe("recherche", () => {
  it("accepte le trajet du prototype dans les deux sens", () => {
    expect(resoudreRecherche("république", "Jardin du Luxembourg")).toMatchObject({ ok: true, inverse: false });
    expect(resoudreRecherche("Jardin du Luxembourg", "Republique")).toMatchObject({ ok: true, inverse: true });
  });

  it("refuse un trajet inconnu", () => {
    expect(resoudreRecherche("Bastille", "Panthéon").ok).toBe(false);
  });
});

describe("tags", () => {
  it("les classe du plus utilisé au moins utilisé", () => {
    expect(listerTags([{ tags: ["Bar"] }, { tags: ["Café", "Bar"] }])).toEqual(["Bar", "Café"]);
  });

  it("ignore dans l'adresse de la page les tags inconnus", () => {
    expect(lireTags("Street food,inconnu", ["Café", "Street food"])).toEqual(["Street food"]);
  });
});

describe("estimation des détours", () => {
  const lieu = (nom: string, position: [number, number]) => ({ id: nom, nom, adresse: "", tags: [], position });

  it("compte 0 minute sur le départ, plus en s'écartant, et écarte les lieux trop loin", () => {
    const resultat = estimerDetours([
      lieu("départ", [48.8674, 2.3636]),
      lieu("à côté", [48.8535, 2.334]),
      lieu("Lyon", [45.76, 4.83]),
    ]);
    expect(resultat.map(({ nom }) => nom)).toEqual(["départ", "à côté"]);
    expect(resultat[0]?.detourMin).toBe(0);
    expect(resultat[1]?.detourMin).toBeGreaterThan(0);
    expect(resultat[1]?.detourMin).toBeLessThanOrEqual(DETOUR_MAX_MIN);
  });
});
