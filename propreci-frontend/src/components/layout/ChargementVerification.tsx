import { Recycle } from "lucide-react";
import { Logo } from "@/components/layout/AppShell";

export function ChargementVerification({
  message = "Vérification de votre adresse e-mail…",
}: {
  message?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <Logo />
      <div className="relative grid size-24 place-items-center rounded-full bg-primary/10">
        <span className="absolute inset-0 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <Recycle className="size-10 text-primary" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-xl font-bold">Nettoyage en cours…</p>
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      </div>
    </div>
  );
}
