package ci.propreci.api.entites;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "signalements")
public class Signalement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;
    @Column(name = "photo_url", nullable = false, length = 500)
    private String photoUrl;
    @Column(nullable = false)
    private double latitude;
    @Column(nullable = false)
    private double longitude;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Statut statut = Statut.SIGNALE;
    /** Mairie dont la zone couvre le point ; nulle si aucune. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mairie_id")
    private Mairie mairie;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "citoyen_id", nullable = false)
    private Utilisateur citoyen;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "doublon_de_id")
    private Signalement doublonDe;
    @Column(name = "date_creation", nullable = false)
    private Instant dateCreation = Instant.now();
    @OneToMany(mappedBy = "signalement", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("date ASC")
    private List<HistoriqueStatut> historique = new ArrayList<>();

    public void ajouterHistorique(Statut statut, String commentaire, Utilisateur auteur) {
        historique.add(new HistoriqueStatut(this, statut, commentaire, auteur));
    }

    public Long getId() { return id; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public double getLatitude() { return latitude; }
    public void setLatitude(double latitude) { this.latitude = latitude; }
    public double getLongitude() { return longitude; }
    public void setLongitude(double longitude) { this.longitude = longitude; }
    public Statut getStatut() { return statut; }
    public void setStatut(Statut statut) { this.statut = statut; }
    public Mairie getMairie() { return mairie; }
    public void setMairie(Mairie mairie) { this.mairie = mairie; }
    public Utilisateur getCitoyen() { return citoyen; }
    public void setCitoyen(Utilisateur citoyen) { this.citoyen = citoyen; }
    public Signalement getDoublonDe() { return doublonDe; }
    public void setDoublonDe(Signalement doublonDe) { this.doublonDe = doublonDe; }
    public Instant getDateCreation() { return dateCreation; }
    public List<HistoriqueStatut> getHistorique() { return historique; }
}
