package ci.propreci.api.depots;

import ci.propreci.api.entites.Utilisateur;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UtilisateurDepot extends JpaRepository<Utilisateur, Long> {
    Optional<Utilisateur> findByEmailIgnoreCase(String email);
    Optional<Utilisateur> findByAuthUserId(UUID authUserId);
    boolean existsByEmailIgnoreCase(String email);
}
