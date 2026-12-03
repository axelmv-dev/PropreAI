import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Recycle } from "lucide-react";
import type { ReactNode } from "react";
import { clearSession, getSession } from "@/auth/session";
import { Button } from "@/components/ui/button";

export function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex min-h-11 items-center gap-2.5 font-display text-xl font-extrabold text-primary"
    >
      <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
        <Recycle className="size-4" aria-hidden="true" />
      </span>
      PropreCI
    </Link>
  );
}

export function AppShell({
  titre,
  description,
  children,
  actions,
}: {
  titre?: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const u = getSession()?.utilisateur;

  async function deconnexion() {
    await qc.cancelQueries();
    qc.clear();
    clearSession();
    navigate({ to: "/connexion", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#contenu"
        className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50"
      >
        Aller au contenu
      </a>
      <header className="sticky top-0 z-10 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            {u?.nom && (
              <>
                <span
                  className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                  aria-hidden="true"
                >
                  {u.nom.charAt(0).toUpperCase()}
                </span>
                <span className="hidden text-sm font-medium text-muted-foreground sm:inline">
                  {u.nom}
                </span>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-11 rounded-full"
              onClick={deconnexion}
              aria-label="Se déconnecter"
            >
              <LogOut aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>
      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 sm:px-6 sm:py-10"
      >
        {(titre || description || actions) && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              {titre && (
                <h1 className="text-balance text-3xl font-extrabold sm:text-4xl">{titre}</h1>
              )}
              {description && (
                <p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground sm:text-base">
                  {description}
                </p>
              )}
            </div>
            {actions}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
