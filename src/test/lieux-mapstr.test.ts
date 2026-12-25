import { describe, expect, it } from "vitest";
import { estEnEurope, lireExportMapstr } from "@/lib/lieux-mapstr";

const lieu = (name: string, coordinates: number[]) => ({
  geometry: { type: "Point", coordinates },
  properties: {
    name,
    address: "1 rue Exemple ",
    userComment: "privé",
    tags: [{ name: "Café", color: "#000" }],
  },
});

describe("export Mapstr", () => {
  it("remet les coordonnées dans l'ordre et laisse les commentaires de côté", () => {
    expect(lireExportMapstr({ features: [lieu("Paris ", [2.35, 48.85])] })).toEqual([
      {
        id: "mapstr-0",
        nom: "Paris",
        adresse: "1 rue Exemple",
        tags: ["Café"],
        position: [48.85, 2.35],
      },
    ]);
  });

  it.each([
    ["Paris", 48.85, 2.35, true],
    ["Londres", 51.5, -0.12, true],
    ["Palerme", 38.12, 13.36, true],
    ["Agrigente", 37.31, 13.58, true],
    ["Séville", 37.39, -5.99, true],
    ["Tunis", 36.8, 10.18, false],
    ["Beyrouth", 33.89, 35.5, false],
    ["Amchit", 34.15, 35.65, false],
    ["Taipei", 25.03, 121.56, false],
    ["New York", 40.71, -74, false],
  ])("situe %s", (_ville, latitude, longitude, attendu) => {
    expect(estEnEurope([latitude, longitude])).toBe(attendu);
  });
});
