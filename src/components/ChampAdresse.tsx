import { useMemo, useState } from "react";
import { suggererAdresses } from "@/lib/detours";

type Props = {
  id: string;
  label: string;
  lettre: "A" | "B";
  value: string;
  onChange: (value: string) => void;
};

/** Champ d'adresse avec suggestions pendant la saisie. */
export function ChampAdresse({ id, label, lettre, value, onChange }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const suggestions = useMemo(() => suggererAdresses(value), [value]);
  const listeId = `${id}-suggestions`;
  const visible = ouvert && suggestions.length > 0;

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
        aria-expanded={visible}
        aria-controls={listeId}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={label}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOuvert(true);
        }}
        onFocus={() => setOuvert(true)}
        onBlur={() => setOuvert(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOuvert(false);
        }}
        className="h-14 w-full bg-transparent pl-13 pr-14 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden"
      />
      {visible && (
        <ul
          id={listeId}
          role="listbox"
          aria-label={`Suggestions pour ${label.toLowerCase()}`}
          className="absolute inset-x-2 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-border bg-popover p-1 shadow-soft"
        >
          {suggestions.map((adresse) => (
            <li key={adresse.id} role="option" aria-selected={false}>
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(adresse.nom);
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
