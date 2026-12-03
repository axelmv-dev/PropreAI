import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Camera, MapPin, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import { getMe, verifyEmail } from "@/api/auth.api";
import { setSession } from "@/auth/session";
import { ChargementVerification } from "@/components/layout/ChargementVerification";
import { Logo } from "@/components/layout/AppShell";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { motionTokens } from "@/lib/motion-tokens";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PropreCI — Signalez les dépôts sauvages en Côte d'Ivoire" },
      {
        name: "description",
        content:
          "Photographiez un dépôt sauvage, envoyez sa position GPS : votre mairie s'en occupe.",
      },
      { property: "og:title", content: "PropreCI — Pour des quartiers propres" },
      {
        property: "og:description",
        content: "Signalez les dépôts sauvages de déchets à votre mairie en quelques secondes.",
      },
    ],
  }),
  component: Accueil,
});

const etapes = [
  {
    icon: Camera,
    titre: "Photographiez",
    texte: "Prenez le dépôt en photo depuis votre téléphone.",
  },
  { icon: MapPin, titre: "Localisez", texte: "La position GPS est ajoutée automatiquement." },
  {
    icon: ShieldCheck,
    titre: "Suivez",
    texte: "La mairie concernée traite et met à jour le statut.",
  },
];

function Accueil() {
  const navigate = useNavigate();
  const dejaTraite = useRef(false);
  const [verificationEnCours, setVerificationEnCours] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || dejaTraite.current) return;
    const recherche = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const accessToken = fragment.get("access_token");
    const jeton = recherche.get("token");
    const verifie = recherche.get("verified");
    if (!accessToken && !jeton && !verifie) return;

    dejaTraite.current = true;
    setVerificationEnCours(Boolean(accessToken || jeton));

    async function traiter() {
      try {
        if (accessToken) {
          const utilisateur = await getMe(accessToken);
          setSession({
            token: accessToken,
            refreshToken: fragment.get("refresh_token") ?? "",
            expiresIn: Number(fragment.get("expires_in") ?? 0),
            utilisateur,
          });
          toast.success(`Bienvenue ${utilisateur.nom} !`);
        } else if (jeton) {
          const resultat = await verifyEmail(
            jeton,
            recherche.get("type") ?? "email",
            recherche.get("email") ?? undefined,
          );
          toast.success(resultat.message);
        } else if (verifie === "1") {
          toast.success("Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter.");
        } else if (verifie === "0") {
          toast.error("Lien de vérification invalide ou expiré. Demandez-en un nouveau.");
        }
      } catch (err) {
        toast.error((err as Error).message);
      } finally {
        window.history.replaceState(null, "", window.location.pathname);
        setVerificationEnCours(false);
        navigate({ to: "/", replace: true });
      }
    }
    void traiter();
  }, [navigate]);

  if (verificationEnCours) return <ChargementVerification />;

  return (
    <div className="min-h-screen">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo />
          <Button asChild variant="ghost" className="min-h-11 rounded-full px-4">
            <Link to="/connexion">Connexion</Link>
          </Button>
        </div>
      </header>
      <main id="contenu">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
          <Reveal distance={motionTokens.distance.sm}>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/8 px-3 py-1.5 text-xs font-semibold text-primary">
              <MapPin className="size-3.5" aria-hidden="true" />
              Abidjan · ses 13 communes · bientôt partout en Côte d'Ivoire
            </p>
          </Reveal>
          <Reveal delay={motionTokens.duration.fast}>
            <h1 className="mt-6 max-w-4xl text-4xl leading-[1.03] font-extrabold sm:text-6xl">
              Un dépôt sauvage ? <span className="text-primary">Signalez-le.</span>
            </h1>
          </Reveal>
          <Reveal delay={motionTokens.duration.fast * 2}>
            <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
              PropreCI transmet directement votre signalement, photo et position à la mairie
              responsable.
            </p>
          </Reveal>
          <Reveal delay={motionTokens.duration.fast * 3}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-12 rounded-xl px-6 font-bold shadow-raised active:scale-[0.98]"
              >
                <Link to="/inscription">Je signale un dépôt</Link>
              </Button>
            </div>
          </Reveal>
          <Reveal delay={motionTokens.duration.fast * 4}>
            <p className="mt-5 inline-flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              Aucun formulaire papier : la mairie concernée est alertée directement.
            </p>
          </Reveal>
        </section>
        <section aria-labelledby="etapes-title" className="border-t bg-card/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <Reveal>
              <div className="max-w-xl">
                <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
                  Comment ça marche
                </p>
                <h2 id="etapes-title" className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Trois gestes, une mairie alertée
                </h2>
              </div>
            </Reveal>
            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {etapes.map((e, i) => (
                <Reveal
                  as="li"
                  key={e.titre}
                  delay={motionTokens.duration.fast * (i + 5)}
                  className="rounded-2xl border bg-background p-5 shadow-surface transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                      <e.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-muted-foreground tabular-nums">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{e.titre}</h3>
                  <p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">
                    {e.texte}
                  </p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <p>PropreCI · Pour des quartiers propres en Côte d'Ivoire.</p>
        </div>
      </footer>
    </div>
  );
}
