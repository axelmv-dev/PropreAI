package ci.propreci.api.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.*;

import ci.propreci.api.config.PropreciProperties;
import ci.propreci.api.depots.MairieDepot;
import ci.propreci.api.depots.SignalementDepot;
import ci.propreci.api.depots.UtilisateurDepot;
import ci.propreci.api.dto.Dtos.ChangementStatutRequest;
import ci.propreci.api.entites.*;
import ci.propreci.api.erreurs.ApiException;
import ci.propreci.api.security.UtilisateurConnecte;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

class SignalementServiceTest {
    SignalementDepot signalements = mock(SignalementDepot.class);
    MairieDepot mairies = mock(MairieDepot.class);
    UtilisateurDepot utilisateurs = mock(UtilisateurDepot.class);
    SignalementService service;

    Mairie cocody = mairie(1L, 5.3599, -3.9870, 6);
    Mairie plateau = mairie(3L, 5.3197, -4.0167, 2);
    Utilisateur citoyen = utilisateur(2L, Role.CITOYEN, null);
    UtilisateurConnecte respCocody = new UtilisateurConnecte(3L, "cocody@propreci.ci", Role.RESPONSABLE_MAIRIE, 1L);

    @BeforeEach
    void init() {
        var props = new PropreciProperties("http://localhost:8081", null, null, null, null, new PropreciProperties.Doublon(50));
        service = new SignalementService(signalements, mairies, utilisateurs, mock(StockagePhotoService.class), props);
        when(utilisateurs.getReferenceById(any())).thenReturn(utilisateur(3L, Role.RESPONSABLE_MAIRIE, cocody));
        when(signalements.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void unResponsableNePeutPasTraiterUnSignalementDUneAutreMairie() {
        when(signalements.findById(10L)).thenReturn(Optional.of(signalement(10L, plateau, Statut.SIGNALE)));
        assertThatThrownBy(() -> service.changerStatut(10L, new ChangementStatutRequest(Statut.EN_COURS, ""), respCocody))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    void unSignalementResoluNePeutPlusChangerDeStatut() {
        when(signalements.findById(10L)).thenReturn(Optional.of(signalement(10L, cocody, Statut.RESOLU)));
        assertThatThrownBy(() -> service.changerStatut(10L, new ChangementStatutRequest(Statut.EN_COURS, ""), respCocody))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void priseEnChargeAjouteUneEntreeDHistoriqueAvecCommentaire() {
        when(signalements.findById(10L)).thenReturn(Optional.of(signalement(10L, cocody, Statut.SIGNALE)));
        var dto = service.changerStatut(10L, new ChangementStatutRequest(Statut.EN_COURS, "Équipe envoyée"), respCocody);
        assertThat(dto.statut()).isEqualTo(Statut.EN_COURS);
        assertThat(dto.historique()).hasSize(1);
        assertThat(dto.historique().get(0).commentaire()).isEqualTo("Équipe envoyée");
    }

    @Test
    void lePointEstAttribueALaMairieDontLaZoneLeCouvre() {
        when(mairies.findAll()).thenReturn(List.of(cocody, plateau));
        assertThat(service.mairieCouvrant(5.3612, -3.9781)).contains(cocody);
        assertThat(service.mairieCouvrant(7.69, -5.03)).isEmpty(); // Bouaké : aucune mairie
    }

    @Test
    void unSignalementOuvertAMoinsDe50MetresEstUnDoublon() {
        var proche = signalement(10L, cocody, Statut.SIGNALE);  // ~11 m
        proche.setLatitude(5.3613); proche.setLongitude(-3.9781);
        var loin = signalement(11L, cocody, Statut.SIGNALE);    // ~111 m
        loin.setLatitude(5.3622); loin.setLongitude(-3.9781);
        when(signalements.findByStatutInAndLatitudeBetweenAndLongitudeBetweenOrderByDateCreationAsc(
                any(), anyDouble(), anyDouble(), anyDouble(), anyDouble())).thenReturn(List.of(proche, loin));
        assertThat(service.verifierDoublons(5.3612, -3.9781)).extracting(d -> d.id()).containsExactly(10L);
    }

    // ---------- fabriques ----------
    static Mairie mairie(Long id, double lat, double lng, double rayonKm) {
        Mairie m = new Mairie();
        ReflectionTestUtils.setField(m, "id", id);
        m.setLatitude(lat); m.setLongitude(lng); m.setRayonKm(rayonKm);
        return m;
    }

    static Utilisateur utilisateur(Long id, Role role, Mairie mairie) {
        Utilisateur u = new Utilisateur();
        ReflectionTestUtils.setField(u, "id", id);
        u.setRole(role); u.setMairie(mairie);
        return u;
    }

    Signalement signalement(Long id, Mairie mairie, Statut statut) {
        Signalement s = new Signalement();
        ReflectionTestUtils.setField(s, "id", id);
        s.setMairie(mairie); s.setStatut(statut); s.setCitoyen(citoyen);
        s.setLatitude(5.3612); s.setLongitude(-3.9781);
        return s;
    }
}
