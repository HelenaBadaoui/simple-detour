import { useEffect, useState } from "react";
import { chercherAdresses, type Suggestions } from "@/lib/chercher-adresses";
import type { Adresse } from "@/lib/detours";

/** Ce qui est écrit dans un champ, et l'adresse choisie s'il y en a une. */
export type Saisie = { texte: string; adresse: Adresse | null };

type Props = {
  id: string;
  label: string;
  lettre: "A" | "B";
  value: Saisie;
  onChange: (value: Saisie) => void;
};

const LONGUEUR_MIN = 3;
const PAUSE_DE_FRAPPE = 300;

/** Champ d'adresse avec suggestions pendant la saisie. */
export function ChampAdresse({ id, label, lettre, value, onChange }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const texte = value.texte.trim();
  const aChercher = !value.adresse && texte.length >= LONGUEUR_MIN;

  // Attend une pause dans la frappe, puis ignore les réponses arrivées trop tard.
  useEffect(() => {
    setSuggestions(null);
    if (!aChercher) return;
    let perime = false;
    const minuterie = setTimeout(() => {
      chercherAdresses({ data: { texte } })
        .catch((): Suggestions => ({
          ok: false,
          message: "La recherche d'adresses ne répond pas.",
        }))
        .then((resultat) => {
          if (!perime) setSuggestions(resultat);
        });
    }, PAUSE_DE_FRAPPE);
    return () => {
      perime = true;
      clearTimeout(minuterie);
    };
  }, [aChercher, texte]);

  const listeId = `${id}-suggestions`;
  const visible = ouvert && aChercher && suggestions !== null;
  const adresses = suggestions?.ok ? suggestions.adresses : [];

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-foreground text-xs font-bold text-card"
      >
        {lettre}
      </span>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={visible && adresses.length > 0}
        aria-controls={listeId}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={label}
        value={value.texte}
        onChange={(event) => {
          onChange({ texte: event.target.value, adresse: null });
          setOuvert(true);
        }}
        onFocus={() => setOuvert(true)}
        onBlur={() => setOuvert(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOuvert(false);
        }}
        className="h-14 w-full bg-transparent pl-13 pr-14 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden"
      />
      {visible && adresses.length === 0 && (
        <p
          role="status"
          className="absolute inset-x-2 top-full z-30 mt-1 rounded-xl border border-border bg-popover px-4 py-3 text-sm text-muted-foreground shadow-soft"
        >
          {suggestions.ok ? "Aucune adresse trouvée." : suggestions.message}
        </p>
      )}
      {visible && adresses.length > 0 && (
        <ul
          id={listeId}
          role="listbox"
          aria-label={`Suggestions pour ${label.toLowerCase()}`}
          className="absolute inset-x-2 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-soft"
        >
          {adresses.map((adresse) => (
            <li key={adresse.id} role="option" aria-selected={false}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange({ texte: adresse.nom, adresse });
                  setOuvert(false);
                }}
                className="flex w-full cursor-pointer flex-col rounded-lg px-3 py-2.5 text-left hover:bg-accent"
              >
                <span className="font-medium text-foreground">{adresse.nom}</span>
                <span className="text-sm text-muted-foreground">{adresse.precision}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
