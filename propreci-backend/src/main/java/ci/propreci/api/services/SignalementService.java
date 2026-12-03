package ci.propreci.api.services;

import ci.propreci.api.config.PropreciProperties;
import ci.propreci.api.depots.MairieDepot;
import ci.propreci.api.depots.SignalementDepot;
import ci.propreci.api.depots.UtilisateurDepot;
import ci.propreci.api.dto.Dtos.*;
import ci.propreci.api.entites.*;
import ci.propreci.api.erreurs.ApiException;
import ci.propreci.api.security.UtilisateurConnecte;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class SignalementService {
    private final SignalementDepot signalements;
    private final MairieDepot mairies;
    private final UtilisateurDepot utilisateurs;
    private final StockagePhotoService photos;
    private final double rayonDoublonMetres;

    public SignalementService(SignalementDepot signalements, MairieDepot mairies, UtilisateurDepot utilisateurs,
                              StockagePhotoService photos, PropreciProperties props) {
        this.signalements = signalements;
        this.mairies = mairies;
        this.utilisateurs = utilisateurs;
        this.photos = photos;
        this.rayonDoublonMetres = props.doublon().rayonMetres();
    }

    /** Isolation des données : un citoyen voit les siens, un responsable ceux de SA mairie uniquement. */
    @Transactional(readOnly = true)
    public List<SignalementDto> lister(UtilisateurConnecte u) {
        List<Signalement> liste = switch (u.role()) {
            case CITOYEN -> signalements.findByCitoyenIdOrderByDateCreationDesc(u.id());
            case RESPONSABLE_MAIRIE -> signalements.findByMairieIdOrderByDateCreationDesc(exigerMairie(u));
        };
        return liste.stream().map(SignalementDto::de).toList();
    }

    @Transactional(readOnly = true)
    public SignalementDto detail(Long id, UtilisateurConnecte u) {
        Signalement s = trouver(id);
        verifierAcces(s, u);
        return SignalementDto.de(s);
    }

    /** Signalements encore ouverts (SIGNALE ou EN_COURS) à moins de 50 m du point. */
    @Transactional(readOnly = true)
    public List<SignalementDto> verifierDoublons(double latitude, double longitude) {
        return doublonsProches(latitude, longitude).stream().map(SignalementDto::de).toList();
    }

    @Transactional
    public SignalementDto creer(NouveauSignalementRequest r, MultipartFile photo, UtilisateurConnecte u) {
        Utilisateur citoyen = utilisateurs.findById(u.id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable"));
        String photoUrl = photos.enregistrer(photo);

        Signalement s = new Signalement();
        s.setDescription(r.description().trim());
        s.setPhotoUrl(photoUrl);
        s.setLatitude(r.latitude());
        s.setLongitude(r.longitude());
        s.setStatut(Statut.SIGNALE);
        s.setCitoyen(citoyen);
        s.setMairie(mairiePour(r.commune(), r.latitude(), r.longitude()).orElse(null));
        s.setDoublonDe(doublonsProches(r.latitude(), r.longitude()).stream().findFirst().orElse(null));
        s.ajouterHistorique(Statut.SIGNALE, null, citoyen);
        return SignalementDto.de(signalements.save(s));
    }

    /**
     * Règles : seul le responsable de la mairie concernée peut agir ;
     * SIGNALE -> EN_COURS | RESOLU | REJETE, EN_COURS -> RESOLU | REJETE ; RESOLU et REJETE sont définitifs.
     */
    @Transactional
    public SignalementDto changerStatut(Long id, ChangementStatutRequest r, UtilisateurConnecte u) {
        Signalement s = trouver(id);
        Long mairieId = exigerMairie(u);
        if (s.getMairie() == null || !Objects.equals(s.getMairie().getId(), mairieId))
            throw new ApiException(HttpStatus.FORBIDDEN, "Ce signalement n'appartient pas à votre mairie");
        if (s.getStatut().estCloture())
            throw new ApiException(HttpStatus.CONFLICT, "Ce signalement est déjà clôturé");
        if (r.statut() == Statut.SIGNALE || r.statut() == s.getStatut())
            throw new ApiException(HttpStatus.BAD_REQUEST, "Changement de statut non autorisé");

        Utilisateur auteur = utilisateurs.getReferenceById(u.id());
        String commentaire = r.commentaire() == null || r.commentaire().isBlank() ? null : r.commentaire().trim();
        s.setStatut(r.statut());
        s.ajouterHistorique(r.statut(), commentaire, auteur);
        return SignalementDto.de(signalements.saveAndFlush(s));
    }

    // ---------- Outils internes ----------

    private Signalement trouver(Long id) {
        return signalements.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Signalement introuvable"));
    }

    private void verifierAcces(Signalement s, UtilisateurConnecte u) {
        boolean autorise = switch (u.role()) {
            case CITOYEN -> Objects.equals(s.getCitoyen().getId(), u.id());
            case RESPONSABLE_MAIRIE -> s.getMairie() != null && Objects.equals(s.getMairie().getId(), u.mairieId());
        };
        if (!autorise) throw new ApiException(HttpStatus.FORBIDDEN, "Accès refusé à ce signalement");
    }

    private static Long exigerMairie(UtilisateurConnecte u) {
        if (u.mairieId() == null) throw new ApiException(HttpStatus.FORBIDDEN, "Aucune mairie associée à ce compte");
        return u.mairieId();
    }

    /** La commune choisie oriente le signalement ; à défaut, on replie sur la couverture GPS. */
    Optional<Mairie> mairiePour(String commune, double lat, double lng) {
        if (commune != null && !commune.isBlank()) {
            Optional<Mairie> parCommune = mairies.findByCommuneIgnoreCase(commune.trim());
            if (parCommune.isPresent()) return parCommune;
        }
        return mairieCouvrant(lat, lng);
    }

    /** Mairie dont la zone contient le point ; la plus proche si plusieurs zones se chevauchent. */
    Optional<Mairie> mairieCouvrant(double lat, double lng) {
        return mairies.findAll().stream()
                .filter(m -> Geo.distanceMetres(m.getLatitude(), m.getLongitude(), lat, lng) <= m.getRayonKm() * 1000)
                .min(Comparator.comparingDouble(m -> Geo.distanceMetres(m.getLatitude(), m.getLongitude(), lat, lng)));
    }

    private List<Signalement> doublonsProches(double lat, double lng) {
        double dLat = Geo.degresLatitude(rayonDoublonMetres);
        double dLng = Geo.degresLongitude(rayonDoublonMetres, lat);
        return signalements.findByStatutInAndLatitudeBetweenAndLongitudeBetweenOrderByDateCreationAsc(
                        EnumSet.of(Statut.SIGNALE, Statut.EN_COURS), lat - dLat, lat + dLat, lng - dLng, lng + dLng)
                .stream()
                .filter(s -> Geo.distanceMetres(s.getLatitude(), s.getLongitude(), lat, lng) <= rayonDoublonMetres)
                .toList();
    }
}
