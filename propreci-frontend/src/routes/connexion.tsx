import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { getMe, login, verifyEmail } from "@/api/auth.api";
import { setSession } from "@/auth/session";
import { ChargementVerification } from "@/components/layout/ChargementVerification";
import { ESPACE_PAR_ROLE } from "@/lib/statuts";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/connexion")({
  head: () => ({
    meta: [
      { title: "Connexion — PropreCI" },
      {
        name: "description",
        content: "Connectez-vous à PropreCI pour signaler ou traiter les dépôts sauvages.",
      },
      { property: "og:title", content: "Connexion — PropreCI" },
      { property: "og:description", content: "Accédez à votre espace PropreCI." },
    ],
  }),
  component: Connexion,
});

function Connexion() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [chargement, setChargement] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [verificationEnCours, setVerificationEnCours] = useState(false);

  useEffect(() => {
    let actif = true;
    async function traiterRetourSupabase() {
      if (typeof window === "undefined") return;
      const recherche = new URLSearchParams(window.location.search);
      const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const token = fragment.get("access_token");

      if (token) {
        setVerificationEnCours(true);
        try {
          const erreur = recherche.get("error") ?? fragment.get("error");
          if (erreur) {
            setNotice("La vérification a échoué. Demandez un nouveau lien depuis l'inscription.");
            return;
          }
          const utilisateur = await getMe(token);
          if (!actif) return;
          setSession({
            token,
            refreshToken: fragment.get("refresh_token") ?? "",
            expiresIn: Number(fragment.get("expires_in") ?? 0),
            utilisateur,
          });
          window.history.replaceState(null, "", window.location.pathname);
          navigate({ to: ESPACE_PAR_ROLE[utilisateur.role], replace: true });
        } catch (err) {
          if (actif) setNotice((err as Error).message);
        } finally {
          if (actif) setVerificationEnCours(false);
        }
        return;
      }

      const tokenVerification = recherche.get("token");
      if (tokenVerification) {
        setVerificationEnCours(true);
        try {
          const resultat = await verifyEmail(tokenVerification, recherche.get("type") ?? "email");
          if (actif) setNotice(resultat.message);
          window.history.replaceState(null, "", window.location.pathname);
        } catch (err) {
          if (actif) setNotice((err as Error).message);
        } finally {
          if (actif) setVerificationEnCours(false);
        }
        return;
      }

      if (recherche.get("verified") === "1") {
        setNotice("Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter.");
      } else if (recherche.get("verified") === "0") {
        setNotice("Lien de vérification invalide ou expiré. Demandez-en un nouveau.");
      }
    }
    void traiterRetourSupabase();
    return () => {
      actif = false;
    };
  }, [navigate]);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    setChargement(true);
    try {
      const s = await login(email, mdp);
      setSession(s);
      navigate({ to: ESPACE_PAR_ROLE[s.utilisateur.role] });
    } catch (err) {
      const message = (err as Error).message;
      setErreur(message);
      toast.error(message);
    } finally {
      setChargement(false);
    }
  }

  if (verificationEnCours) {
    return <ChargementVerification message="Finalisation de la vérification…" />;
  }

  return (
    <AuthLayout
      titre="Connexion"
      description="Retrouvez vos signalements ou traitez ceux de votre mairie."
      pied={
        <p>
          Pas encore de compte ?{" "}
          <Link
            to="/inscription"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Créer un compte citoyen
          </Link>
        </p>
      }
    >
      {notice && (
        <p
          role="status"
          aria-live="polite"
          className="mb-5 rounded-xl border bg-muted/50 p-3 text-pretty text-sm leading-6 text-muted-foreground"
        >
          {notice}
        </p>
      )}
      <form onSubmit={soumettre} className="space-y-4" aria-busy={chargement}>
        <div className="space-y-1.5">
          <Label htmlFor="email">Adresse e-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(erreur)}
            aria-describedby={erreur ? "connexion-erreur" : undefined}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mdp">Mot de passe</Label>
          <Input
            id="mdp"
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={Boolean(erreur)}
            aria-describedby={erreur ? "connexion-erreur" : undefined}
            value={mdp}
            onChange={(e) => setMdp(e.target.value)}
          />
        </div>
        {erreur && (
          <p
            id="connexion-erreur"
            role="alert"
            className="rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
          >
            {erreur}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="min-h-12 w-full rounded-xl font-bold"
          disabled={chargement}
        >
          {chargement ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
    </AuthLayout>
  );
}
