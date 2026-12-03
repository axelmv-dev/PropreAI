export function distanceMetres(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export const RAYON_DOUBLON_M = 50;

/** Signalements encore ouverts à moins de RAYON_DOUBLON_M du point (miroir local de la règle Spring Boot). */
export function trouverDoublons<T extends { latitude: number; longitude: number; statut: string }>(
  items: T[],
  lat: number,
  lng: number,
): T[] {
  return items.filter(
    (s) =>
      s.statut !== "RESOLU" &&
      s.statut !== "REJETE" &&
      distanceMetres(s.latitude, s.longitude, lat, lng) <= RAYON_DOUBLON_M,
  );
}
