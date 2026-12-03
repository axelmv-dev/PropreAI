export type Role = "CITOYEN" | "RESPONSABLE_MAIRIE";
export type Statut = "SIGNALE" | "EN_COURS" | "RESOLU" | "REJETE";

export interface Utilisateur {
  id: number;
  nom: string;
  email: string;
  role: Role;
  mairieId: number | null;
  actif: boolean;
  /** Solde fourni par l'API lorsque le programme de récompenses est disponible. */
  points?: number;
}

export interface Mairie {
  id: number;
  nom: string;
  commune: string;
  latitude: number;
  longitude: number;
  rayonKm: number;
}

export interface HistoriqueStatut {
  statut: Statut;
  date: string;
  commentaire?: string;
}

export interface Signalement {
  id: number;
  description: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  statut: Statut;
  mairieId: number | null;
  citoyenId: number;
  dateCreation: string;
  historique: HistoriqueStatut[];
  doublonDeId: number | null;
}

export interface Session {
  token: string;
  refreshToken: string;
  expiresIn: number;
  utilisateur: Utilisateur;
}

export interface ApiErreur {
  status: number;
  message: string;
}
