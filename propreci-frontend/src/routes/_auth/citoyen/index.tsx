import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type MouseEvent } from "react";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Award,
  CircleAlert,
  ClipboardList,
  Gift,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { listerSignalements } from "@/api/signalements.api";
import { getSession } from "@/auth/session";
import { AppShell } from "@/components/layout/AppShell";
import { Reveal } from "@/components/motion/Reveal";
import { SignalementCarte } from "@/components/SignalementCarte";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { motionTokens } from "@/lib/motion-tokens";
import {
  COMMUNES_ABIDJAN,
  enregistrerCommune,
  lireCommune,
  type CommuneAbidjan,
} from "@/lib/communes";

export const Route = createFileRoute("/_auth/citoyen/")({
  head: () => ({
    meta: [
      { title: "Mon espace citoyen — PropreCI" },
      {
        name: "description",
        content: "Suivez vos signalements et votre contribution à une ville plus propre.",
      },
      { property: "og:title", content: "Mon espace citoyen — PropreCI" },
      {
        property: "og:description",
        content: "Suivi de vos signalements et de vos points PropreCI.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { acces?: boolean } =>
    search["acces"] === "refuse" ? { acces: true } : {},
  component: MesSignalements,
});

function MesSignalements() {
  const {
    data = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["signalements"],
    queryFn: listerSignalements,
  });
  const utilisateur = getSession()?.utilisateur;
  const prenom = utilisateur?.nom.trim().split(/\s+/)[0] || "citoyen·ne";
  const points = utilisateur?.points;
  const soldeDisponible = typeof points === "number";
  const signalementsActifs = data.filter(
    (signalement) => signalement.statut === "SIGNALE" || signalement.statut === "EN_COURS",
  ).length;
  const { acces } = Route.useSearch();
  const [commune, setCommune] = useState<CommuneAbidjan | "">(() => lireCommune());
  const [tentativeCommune, setTentativeCommune] = useState(false);

  function exigerCommune(e: MouseEvent<HTMLElement>) {
    if (commune) return;
    e.preventDefault();
    setTentativeCommune(true);
    document.getElementById("commune-intervention")?.focus();
    toast.error("Choisissez d'abord votre commune à Abidjan.");
  }

  return (
    <AppShell>
      {acces && (
        <p
          role="alert"
          className="mb-5 rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
        >
          Votre compte n'a pas accès à l'espace mairie. Vous avez été redirigé vers votre espace
          citoyen.
        </p>
      )}
      <section className="py-2">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_minmax(18rem,0.78fr)]">
          <Reveal className="max-w-2xl" distance={motionTokens.distance.sm}>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/8 px-3 py-1.5 text-xs font-bold tracking-[0.12em] text-primary uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" /> Espace citoyen
            </div>
            <h1 className="max-w-xl text-balance font-display text-3xl leading-[1.03] font-extrabold sm:text-4xl">
              Bonjour, {prenom}.<br />
              <span className="text-primary">Votre vigilance compte.</span>
            </h1>
            <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-muted-foreground">
              Signalez un dépôt sauvage en quelques instants et suivez son traitement par votre
              mairie.
            </p>
          </Reveal>

          <Reveal
            delay={motionTokens.duration.fast}
            distance={motionTokens.distance.sm}
            className="rounded-3xl bg-primary p-6 text-primary-foreground shadow-raised sm:p-7"
          >
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary-foreground/15">
              <Plus className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-xl font-extrabold text-balance">
              Un nouveau dépôt à signaler ?
            </h2>
            <p className="mt-2 text-sm leading-6 text-primary-foreground">
              Choisissez votre commune, puis ajoutez une photo et votre position.
            </p>
            <div className="mt-4 space-y-1.5 text-left">
              <Label htmlFor="commune-intervention" className="text-primary-foreground">
                Votre commune d'intervention
              </Label>
              <select
                id="commune-intervention"
                required
                aria-invalid={tentativeCommune && !commune}
                aria-describedby={
                  tentativeCommune && !commune
                    ? "commune-intervention-aide commune-intervention-erreur"
                    : "commune-intervention-aide"
                }
                value={commune}
                onChange={(e) => {
                  const valeur = e.target.value as CommuneAbidjan | "";
                  setCommune(valeur);
                  enregistrerCommune(valeur);
                }}
                className="border-input focus-visible:ring-ring flex h-11 w-full rounded-xl border bg-card px-3 text-sm text-foreground shadow-sm focus-visible:ring-2 focus-visible:outline-none"
              >
                <option value="">Choisissez votre commune</option>
                {COMMUNES_ABIDJAN.map((nom) => (
                  <option key={nom} value={nom}>
                    {nom}
                  </option>
                ))}
              </select>
              <p id="commune-intervention-aide" className="text-xs text-primary-foreground">
                Obligatoire pour orienter votre signalement vers la bonne mairie.
              </p>
              {tentativeCommune && !commune && (
                <p id="commune-intervention-erreur" role="alert" className="text-xs font-semibold">
                  Sélectionnez une commune pour continuer.
                </p>
              )}
            </div>
            {commune ? (
              <Button
                asChild
                size="lg"
                className="mt-5 h-12 w-full rounded-xl bg-card font-bold text-primary shadow-sm hover:bg-card/90 active:scale-[0.98]"
              >
                <Link to="/citoyen/nouveau">
                  Créer un signalement <ArrowUpRight className="size-4" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                aria-disabled
                aria-describedby="commune-intervention-aide"
                onClick={exigerCommune}
                className="mt-5 h-12 w-full rounded-xl bg-card font-bold text-primary shadow-sm aria-disabled:opacity-60"
              >
                Créer un signalement <ArrowUpRight className="size-4" />
              </Button>
            )}
          </Reveal>
        </div>
      </section>

      <section
        aria-label="Suivi et récompenses"
        className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_0.95fr]"
      >
        <Reveal
          delay={motionTokens.duration.normal}
          distance={motionTokens.distance.sm}
          className="flex flex-col rounded-3xl border bg-card p-5 shadow-surface sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-primary">
                <ClipboardList className="size-4" aria-hidden="true" /> Mon activité
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Gardez un œil sur les signalements en cours de traitement.
              </p>
            </div>
            <div className="shrink-0 rounded-2xl bg-secondary px-4 py-3 text-right">
              <p className="font-display text-2xl leading-none font-extrabold tabular-nums">
                {isLoading ? "—" : data.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-secondary-foreground">
                signalement{data.length > 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-3 border-t pt-4 text-sm">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Award className="size-4" aria-hidden="true" />
            </span>
            <p className="text-muted-foreground">
              <span className="font-bold text-foreground tabular-nums">
                {isLoading ? "—" : signalementsActifs}
              </span>{" "}
              en cours de suivi
            </p>
          </div>
        </Reveal>

        <Reveal
          delay={motionTokens.duration.normal + motionTokens.duration.fast}
          distance={motionTokens.distance.sm}
          className="flex flex-col rounded-3xl border border-accent-soft bg-accent-soft p-5 shadow-surface sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-accent-soft-foreground">
                <Gift className="size-4" aria-hidden="true" /> Mes récompenses
              </div>
              <p className="mt-2 text-sm leading-6 text-accent-soft-foreground">
                {soldeDisponible
                  ? "Points crédités pour vos signalements validés."
                  : "Votre solde s’affichera dès que le programme de points sera disponible."}
              </p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card/80 text-accent-soft-foreground shadow-sm">
              <Award className="size-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-auto flex items-end justify-between gap-4 border-t border-accent-soft/30 pt-4">
            <div>
              <p className="text-xs font-bold tracking-[0.1em] text-accent-soft-foreground uppercase">
                Solde
              </p>
              <p className="mt-1 font-display text-3xl leading-none font-extrabold tabular-nums text-accent-soft-foreground">
                {soldeDisponible ? new Intl.NumberFormat("fr-FR").format(points ?? 0) : "—"}{" "}
                <span className="text-base">points</span>
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl border-accent/30 bg-card/75 px-4 font-bold text-accent-soft-foreground hover:bg-card"
              disabled
              aria-label="Échange disponible avec le programme de récompenses"
              title="L’échange sera disponible avec le programme de récompenses."
            >
              Échanger <ArrowUpRight className="size-4" />
            </Button>
          </div>
        </Reveal>
      </section>

      <section aria-labelledby="signalements-title" className="mt-10">
        <Reveal
          delay={motionTokens.duration.slow}
          distance={motionTokens.distance.sm}
          className="mb-5 flex flex-wrap items-end justify-between gap-3"
        >
          <div>
            <p className="text-sm font-bold text-primary">Suivi</p>
            <h2
              id="signalements-title"
              className="mt-1 text-balance font-display text-2xl font-extrabold"
            >
              Mes signalements
            </h2>
          </div>
          {!isLoading && data.length > 0 && (
            <p className="text-sm text-muted-foreground">Les plus récents en premier</p>
          )}
        </Reveal>

        {isLoading ? (
          <div
            aria-label="Chargement des signalements"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl border bg-card" />
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-4 rounded-2xl border border-destructive/25 bg-card p-6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <CircleAlert className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold">Impossible de charger vos signalements</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {error instanceof Error ? error.message : "Réessayez dans un instant."}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={isFetching ? "size-4 animate-spin" : "size-4"} /> Réessayer
            </Button>
          </div>
        ) : data.length === 0 ? (
          <div className="rounded-3xl border border-dashed bg-card px-6 py-12 text-center sm:px-10">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <ClipboardList className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-xl font-extrabold">Votre suivi commencera ici</h3>
            <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-6 text-muted-foreground">
              Vous n’avez pas encore envoyé de signalement. Une photo et votre position suffisent
              pour commencer.
            </p>
            {commune ? (
              <Button
                asChild
                className="mt-5 min-h-11 rounded-xl px-5 font-bold active:scale-[0.98]"
              >
                <Link to="/citoyen/nouveau">
                  <Plus /> Signaler un dépôt
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                aria-disabled
                aria-describedby="commune-intervention-aide"
                onClick={exigerCommune}
                className="mt-5 min-h-11 rounded-xl px-5 font-bold aria-disabled:opacity-60"
              >
                <Plus /> Signaler un dépôt
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((signalement, i) => (
              <Reveal
                key={signalement.id}
                delay={Math.min(i, 5) * 0.06}
                distance={motionTokens.distance.sm}
                className="h-full"
              >
                <SignalementCarte s={signalement} />
              </Reveal>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
