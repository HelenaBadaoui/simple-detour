import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ChampAdresse, type Saisie } from "@/components/ChampAdresse";
import { chercherAdresses } from "@/lib/chercher-adresses";

vi.mock("@/lib/chercher-adresses", () => ({ chercherAdresses: vi.fn() }));
const recherche = vi.mocked(chercherAdresses);

const adresse = {
  id: "a",
  nom: "Gare de Lyon",
  precision: "75012 Paris",
  position: [48.84, 2.37] as [number, number],
};

function Ecran() {
  const [saisie, setSaisie] = useState<Saisie>({ texte: "", adresse: null });
  return (
    <>
      <ChampAdresse id="depart" label="Départ" lettre="A" value={saisie} onChange={setSaisie} />
      <output>{saisie.adresse?.id ?? "aucune"}</output>
    </>
  );
}

const ecrire = (value: string) => {
  const champ = screen.getByRole("combobox");
  fireEvent.focus(champ);
  fireEvent.change(champ, { target: { value } });
};

// Accolades nécessaires : Vitest appellerait la valeur renvoyée après chaque test.
beforeEach(() => {
  recherche.mockReset();
});

it("propose des adresses, retient celle choisie, puis l'oublie si le texte change", async () => {
  recherche.mockResolvedValue({ ok: true, adresses: [adresse] });
  render(<Ecran />);
  ecrire("gare de l");
  fireEvent.click(await screen.findByRole("button", { name: /Gare de Lyon/ }));
  expect(screen.getByRole("combobox")).toHaveProperty("value", "Gare de Lyon");
  expect(screen.getByText("a")).toBeTruthy();
  expect(recherche).toHaveBeenCalledTimes(1);
  ecrire("gare du nord");
  expect(screen.getByText("aucune")).toBeTruthy();
});

it("affiche un message quand la recherche échoue", async () => {
  recherche.mockRejectedValue(new Error("réseau"));
  render(<Ecran />);
  ecrire("gare");
  expect(await screen.findByText("La recherche d'adresses ne répond pas.")).toBeTruthy();
});
