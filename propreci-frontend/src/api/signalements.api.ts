import type { Signalement, Statut } from "@/types";
import { http } from "./http";

/** Le backend filtre selon le rôle du JWT : citoyen = les siens, mairie = sa mairie. */
export function listerSignalements(): Promise<Signalement[]> {
  return http<Signalement[]>("/api/signalements");
}

export function verifierDoublons(latitude: number, longitude: number): Promise<Signalement[]> {
  return http<Signalement[]>("/api/signalements/verifier-doublons", {
    method: "POST",
    body: JSON.stringify({ latitude, longitude }),
  });
}

export interface NouveauSignalement {
  description: string;
  photo: File;
  photoApercu: string;
  latitude: number;
  longitude: number;
  commune?: string;
}

export function creerSignalement(n: NouveauSignalement): Promise<Signalement> {
  const fd = new FormData();
  fd.append("photo", n.photo);
  fd.append(
    "donnees",
    new Blob(
      [
        JSON.stringify({
          description: n.description,
          latitude: n.latitude,
          longitude: n.longitude,
          commune: n.commune,
        }),
      ],
      { type: "application/json" },
    ),
  );
  return http<Signalement>("/api/signalements", { method: "POST", body: fd });
}

export function changerStatut(
  id: number,
  statut: Statut,
  commentaire: string,
): Promise<Signalement> {
  return http<Signalement>(`/api/signalements/${id}/statut`, {
    method: "PATCH",
    body: JSON.stringify({ statut, commentaire }),
  });
}
