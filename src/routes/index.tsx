import { lazy, Suspense, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Check, MapPin, Search } from "lucide-react";
import { z } from "zod";

import { ChampAdresse, type Saisie } from "@/components/ChampAdresse";
import type { Repere } from "@/components/CarteTrajet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EXEMPLE, LIEUX } from "@/data/trajet";
import { chargerLieux } from "@/lib/charger-lieux";
import {
  classerParDetour,
  filtrerParTags,
  lireTags,
  listerTags,
  preselectionner,
  resoudreRecherche,
  type Lieu,
  type Trajet,
} from "@/lib/detours";
import { calculerTemps, LIEUX_MAX, tracerChemin } from "@/lib/temps-de-marche";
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

const VIDE: Saisie = { texte: "", adresse: null };

/** Les temps de marche ne changent pas : une réponse obtenue reste valable. */
const REGLAGES = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false } as const;

/** Transforme un échec annoncé par le serveur en erreur, pour que useQuery la signale. */
function reussi<T extends { ok: true }>(reponse: T | { ok: false; message: string }): T {
  if (!reponse.ok) throw new Error(reponse.message);
  return reponse as T;
}

/** Nombre de tags affichés avant « Tous les tags ». */
const TAGS_VISIBLES = 10;

function Index() {
  const { tags: tagsParam, lieu: lieuParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const enregistres = Route.useLoaderData();

  const [depart, setDepart] = useState<Saisie>(VIDE);
  const [arrivee, setArrivee] = useState<Saisie>(VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [trajet, setTrajet] = useState<Trajet | null>(null);
  const [tousLesTags, setTousLesTags] = useState(false);

  const tagsConnus = useMemo(() => listerTags(enregistres ?? LIEUX), [enregistres]);
  const tags = useMemo(() => lireTags(tagsParam, tagsConnus), [tagsParam, tagsConnus]);

  const enChemin = useMemo(
    () => (trajet ? preselectionner(enregistres ?? LIEUX, trajet) : []),
    [enregistres, trajet],
  );
  const correspondants = useMemo(() => filtrerParTags(enChemin, tags), [enChemin, tags]);
  const candidats = useMemo(() => correspondants.slice(0, LIEUX_MAX), [correspondants]);

  const points = trajet && { depart: trajet.depart.position, arrivee: trajet.arrivee.position };
  const direct = useQuery({
    ...REGLAGES,
    queryKey: ["direct", points],
    enabled: points !== null,
    queryFn: async () => reussi(await calculerTemps({ data: { ...points!, lieux: [] } })),
  });
  const temps = useQuery({
    ...REGLAGES,
    queryKey: ["temps", points, candidats.map((lieu) => lieu.id)],
    enabled: direct.isSuccess && candidats.length > 0,
    queryFn: async () =>
      reussi(
        await calculerTemps({
          data: { ...points!, lieux: candidats.map((lieu) => lieu.position) },
        }),
      ),
  });
  const lieux = useMemo(
    () => (temps.data ? classerParDetour(candidats, temps.data) : []),
    [candidats, temps.data],
  );
  const tagsAffiches = tagsConnus.filter(
    (tag, index) => tousLesTags || index < TAGS_VISIBLES || tags.includes(tag),
  );
  const chargement = trajet !== null && direct.isPending;
  const resultat = trajet && direct.data ? trajet : null;
  const directMin = Math.round((direct.data?.direct ?? 0) / 60);
  const selection = resultat ? lieux.find((lieu) => lieu.id === lieuParam) : undefined;

  const etapes = trajet && [
    trajet.depart.position,
    ...(selection ? [selection.position] : []),
    trajet.arrivee.position,
  ];
  const chemin = useQuery({
    ...REGLAGES,
    queryKey: ["chemin", etapes],
    enabled: resultat !== null,
    queryFn: async () => reussi(await tracerChemin({ data: { points: etapes! } })),
  });
  const trace = chemin.data?.trace ?? null;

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
    const encoreVisible = filtrerParTags(enChemin, suivants).some((lieu) => lieu.id === lieuParam);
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

  function chercher(saisieDepart: Saisie, saisieArrivee: Saisie) {
    const recherche = resoudreRecherche(saisieDepart.adresse, saisieArrivee.adresse);
    if (!recherche.ok) {
      setErreur(recherche.message);
      return;
    }
    setErreur(null);
    choisirLieu(undefined);
    setTrajet({ depart: recherche.depart, arrivee: recherche.arrivee });
    if (direct.isError) void direct.refetch();
  }

  function envoyer(event: FormEvent) {
    event.preventDefault();
    chercher(depart, arrivee);
  }

  function inverser() {
    setDepart(arrivee);
    setArrivee(depart);
    setErreur(null);
    if (trajet && depart.adresse && arrivee.adresse) chercher(arrivee, depart);
  }

  function essayer() {
    const saisieDepart = { texte: EXEMPLE.depart.nom, adresse: EXEMPLE.depart };
    const saisieArrivee = { texte: EXEMPLE.arrivee.nom, adresse: EXEMPLE.arrivee };
    setDepart(saisieDepart);
    setArrivee(saisieArrivee);
    chercher(saisieDepart, saisieArrivee);
  }

  // Ce que la carte affiche : un seul chemin à la fois.
  const carte = useMemo(() => {
    if (!resultat) return { depart: null, arrivee: null, trace: null, etape: null };
    const { depart, arrivee } = resultat;
    const etape: Repere | null = selection
      ? { nom: selection.nom, position: selection.position }
      : null;
    return {
      depart: { nom: depart.nom, position: depart.position },
      arrivee: { nom: arrivee.nom, position: arrivee.position },
      trace,
      etape,
    };
  }, [resultat, selection, trace]);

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
          <ChampAdresse
            id="arrivee"
            label="Arrivée"
            lettre="B"
            value={arrivee}
            onChange={setArrivee}
          />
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
                      +{selection.detourMin} min
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {selection.totalMin} min au total
                    </span>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">via {selection.nom}</p>
                </>
              ) : (
                <p className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-semibold text-foreground">
                    {directMin} min
                  </span>
                  <span className="text-sm text-muted-foreground">Trajet direct</span>
                </p>
              )}
              {chemin.isPending && (
                <p className="text-sm text-muted-foreground">Tracé du chemin…</p>
              )}
              {chemin.isError && (
                <p className="text-sm text-destructive">Le chemin n'a pas pu être tracé.</p>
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
              {temps.isFetching
                ? "Calcul…"
                : `${lieux.length} ${lieux.length > 1 ? "lieux" : "lieu"}`}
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

          {correspondants.length > LIEUX_MAX && (
            <p className="mt-3 text-sm text-muted-foreground">
              Temps calculés pour les {LIEUX_MAX} lieux les plus proches du trajet, sur{" "}
              {correspondants.length}. Choisissez un tag pour en voir d'autres.
            </p>
          )}

          {temps.isFetching ? (
            <div
              aria-busy="true"
              aria-label="Calcul des temps de marche"
              className="mt-5 space-y-3"
            >
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : temps.isError ? (
            <Echec message={temps.error.message} onReessayer={() => void temps.refetch()} />
          ) : lieux.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <p className="font-medium text-foreground">
                {tags.length > 0 ? "Aucun lieu pour ce filtre" : "Aucune adresse sur ce trajet"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {tags.length > 0
                  ? "Essayez un autre tag pour voir d'autres adresses."
                  : "Aucune de vos adresses n'est assez proche de ce chemin."}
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
      ) : direct.isError ? (
        <Echec message={direct.error.message} onReessayer={() => void direct.refetch()} />
      ) : (
        <section className="mt-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <MapPin className="mx-auto size-7 text-primary" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-semibold text-foreground">
            Où allez-vous ?
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-base text-muted-foreground">
            Indiquez votre départ et votre arrivée pour voir quelles adresses rallongent le moins
            votre marche.
          </p>
          <Button variant="outline" onClick={essayer} className="mt-5 h-11 rounded-xl px-5 text-sm">
            Essayer République → Jardin du Luxembourg
          </Button>
        </section>
      )}

      <footer className="mt-auto pt-10 text-center text-sm text-muted-foreground">
        Adresses et itinéraires :{" "}
        <a href="https://www.geoapify.com/" className="underline underline-offset-4">
          Powered by Geoapify
        </a>
        , ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-4">
          OpenStreetMap contributors
        </a>
      </footer>
    </main>
  );
}

function Echec({ message, onReessayer }: { message: string; onReessayer: () => void }) {
  return (
    <div
      role="alert"
      className="mt-6 rounded-2xl border border-dashed border-border px-6 py-10 text-center"
    >
      <p className="font-medium text-foreground">Les temps de marche n'ont pas pu être calculés</p>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      <Button variant="outline" onClick={onReessayer} className="mt-5 h-11 rounded-xl px-5 text-sm">
        Réessayer
      </Button>
    </div>
  );
}

function CarteLieu({
  lieu,
  choisi,
  onClick,
}: {
  lieu: Lieu;
  choisi: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={choisi}
      onClick={onClick}
      className={cn(
        "grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        choisi
          ? "border-primary bg-accent ring-1 ring-primary"
          : "border-border hover:bg-accent/50",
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
          +{lieu.detourMin} min
        </span>
        <span className="block text-sm text-muted-foreground">{lieu.totalMin} min au total</span>
      </span>
    </button>
  );
}
