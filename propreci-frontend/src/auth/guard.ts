import { redirect } from "@tanstack/react-router";
import { getSession } from "./session";
import type { Role } from "@/types";

export function exigerRole(role: Role) {
  const s = getSession();
  if (!s) throw redirect({ to: "/connexion" });
  if (s.utilisateur.role !== role) {
    if (s.utilisateur.role === "CITOYEN") {
      throw redirect({ to: "/citoyen", search: { acces: true } });
    }
    throw redirect({ to: "/mairie", search: { acces: true } });
  }
}
