export const COMMUNES_ABIDJAN = [
  "Abobo",
  "Adjamé",
  "Anyama",
  "Attécoubé",
  "Bingerville",
  "Cocody",
  "Koumassi",
  "Marcory",
  "Plateau",
  "Port-Bouët",
  "Songon",
  "Treichville",
  "Yopougon",
] as const;

export type CommuneAbidjan = (typeof COMMUNES_ABIDJAN)[number];

export const CLE_COMMUNE = "propreci.commune";

export function lireCommune(): CommuneAbidjan | "" {
  if (typeof window === "undefined") return "";
  try {
    const valeur = window.sessionStorage.getItem(CLE_COMMUNE);
    return COMMUNES_ABIDJAN.find((commune) => commune === valeur) ?? "";
  } catch {
    return "";
  }
}

export function enregistrerCommune(commune: CommuneAbidjan | "") {
  if (typeof window === "undefined") return;
  try {
    if (commune) window.sessionStorage.setItem(CLE_COMMUNE, commune);
    else window.sessionStorage.removeItem(CLE_COMMUNE);
  } catch {
    return;
  }
}
