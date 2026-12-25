import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Check, MapPin, Search } from "lucide-react";
import { z } from "zod";

import { ChampAdresse } from "@/components/ChampAdresse";
import type { Repere } from "@/components/CarteTrajet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ADRESSES, LIEUX, TRAJET, type Adresse, type Lieu } from "@/data/trajet";
import { chargerLieux } from "@/lib/charger-lieux";
import {
  estimerDetours,
  lieuxPourFiltre,
  lireTags,
  listerTags,
  resoudreRecherche,
} from "@/lib/detours";
import { cn } from "@/lib/utils";

const CarteTrajet = lazy(() => import("@/components/CarteTrajet"));

const DESCRIPTION =
  "Trouvez, parmi vos adresses, celles qui rallongent le moins votre trajet à pied dans Paris.";

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    tags: z.string().optional(),
    lieu: z.string().optional(),
  }),
  loader: () => chargerLieux(),
  staleTime: Infinity,
  head: () => ({
    meta: [
      { title: "Simple Detour — le plus petit détour sur votre chemin" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Simple Detour — le plus petit détour sur votre chemin" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Trajet = { depart: Adresse; arrivee: Adresse; inverse: boolean };

const TEMPS_DE_CHARGEMENT = 900;

/** Nombre de tags affichés avant « Tous les tags ». */
const TAGS_VISIBLES = 10;

function nomDe(id: string): string {
  return ADRESSES.find((adresse) => adresse.id === id)?.nom ?? "";
}

function Index() {
  const { tags: tagsParam, lieu: lieuParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const enregistres = Route.useLoaderData();

  const [depart, setDepart] = useState("");
  const [arrivee, setArrivee] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [trajet, setTrajet] = useState<Trajet | null>(null);
  const [tousLesTags, setTousLesTags] = useState(false);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (minuterie.current) clearTimeout(minuterie.current);
    },
    [],
  );

  const enChemin = useMemo(() => (enregistres ? estimerDetours(enregistres) : LIEUX), [enregistres]);
  const tagsConnus = useMemo(() => listerTags(enregistres ?? LIEUX), [enregistres]);
  const tags = useMemo(() => lireTags(tagsParam, tagsConnus), [tagsParam, tagsConnus]);
  const lieux = useMemo(() => lieuxPourFiltre(enChemin, tags), [enChemin, tags]);
  const tagsAffiches = tagsConnus.filter(
    (tag, index) => tousLesTags || index < TAGS_VISIBLES || tags.includes(tag),
  );
  const resultat = trajet && !chargement ? trajet : null;
  const selection = resultat ? lieux.find((lieu) => lieu.id === lieuParam) : undefined;

  function choisirLieu(id: string | undefined) {
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, lieu: id }),
      replace: true,
      resetScroll: false,
    });
  }

  function basculerTag(id: string) {
    const suivants = tags.includes(id) ? tags.filter((tag) => tag !== id) : [...tags, id];
    const encoreVisible = lieuxPourFiltre(enChemin, suivants).some((lieu) => lieu.id === lieuParam);
    void navigate({
      to: ".",
      search: (prev) => ({
        ...prev,
        tags: suivants.length > 0 ? suivants.join(",") : undefined,
        lieu: encoreVisible ? prev.lieu : undefined,
      }),
      replace: true,
      resetScroll: false,
    });
  }

  function chercher(departTexte: string, arriveeTexte: string) {
    if (minuterie.current) clearTimeout(minuterie.current);
    const recherche = resoudreRecherche(departTexte, arriveeTexte);
    if (!recherche.ok) {
      setErreur(recherche.message);
      setChargement(false);
      return;
    }
    setErreur(null);
    setDepart(recherche.depart.nom);
    setArrivee(recherche.arrivee.nom);
    setChargement(true);
    choisirLieu(undefined);
    minuterie.current = setTimeout(() => {
      setTrajet({ depart: recherche.depart, arrivee: recherche.arrivee, inverse: recherche.inverse });
      setChargement(false);
    }, TEMPS_DE_CHARGEMENT);
  }

  function envoyer(event: FormEvent) {
    event.preventDefault();
    chercher(depart, arrivee);
  }

  function inverser() {
    setDepart(arrivee);
    setArrivee(depart);
    setErreur(null);
    if (trajet) chercher(arrivee, depart);
  }

  function essayer() {
    chercher(nomDe(TRAJET.departId), nomDe(TRAJET.arriveeId));
  }

  // Ce que la carte affiche : un seul chemin à la fois.
  const carte = useMemo(() => {
    if (!resultat) return { depart: null, arrivee: null, trace: null, etape: null };
    const debut = TRAJET.trace[0];
    const fin = TRAJET.trace[TRAJET.trace.length - 1];
    if (!debut || !fin) return { depart: null, arrivee: null, trace: null, etape: null };
    const trace = selection ? selection.trace : TRAJET.trace;
    const etape: Repere | null = selection
      ? { nom: selection.nom, position: selection.position }
      : null;
    return {
      depart: { nom: resultat.depart.nom, position: resultat.inverse ? fin : debut },
      arrivee: { nom: resultat.arrivee.nom, position: resultat.inverse ? debut : fin },
      trace: resultat.inverse ? [...trace].reverse() : trace,
      etape,
    };
  }, [resultat, selection]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-16">
      <header className="pb-5 pt-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
          Simple Detour
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Le plus petit détour sur votre chemin.
        </p>
      </header>

      <form onSubmit={envoyer} className="relative z-20" aria-label="Rechercher un trajet">
        <div className="relative rounded-2xl border border-border bg-card shadow-soft">
          <ChampAdresse id="depart" label="Départ" lettre="A" value={depart} onChange={setDepart} />
          <div className="ml-13 mr-14 border-t border-border" />
          <ChampAdresse id="arrivee" label="Arrivée" lettre="B" value={arrivee} onChange={setArrivee} />
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            onClick={inverser}
            aria-label="Inverser le départ et l'arrivée"
            className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-card"
          >
            <ArrowUpDown />
          </Button>
        </div>
        {erreur && (
          <p role="alert" className="mt-3 px-1 text-sm font-medium text-destructive">
            {erreur}
          </p>
        )}
        <Button type="submit" className="mt-3 h-12 w-full rounded-xl text-base font-semibold">
          <Search />
          Trouver
        </Button>
      </form>

      <section aria-label="Carte" className="sticky top-0 z-10 -mx-4 bg-background px-4 py-4">
        <div className="relative isolate h-[38dvh] max-h-[420px] min-h-64 overflow-hidden rounded-2xl border border-border bg-muted shadow-soft">
          <ClientOnly fallback={<Skeleton className="size-full rounded-none" />}>
            <Suspense fallback={<Skeleton className="size-full rounded-none" />}>
              <CarteTrajet {...carte} />
            </Suspense>
          </ClientOnly>

          {resultat && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute left-3 top-3 z-[1000] max-w-[calc(100%-4.5rem)] rounded-xl bg-card px-3.5 py-2 shadow-soft"
            >
              {selection ? (
                <>
                  <p className="flex items-baseline gap-2">
                    <span className="font-display text-xl font-semibold text-primary">
                      ≈ +{selection.detourMin} min
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {TRAJET.dureeMin + selection.detourMin} min au total
                    </span>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">via {selection.nom}</p>
                </>
              ) : (
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-semibold text-foreground">
                    {TRAJET.dureeMin} min
                  </span>
                  <span className="text-sm text-muted-foreground">Trajet direct</span>
                </p>
              )}
            </div>
          )}

          {chargement && (
            <div className="absolute inset-0 z-[1000] grid place-items-center bg-background/60">
              <span className="rounded-full bg-card px-4 py-2 text-sm font-medium text-foreground shadow-soft">
                Calcul du trajet…
              </span>
            </div>
          )}
        </div>
      </section>

      {chargement ? (
        <section aria-label="Chargement des lieux" aria-busy="true" className="space-y-3 pt-2">
          <div className="flex gap-2">
            <Skeleton className="h-10 w-20 rounded-full" />
            <Skeleton className="h-10 w-28 rounded-full" />
            <Skeleton className="h-10 w-24 rounded-full" />
          </div>
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-24 w-full rounded-2xl" />
          ))}
        </section>
      ) : resultat ? (
        <section aria-labelledby="titre-lieux" className="pt-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="titre-lieux" className="font-display text-xl font-semibold text-foreground">
              Vos adresses en chemin
            </h2>
            <p className="shrink-0 text-sm text-muted-foreground">
              {lieux.length} {lieux.length > 1 ? "lieux" : "lieu"}
            </p>
          </div>

          <div role="group" aria-label="Filtrer par tag" className="mt-4 flex flex-wrap gap-2">
            {tagsAffiches.map((tag) => {
              const actif = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={actif}
                  onClick={() => basculerTag(tag)}
                  className={cn(
                    "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    actif
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent",
                  )}
                >
                  {actif && <Check className="size-4" aria-hidden="true" />}
                  {tag}
                </button>
              );
            })}
            {tagsConnus.length > TAGS_VISIBLES && (
              <button
                type="button"
                aria-expanded={tousLesTags}
                onClick={() => setTousLesTags(!tousLesTags)}
                className="inline-flex h-10 cursor-pointer items-center rounded-full px-3 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {tousLesTags ? "Moins de tags" : `Tous les tags (${tagsConnus.length})`}
              </button>
            )}
          </div>

          {lieux.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <p className="font-medium text-foreground">Aucun lieu pour ce filtre</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Essayez un autre tag pour voir d'autres adresses.
              </p>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {lieux.map((lieu) => (
                <li key={lieu.id}>
                  <CarteLieu
                    lieu={lieu}
                    choisi={selection?.id === lieu.id}
                    onClick={() => choisirLieu(selection?.id === lieu.id ? undefined : lieu.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="mt-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <MapPin className="mx-auto size-7 text-primary" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-semibold text-foreground">Où allez-vous ?</h2>
          <p className="mx-auto mt-2 max-w-xs text-base text-muted-foreground">
            Indiquez votre départ et votre arrivée pour voir quelles adresses rallongent le moins
            votre marche.
          </p>
          <Button variant="outline" onClick={essayer} className="mt-5 h-11 rounded-xl px-5 text-sm">
            Essayer République → Jardin du Luxembourg
          </Button>
        </section>
      )}
    </main>
  );
}

function CarteLieu({ lieu, choisi, onClick }: { lieu: Lieu; choisi: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={choisi}
      onClick={onClick}
      className={cn(
        "grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        choisi ? "border-primary bg-accent ring-1 ring-primary" : "border-border hover:bg-accent/50",
      )}
    >
      <span className="min-w-0">
        <span className="block truncate text-lg font-semibold text-foreground">{lieu.nom}</span>
        <span className="block truncate text-sm text-muted-foreground">{lieu.adresse}</span>
        <span className="mt-2.5 flex flex-wrap gap-1.5">
          {lieu.tags.map((id) => (
            <span
              key={id}
              className="rounded-full bg-secondary px-2.5 py-0.5 text-sm text-secondary-foreground"
            >
              {id}
            </span>
          ))}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            "block font-display text-2xl font-semibold",
            choisi ? "text-primary" : "text-foreground",
          )}
        >
          ≈ +{lieu.detourMin} min
        </span>
        <span className="block text-sm text-muted-foreground">
          {TRAJET.dureeMin + lieu.detourMin} min au total
        </span>
      </span>
    </button>
  );
}
