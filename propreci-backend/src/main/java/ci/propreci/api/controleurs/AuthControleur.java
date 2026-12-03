package ci.propreci.api.controleurs;

import ci.propreci.api.depots.UtilisateurDepot;
import ci.propreci.api.dto.Dtos.*;
import ci.propreci.api.erreurs.ApiException;
import ci.propreci.api.security.UtilisateurConnecte;
import ci.propreci.api.services.SupabaseAuthService;
import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/api/auth")
public class AuthControleur {
    private final SupabaseAuthService auth;
    private final UtilisateurDepot utilisateurs;
    private final String frontendUrl;

    public AuthControleur(SupabaseAuthService auth, UtilisateurDepot utilisateurs,
                          @Value("${propreci.frontend-url}") String frontendUrl) {
        this.auth = auth;
        this.utilisateurs = utilisateurs;
        this.frontendUrl = frontendUrl;
    }

    @PostMapping("/login")
    public SessionDto login(@Valid @RequestBody LoginRequest r) {
        return auth.connecter(r);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public MessageDto register(@Valid @RequestBody RegisterRequest r) {
        return auth.inscrire(r);
    }

    @PostMapping("/verify-email")
    public MessageDto verifyEmail(@Valid @RequestBody VerificationEmailRequest r) {
        return auth.verifierEmail(r);
    }

    @GetMapping("/verify-email")
    public ResponseEntity<Void> verifyEmailLink(@RequestParam(required = false) String token,
                                                @RequestParam(required = false) String type,
                                                @RequestParam(required = false) String error,
                                                @RequestParam(required = false, name = "error_description") String errorDescription) {
        if (token != null && !token.isBlank()) {
            auth.verifierEmail(new VerificationEmailRequest(token, type, null));
        }
        String suffixe = (error != null || errorDescription != null) ? "?verified=0" : "?verified=1";
        URI destination = UriComponentsBuilder.fromUriString(frontendUrl)
                .query(suffixe.substring(1)).build().toUri();
        return ResponseEntity.status(HttpStatus.FOUND).location(destination).build();
    }

    @PostMapping("/resend-verification")
    public MessageDto resendVerification(@Valid @RequestBody EmailRequest r) {
        return auth.renvoyerVerification(r);
    }

    @PostMapping("/refresh")
    public SessionDto refresh(@Valid @RequestBody RefreshRequest r) {
        return auth.rafraichir(r);
    }

    @GetMapping("/me")
    public UtilisateurDto me(@AuthenticationPrincipal UtilisateurConnecte principal) {
        if (principal == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Session expirée ou non connecté");
        return utilisateurs.findById(principal.id())
                .map(UtilisateurDto::de)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Session expirée ou non connecté"));
    }
}
