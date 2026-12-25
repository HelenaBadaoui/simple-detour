import { describe, expect, it } from "vitest";
import { LIEUX } from "@/data/trajet";
import { lieuxPourFiltre, resoudreRecherche } from "@/lib/detours";

describe("liste des lieux", () => {
  it("trie du plus petit au plus grand détour", () => {
    const minutes = lieuxPourFiltre(LIEUX, []).map((lieu) => lieu.detourMin);
    expect(minutes).toEqual([1, 2, 4, 5, 7, 9, 12, 15]);
  });

  it("ne garde que les lieux qui ont tous les tags choisis, dans le même ordre", () => {
    const lieux = lieuxPourFiltre(LIEUX, ["cafe", "boutique"]);
    expect(lieux.map((lieu) => lieu.detourMin)).toEqual([2, 9]);
  });

  it("ne renvoie aucun lieu quand aucun ne porte tous les tags", () => {
    expect(lieuxPourFiltre(LIEUX, ["restaurant", "boutique"])).toEqual([]);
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
