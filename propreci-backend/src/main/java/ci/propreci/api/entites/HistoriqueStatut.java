package ci.propreci.api.entites;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "historique_statuts")
public class HistoriqueStatut {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "signalement_id", nullable = false)
    private Signalement signalement;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Statut statut;
    @Column(nullable = false)
    private Instant date = Instant.now();
    @Column(length = 1000)
    private String commentaire;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "auteur_id")
    private Utilisateur auteur;

    protected HistoriqueStatut() {}

    HistoriqueStatut(Signalement signalement, Statut statut, String commentaire, Utilisateur auteur) {
        this.signalement = signalement;
        this.statut = statut;
        this.commentaire = commentaire;
        this.auteur = auteur;
    }

    public Long getId() { return id; }
    public Statut getStatut() { return statut; }
    public Instant getDate() { return date; }
    public String getCommentaire() { return commentaire; }
    public Utilisateur getAuteur() { return auteur; }
}
