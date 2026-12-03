import type { ReactNode } from "react";
import { Logo } from "@/components/layout/AppShell";

export function AuthLayout({
  titre,
  surtitre = "Espace citoyen et mairie",
  description,
  children,
  pied,
}: {
  titre: string;
  surtitre?: string;
  description: string;
  children: ReactNode;
  pied?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/70">
        <div className="mx-auto flex max-w-6xl px-4 py-3 sm:px-6">
          <Logo />
        </div>
      </header>
      <main
        id="contenu"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10"
      >
        <section className="rounded-3xl border bg-card p-6 shadow-surface motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 sm:p-8">
          <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">{surtitre}</p>
          <h1 className="mt-2 text-balance text-3xl font-extrabold">{titre}</h1>
          <p className="mt-2 text-pretty text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-7">{children}</div>
        </section>
        {pied && <div className="mt-6 text-center text-sm text-muted-foreground">{pied}</div>}
      </main>
    </div>
  );
}
