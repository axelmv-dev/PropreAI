package ci.propreci.api.controleurs;

import ci.propreci.api.dto.Dtos.*;
import ci.propreci.api.security.UtilisateurConnecte;
import ci.propreci.api.services.SignalementService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/signalements")
public class SignalementControleur {
    private final SignalementService service;

    public SignalementControleur(SignalementService service) {
        this.service = service;
    }

    /** GET /api/signalements : filtré selon le rôle du jeton. */
    @GetMapping
    public List<SignalementDto> lister(@AuthenticationPrincipal UtilisateurConnecte u) {
        return service.lister(u);
    }

    @GetMapping("/{id}")
    public SignalementDto detail(@PathVariable Long id, @AuthenticationPrincipal UtilisateurConnecte u) {
        return service.detail(id, u);
    }

    /** POST /api/signalements/verifier-doublons  { latitude, longitude } -> Signalement[] (CITOYEN) */
    @PostMapping("/verifier-doublons")
    public List<SignalementDto> verifierDoublons(@Valid @RequestBody CoordonneesRequest r) {
        return service.verifierDoublons(r.latitude(), r.longitude());
    }

    /**
     * POST /api/signalements (multipart/form-data, CITOYEN)
     *   partie "photo"   : fichier image
     *   partie "donnees" : JSON { description, latitude, longitude } (Content-Type application/json)
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public SignalementDto creer(@RequestPart("photo") MultipartFile photo,
                                @Valid @RequestPart("donnees") NouveauSignalementRequest donnees,
                                @AuthenticationPrincipal UtilisateurConnecte u) {
        return service.creer(donnees, photo, u);
    }

    /** PATCH /api/signalements/{id}/statut  { statut, commentaire } (RESPONSABLE_MAIRIE de la mairie concernée) */
    @PatchMapping("/{id}/statut")
    public SignalementDto changerStatut(@PathVariable Long id, @Valid @RequestBody ChangementStatutRequest r,
                                        @AuthenticationPrincipal UtilisateurConnecte u) {
        return service.changerStatut(id, r, u);
    }
}
