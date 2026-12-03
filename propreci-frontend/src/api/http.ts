import { clearSession, estTokenExpire, getSession, setSession } from "@/auth/session";
import type { ApiErreur, Session } from "@/types";

export const API_URL: string =
  (import.meta.env["VITE_API_URL"] as string | undefined) ?? "http://localhost:8081";

export class HttpError extends Error implements ApiErreur {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let rafraichissementEnCours: Promise<Session | null> | null = null;

function rafraichirSession(session: Session): Promise<Session | null> {
  if (!session.refreshToken) return Promise.resolve(null);
  if (rafraichissementEnCours) return rafraichissementEnCours;
  rafraichissementEnCours = fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const nouvelleSession = (await res.json()) as Session;
      setSession(nouvelleSession);
      return nouvelleSession;
    })
    .catch(() => null)
    .finally(() => {
      rafraichissementEnCours = null;
    });
  return rafraichissementEnCours;
}

function retourConnexion() {
  clearSession();
  if (typeof window !== "undefined") window.location.assign("/connexion");
}

export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  let session = getSession();
  if (session && estTokenExpire(session.token)) {
    const nouvelleSession = await rafraichirSession(session);
    if (!nouvelleSession) {
      retourConnexion();
      throw new HttpError(401, "Session expirée. Veuillez vous reconnecter.");
    }
    session = nouvelleSession;
  }

  const headers = new Headers(init.headers);
  if (session) headers.set("Authorization", `Bearer ${session.token}`);
  if (init.body && !(init.body instanceof FormData))
    headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new HttpError(
      0,
      "Impossible de contacter le serveur. Vérifiez que le backend Spring Boot est démarré.",
    );
  }

  if (res.status === 401 && session) {
    retourConnexion();
  }
  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      /* corps vide */
    }
    throw new HttpError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
