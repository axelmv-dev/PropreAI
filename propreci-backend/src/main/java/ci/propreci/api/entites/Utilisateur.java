package ci.propreci.api.entites;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "utilisateurs")
public class Utilisateur {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "auth_user_id", unique = true)
    private UUID authUserId;
    @Column(nullable = false, length = 150)
    private String nom;
    @Column(nullable = false, length = 255)
    private String email;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Role role;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "mairie_id")
    private Mairie mairie;
    @Column(nullable = false)
    private boolean actif = true;
    @Column(name = "email_verifie", nullable = false)
    private boolean emailVerifie = false;
    @Column(name = "date_creation", nullable = false)
    private Instant dateCreation = Instant.now();

    public Long getId() { return id; }
    public UUID getAuthUserId() { return authUserId; }
    public void setAuthUserId(UUID authUserId) { this.authUserId = authUserId; }
    public String getNom() { return nom; }
    public void setNom(String nom) { this.nom = nom; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public Mairie getMairie() { return mairie; }
    public void setMairie(Mairie mairie) { this.mairie = mairie; }
    public boolean isActif() { return actif; }
    public void setActif(boolean actif) { this.actif = actif; }
    public boolean isEmailVerifie() { return emailVerifie; }
    public void setEmailVerifie(boolean emailVerifie) { this.emailVerifie = emailVerifie; }
    public Instant getDateCreation() { return dateCreation; }
}
