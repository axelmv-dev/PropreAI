package ci.propreci.api.dto;

import ci.propreci.api.entites.*;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

/**
 * Tous les formats JSON échangés avec le frontend (miroir exact de src/types/index.ts).
 */
public final class Dtos {
    private Dtos() {}

    // ---------- Requêtes ----------
    public record LoginRequest(
            @NotBlank(message = "L'email est obligatoire") @Email(message = "Email invalide") String email,
            @NotBlank(message = "Le mot de passe est obligatoire") String motDePasse) {}

    public record VerificationEmailRequest(
            @NotBlank String token,
            String type,
            String email) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record EmailRequest(@NotBlank @Email String email) {}

    /** Inscription publique : CITOYEN uniquement (tout champ "role" envoyé est ignoré). */
    public record RegisterRequest(
            @NotBlank(message = "Le nom est obligatoire") @Size(max = 150, message = "Nom trop long") String nom,
            @NotBlank(message = "L'email est obligatoire") @Email(message = "Email invalide") @Size(max = 180) String email,
            @NotBlank(message = "Le mot de passe est obligatoire")
            @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères") String motDePasse) {}

    public record CoordonneesRequest(
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {}

    /** Partie JSON "donnees" du multipart POST /api/signalements. */
    public record NouveauSignalementRequest(
            @NotBlank(message = "La description est obligatoire") @Size(max = 2000, message = "Description trop longue") String description,
            @NotNull(message = "Latitude manquante") @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull(message = "Longitude manquante") @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @Size(max = 100, message = "Commune trop longue") String commune) {}

    public record ChangementStatutRequest(
            @NotNull(message = "Le statut est obligatoire") Statut statut,
            @Size(max = 1000, message = "Commentaire trop long") String commentaire) {}

    // ---------- Réponses ----------
    public record UtilisateurDto(Long id, String nom, String email, Role role, Long mairieId, boolean actif) {
        public static UtilisateurDto de(Utilisateur u) {
            return new UtilisateurDto(u.getId(), u.getNom(), u.getEmail(), u.getRole(),
                    u.getMairie() != null ? u.getMairie().getId() : null, u.isActif());
        }
    }

    public record SessionDto(String token, String refreshToken, long expiresIn, UtilisateurDto utilisateur) {}
    public record MessageDto(String message) {}

    public record MairieDto(Long id, String nom, String commune, double latitude, double longitude, double rayonKm) {
        public static MairieDto de(Mairie m) {
            return new MairieDto(m.getId(), m.getNom(), m.getCommune(), m.getLatitude(), m.getLongitude(), m.getRayonKm());
        }
    }

    /** "commentaire" est omis du JSON quand il est vide (champ optionnel côté frontend). */
    public record HistoriqueDto(Statut statut, Instant date,
                                @JsonInclude(JsonInclude.Include.NON_NULL) String commentaire) {
        public static HistoriqueDto de(HistoriqueStatut h) {
            return new HistoriqueDto(h.getStatut(), h.getDate(), h.getCommentaire());
        }
    }

    public record SignalementDto(Long id, String description, String photoUrl, double latitude, double longitude,
                                 Statut statut, Long mairieId, Long citoyenId, Instant dateCreation,
                                 List<HistoriqueDto> historique, Long doublonDeId) {
        public static SignalementDto de(Signalement s) {
            return new SignalementDto(s.getId(), s.getDescription(), s.getPhotoUrl(), s.getLatitude(), s.getLongitude(),
                    s.getStatut(),
                    s.getMairie() != null ? s.getMairie().getId() : null,
                    s.getCitoyen().getId(),
                    s.getDateCreation(),
                    s.getHistorique().stream().map(HistoriqueDto::de).toList(),
                    s.getDoublonDe() != null ? s.getDoublonDe().getId() : null);
        }
    }

    public record ErreurDto(String message) {}
}
