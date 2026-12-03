package ci.propreci.api.entites;

import jakarta.persistence.*;

@Entity
@Table(name = "mairies")
public class Mairie {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 150)
    private String nom;
    @Column(nullable = false, length = 100)
    private String commune;
    @Column(nullable = false)
    private double latitude;
    @Column(nullable = false)
    private double longitude;
    @Column(name = "rayon_km", nullable = false)
    private double rayonKm;

    public Long getId() { return id; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getCommune() { return commune; }
    public void setCommune(String commune) { this.commune = commune; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public double getRayonKm() { return rayonKm; }
    public void setRayonKm(double rayonKm) { this.rayonKm = rayonKm; }
}
