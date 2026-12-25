import { describe, expect, it } from "vitest";
import { EXEMPLE, LIEUX, type Point } from "@/data/trajet";
import {
  classerParDetour,
  filtrerParTags,
  lireTags,
  listerTags,
  preselectionner,
  resoudreRecherche,
} from "@/lib/detours";

const lieu = (nom: string, position: Point) => ({ id: nom, nom, adresse: "", tags: [], position });

describe("filtres", () => {
  const noms = (tags: string[]) => filtrerParTags(LIEUX, tags).map(({ nom }) => nom);

  it("ne garde que les lieux qui ont tous les tags choisis", () => {
    expect(noms(["Café", "Boutique"]).sort()).toEqual([
      "Les Heures Lentes",
      "Torréfaction Maubert",
    ]);
  });

  it("ne renvoie aucun lieu quand aucun ne porte tous les tags", () => {
    expect(noms(["Restaurant", "Boutique"])).toEqual([]);
  });
});

describe("classement par vrai temps de marche", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((nom) => lieu(nom, [48.86, 2.35]));

  it("trie par détour, additionne les minutes, écarte les lieux trop loin ou sans chemin", () => {
    const resultat = classerParDetour([a!, b!, c!, d!], {
      direct: 3300,
      parLieu: [3600, 3420, null, 3300 + 16 * 60],
    });
    expect(resultat.map(({ nom, detourMin, totalMin }) => [nom, detourMin, totalMin])).toEqual([
      ["b", 2, 57],
      ["a", 5, 60],
    ]);
  });

  it("n'affiche jamais de détour négatif", () => {
    expect(classerParDetour([a!], { direct: 3300, parLieu: [3200] })[0]?.detourMin).toBe(0);
  });
});

describe("recherche", () => {
  it("accepte deux adresses choisies", () => {
    expect(resoudreRecherche(EXEMPLE.depart, EXEMPLE.arrivee)).toEqual({ ok: true, ...EXEMPLE });
  });

  it("refuse une adresse non choisie ou deux adresses identiques", () => {
    expect(resoudreRecherche(EXEMPLE.depart, null).ok).toBe(false);
    expect(resoudreRecherche(EXEMPLE.depart, EXEMPLE.depart).ok).toBe(false);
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

describe("présélection", () => {
  it("garde les lieux proches du trajet, du plus proche au plus éloigné", () => {
    const resultat = preselectionner(
      [
        lieu("Lyon", [45.76, 4.83]),
        lieu("à côté", [48.8535, 2.334]),
        lieu("départ", [48.8674, 2.3636]),
      ],
      EXEMPLE,
    );
    expect(resultat.map(({ nom }) => nom)).toEqual(["départ", "à côté"]);
  });

  it("suit le trajet demandé, ailleurs qu'à Paris", () => {
    const lyon = {
      depart: { ...EXEMPLE.depart, position: [45.7605, 4.8596] as Point },
      arrivee: { ...EXEMPLE.arrivee, position: [45.7578, 4.832] as Point },
    };
    const lieux = [lieu("Paris", [48.86, 2.35]), lieu("Lyon", [45.759, 4.84])];
    expect(preselectionner(lieux, lyon).map(({ nom }) => nom)).toEqual(["Lyon"]);
  });
});
