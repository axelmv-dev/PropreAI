package ci.propreci.api.depots;

import ci.propreci.api.entites.Signalement;
import ci.propreci.api.entites.Statut;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SignalementDepot extends JpaRepository<Signalement, Long> {
    List<Signalement> findByCitoyenIdOrderByDateCreationDesc(Long citoyenId);
    List<Signalement> findByMairieIdOrderByDateCreationDesc(Long mairieId);

    /** Pré-filtre rapide par rectangle ; la distance exacte est calculée ensuite en Java. */
    List<Signalement> findByStatutInAndLatitudeBetweenAndLongitudeBetweenOrderByDateCreationAsc(
            Collection<Statut> statuts, double latMin, double latMax, double lngMin, double lngMax);
}
