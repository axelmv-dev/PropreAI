import type { Session, Utilisateur } from "@/types";
import { API_URL, http, HttpError } from "./http";

export interface InscriptionResponse {
  message: string;
}

export function login(email: string, motDePasse: string): Promise<Session> {
  return http<Session>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, motDePasse }),
  });
}

export function register(
  nom: string,
  email: string,
  motDePasse: string,
): Promise<InscriptionResponse> {
  return http<InscriptionResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ nom, email, motDePasse }),
  });
}

export function verifyEmail(
  token: string,
  type = "email",
  email?: string,
): Promise<InscriptionResponse> {
  return http<InscriptionResponse>("/api/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token, type, email }),
  });
}

export function renvoyerVerification(email: string): Promise<InscriptionResponse> {
  return http<InscriptionResponse>("/api/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function getMe(token: string): Promise<Utilisateur> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new HttpError(0, "Impossible de contacter le serveur.");
  }
  if (!res.ok) throw new HttpError(res.status, "Session Supabase invalide");
  return (await res.json()) as Utilisateur;
}
