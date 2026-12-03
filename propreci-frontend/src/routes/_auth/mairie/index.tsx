import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CircleAlert, ClipboardList, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { changerStatut, listerSignalements } from "@/api/signalements.api";
import { AppShell } from "@/components/layout/AppShell";
import { Reveal } from "@/components/motion/Reveal";
import { SignalementCarte } from "@/components/SignalementCarte";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motionTokens } from "@/lib/motion-tokens";
import { STATUTS, formatDate } from "@/lib/statuts";
import type { Signalement, Statut } from "@/types";

export const Route = createFileRoute("/_auth/mairie/")({
  head: () => ({
    meta: [
      { title: "Espace mairie — PropreCI" },
      { name: "description", content: "Traitez les signalements de votre mairie." },
      { property: "og:title", content: "Espace mairie — PropreCI" },
      { property: "og:description", content: "Tableau de bord mairie." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { acces?: boolean } =>
    search["acces"] === "refuse" ? { acces: true } : {},
  component: EspaceMairie,
});

function EspaceMairie() {
  const {
    data = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({ queryKey: ["signalements"], queryFn: listerSignalements });
  const { acces } = Route.useSearch();
  const [filtre, setFiltre] = useState<Statut | "TOUS">("TOUS");
  const liste = filtre === "TOUS" ? data : data.filter((s) => s.statut === filtre);

  return (
    <AppShell
      titre="Signalements de ma mairie"
      description="Prenez en charge les dépôts signalés par les habitants et suivez leur résolution."
    >
      {acces && (
        <p
          role="alert"
          className="mb-5 rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
        >
          Votre compte n'a pas accès à l'espace citoyen. Vous avez été redirigé vers l'espace
          mairie.
        </p>
      )}
      <Reveal className="mb-8" distance={motionTokens.distance.sm}>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filtrer les signalements par statut"
        >
          <button
            type="button"
            onClick={() => setFiltre("TOUS")}
            aria-pressed={filtre === "TOUS"}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] motion-reduce:transform-none ${
              filtre === "TOUS"
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            Tous
            <span className="tabular-nums opacity-80">{data.length}</span>
          </button>
          {(Object.keys(STATUTS) as Statut[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFiltre(filtre === k ? "TOUS" : k)}
              aria-pressed={filtre === k}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] motion-reduce:transform-none ${
                filtre === k
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <span className={`size-2 rounded-full ${STATUTS[k].className}`} aria-hidden="true" />
              {STATUTS[k].label}
              <span className="tabular-nums opacity-80">
                {data.filter((s) => s.statut === k).length}
              </span>
            </button>
          ))}
        </div>
      </Reveal>

      {isLoading ? (
        <div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Chargement des signalements"
        >
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-80 animate-pulse rounded-2xl border bg-card" />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-2xl border border-destructive/25 bg-card p-6 shadow-surface sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
              <CircleAlert className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-bold">Impossible de charger les signalements</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {error instanceof Error ? error.message : "Réessayez dans un instant."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 rounded-xl"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={isFetching ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            Réessayer
          </Button>
        </div>
      ) : liste.length === 0 ? (
        <div className="rounded-3xl border border-dashed bg-card px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
            <ClipboardList className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-extrabold">
            {filtre === "TOUS"
              ? "Aucun signalement pour le moment"
              : "Aucun signalement avec ce statut"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-6 text-muted-foreground">
            Les signalements des habitants apparaîtront ici dès qu'ils seront transmis à votre
            mairie.
          </p>
          {filtre !== "TOUS" && (
            <Button
              type="button"
              variant="outline"
              className="mt-5 min-h-11 rounded-xl px-5"
              onClick={() => setFiltre("TOUS")}
            >
              Voir tous les signalements
            </Button>
          )}
        </div>
      ) : (
        <div key={filtre} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {liste.map((s, i) => (
            <Reveal
              key={s.id}
              delay={Math.min(i, 5) * 0.06}
              distance={motionTokens.distance.sm}
              className="h-full"
            >
              <SignalementCarte s={s}>
                <Traiter s={s} />
              </SignalementCarte>
            </Reveal>
          ))}
        </div>
      )}
    </AppShell>
  );
}

function Traiter({ s }: { s: Signalement }) {
  const qc = useQueryClient();
  const [commentaire, setCommentaire] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const m = useMutation({
    mutationFn: (statut: Statut) => changerStatut(s.id, statut, commentaire),
    onSuccess: () => {
      setCommentaire("");
      setErreur(null);
      qc.invalidateQueries({ queryKey: ["signalements"] });
      toast.success("Statut mis à jour");
    },
    onError: (e) => {
      setErreur(e.message);
      toast.error(e.message);
    },
  });

  if (s.statut === "RESOLU" || s.statut === "REJETE") return null;

  return (
    <div className="mt-auto space-y-3 border-t pt-4" aria-busy={m.isPending}>
      {erreur && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {erreur}
        </p>
      )}
      <Input
        aria-label={`Commentaire pour le signalement du ${formatDate(s.dateCreation)}`}
        placeholder="Commentaire (facultatif)"
        value={commentaire}
        onChange={(e) => setCommentaire(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {s.statut === "SIGNALE" && (
          <Button
            size="sm"
            variant="secondary"
            className="rounded-xl"
            disabled={m.isPending}
            aria-label={`Prendre en charge le signalement du ${formatDate(s.dateCreation)}`}
            onClick={() => m.mutate("EN_COURS")}
          >
            Prendre en charge
          </Button>
        )}
        <Button
          size="sm"
          className="rounded-xl"
          disabled={m.isPending}
          aria-label={`Marquer résolu le signalement du ${formatDate(s.dateCreation)}`}
          onClick={() => m.mutate("RESOLU")}
        >
          Marquer résolu
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={m.isPending}
          aria-label={`Rejeter le signalement du ${formatDate(s.dateCreation)}`}
          onClick={() => m.mutate("REJETE")}
        >
          Rejeter
        </Button>
      </div>
    </div>
  );
}
