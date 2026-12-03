package ci.propreci.api.services;

/** Calculs de distance (formule de Haversine), identiques à src/lib/geo.ts du frontend. */
public final class Geo {
    private static final double RAYON_TERRE_M = 6_371_000;

    private Geo() {}

    public static double distanceMetres(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * RAYON_TERRE_M * Math.asin(Math.sqrt(a));
    }

    /** Écart en degrés de latitude correspondant à une distance en mètres. */
    public static double degresLatitude(double metres) {
        return metres / 111_320d;
    }

    /** Écart en degrés de longitude correspondant à une distance en mètres, à une latitude donnée. */
    public static double degresLongitude(double metres, double latitude) {
        return metres / (111_320d * Math.max(Math.cos(Math.toRadians(latitude)), 0.01));
    }
}
