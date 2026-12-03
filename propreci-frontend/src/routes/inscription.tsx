import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { toast } from "sonner";
import { register, renvoyerVerification } from "@/api/auth.api";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/inscription")({
  head: () => ({
    meta: [
      { title: "Créer un compte — PropreCI" },
      {
        name: "description",
        content: "Créez votre compte citoyen pour signaler les dépôts sauvages.",
      },
      { property: "og:title", content: "Créer un compte — PropreCI" },
      { property: "og:description", content: "Rejoignez PropreCI en tant que citoyen." },
    ],
  }),
  component: Inscription,
});

function Inscription() {
  const [f, setF] = useState({ nom: "", email: "", mdp: "" });
  const [chargement, setChargement] = useState(false);
  const [renvoi, setRenvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  async function soumettre(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (f.mdp.length < 8) {
      const message = "Le mot de passe doit contenir au moins 8 caractères";
      setErreur(message);
      document.getElementById("mdp")?.focus();
      return;
    }
    setChargement(true);
    try {
      const resultat = await register(f.nom, f.email, f.mdp);
      setConfirmation(resultat.message);
      toast.success("Compte créé. Vérifiez votre adresse e-mail.");
    } catch (err) {
      const message = (err as Error).message;
      setErreur(message);
      toast.error(message);
    } finally {
      setChargement(false);
    }
  }

  async function renvoyerLien() {
    setErreur(null);
    setRenvoi(true);
    try {
      const resultat = await renvoyerVerification(f.email);
      toast.success(resultat.message);
    } catch (err) {
      const message = (err as Error).message;
      setErreur(message);
      toast.error(message);
    } finally {
      setRenvoi(false);
    }
  }

  if (confirmation) {
    return (
      <AuthLayout
        surtitre="Espace citoyen"
        titre="Vérifiez votre e-mail"
        description="Une dernière étape avant de pouvoir signaler un dépôt."
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-5 text-pretty leading-6 text-muted-foreground">{confirmation}</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Ouvrez le lien envoyé à{" "}
          <strong className="font-semibold text-foreground">{f.email}</strong>, puis revenez vous
          connecter.
        </p>
        {erreur && (
          <p
            role="alert"
            className="mt-5 rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
          >
            {erreur}
          </p>
        )}
        <div className="mt-6 space-y-2">
          <Button asChild size="lg" className="min-h-12 w-full rounded-xl font-bold">
            <Link to="/connexion">Aller à la connexion</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full rounded-xl"
            disabled={renvoi}
            onClick={renvoyerLien}
          >
            {renvoi ? "Envoi…" : "Renvoyer le lien de vérification"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 w-full rounded-xl"
            onClick={() => setConfirmation(null)}
          >
            Utiliser une autre adresse
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      surtitre="Espace citoyen"
      titre="Créer un compte citoyen"
      description="Quelques informations pour suivre vos signalements et leur traitement."
      pied={
        <p>
          Déjà inscrit ?{" "}
          <Link
            to="/connexion"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      }
    >
      <form onSubmit={soumettre} className="space-y-4" aria-busy={chargement}>
        <div className="space-y-1.5">
          <Label htmlFor="nom">Nom complet</Label>
          <Input
            id="nom"
            autoComplete="name"
            required
            value={f.nom}
            onChange={(e) => setF({ ...f, nom: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Adresse e-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mdp">Mot de passe</Label>
          <Input
            id="mdp"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            aria-invalid={Boolean(erreur)}
            aria-describedby={erreur ? "inscription-erreur" : "mdp-aide"}
            value={f.mdp}
            onChange={(e) => setF({ ...f, mdp: e.target.value })}
          />
          <p id="mdp-aide" className="text-xs text-muted-foreground">
            Au moins 8 caractères.
          </p>
          {erreur && (
            <p
              id="inscription-erreur"
              role="alert"
              className="rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
            >
              {erreur}
            </p>
          )}
        </div>
        <Button
          type="submit"
          size="lg"
          className="min-h-12 w-full rounded-xl font-bold"
          disabled={chargement}
        >
          Créer mon compte
        </Button>
      </form>
    </AuthLayout>
  );
}
