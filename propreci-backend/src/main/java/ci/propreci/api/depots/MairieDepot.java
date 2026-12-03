package ci.propreci.api.depots;

import ci.propreci.api.entites.Mairie;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MairieDepot extends JpaRepository<Mairie, Long> {
    Optional<Mairie> findByCommuneIgnoreCase(String commune);
}
