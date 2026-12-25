import { expect, it } from "vitest";
import { lireChemin } from "@/lib/temps-de-marche";

it("assemble les tronçons du chemin et remet les coordonnées dans l'ordre", () => {
  const contenu = {
    features: [
      {
        geometry: {
          type: "MultiLineString",
          coordinates: [
            [
              [2.36, 48.86],
              [2.35, 48.85],
            ],
            [[2.34, 48.84]],
          ],
        },
      },
    ],
  };
  expect(lireChemin(contenu)).toEqual([
    [48.86, 2.36],
    [48.85, 2.35],
    [48.84, 2.34],
  ]);
});
