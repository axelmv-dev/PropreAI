import type { Role, Statut } from "@/types";
export const STATUTS: Record<Statut, { label: string; className: string }> = {
  SIGNALE: { label: "Signalé", className: "bg-warning-soft text-warning-soft-foreground" },
  EN_COURS: { label: "En cours", className: "bg-accent-soft text-accent-soft-foreground" },
  RESOLU: { label: "Résolu", className: "bg-primary text-primary-foreground" },
  REJETE: {
    label: "Rejeté",
    className: "bg-destructive-soft text-destructive-soft-foreground",
  },
};
export const ESPACE_PAR_ROLE: Record<Role, "/citoyen" | "/mairie"> = {
  CITOYEN: "/citoyen",
  RESPONSABLE_MAIRIE: "/mairie",
};
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
