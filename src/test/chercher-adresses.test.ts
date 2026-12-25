import { expect, it } from "vitest";
import { lireSuggestions } from "@/lib/chercher-adresses";

const resultat = (place_id: string, address_line1: string, lat: number, lon: number) => ({
  place_id,
  address_line1,
  address_line2: "Ville",
  lat,
  lon,
});

it("traduit les suggestions, sans doublon ni adresse hors d'Europe", () => {
  const adresses = lireSuggestions({
    results: [
      resultat("a", "Gare de Lyon", 48.84, 2.37),
      resultat("b", "Gare de Lyon", 48.85, 2.37),
      resultat("c", "Tunis", 36.8, 10.18),
    ],
  });
  expect(adresses).toEqual([
    { id: "a", nom: "Gare de Lyon", precision: "Ville", position: [48.84, 2.37] },
  ]);
});
