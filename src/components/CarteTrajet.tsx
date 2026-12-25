import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Point } from "@/data/trajet";

export type Repere = { nom: string; position: Point };

type Props = {
  depart: Repere | null;
  arrivee: Repere | null;
  /** Tracé à afficher : le trajet direct, ou celui qui passe par `etape`. Null : pas encore reçu. */
  trace: Point[] | null;
  etape: Repere | null;
};

const PARIS: Point = [48.857, 2.35];

function icone(contenu: string, classe: string, taille: number) {
  return L.divIcon({
    className: "",
    html: `<span class="repere ${classe}">${contenu}</span>`,
    iconSize: [taille, taille],
    iconAnchor: [taille / 2, taille / 2],
  });
}

/** Carte Leaflet : n'affiche qu'un seul chemin à la fois. Chargée uniquement dans le navigateur. */
export default function CarteTrajet({ depart, arrivee, trace, etape }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const calque = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!conteneur.current) return;
    const map = L.map(conteneur.current, { zoomControl: false }).setView(PARIS, 13);
    L.control.zoom({ position: "topright" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    carte.current = map;
    calque.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      carte.current = null;
      calque.current = null;
    };
  }, []);

  useEffect(() => {
    const map = carte.current;
    const groupe = calque.current;
    if (!map || !groupe) return;
    groupe.clearLayers();
    if (!depart || !arrivee) return;

    if (trace) {
      L.polyline(trace, {
        className: etape ? "trace-detour" : "trace-direct",
        weight: etape ? 6 : 5,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(groupe);
    }

    L.marker(depart.position, {
      icon: icone("A", "", 28),
      title: depart.nom,
      keyboard: false,
    }).addTo(groupe);
    L.marker(arrivee.position, {
      icon: icone("B", "", 28),
      title: arrivee.nom,
      keyboard: false,
    }).addTo(groupe);
    if (etape) {
      L.marker(etape.position, {
        icon: icone("", "repere-lieu", 36),
        title: etape.nom,
        keyboard: false,
        zIndexOffset: 500,
      }).addTo(groupe);
    }

    map.invalidateSize();
    const visibles = [depart.position, arrivee.position, ...(etape ? [etape.position] : [])];
    map.fitBounds(L.latLngBounds([...visibles, ...(trace ?? [])]), {
      paddingTopLeft: [32, 64],
      paddingBottomRight: [32, 32],
    });
  }, [depart, arrivee, trace, etape]);

  return (
    <div ref={conteneur} className="size-full" role="application" aria-label="Carte du trajet" />
  );
}
