package ci.propreci.api.services;

import ci.propreci.api.config.PropreciProperties;
import ci.propreci.api.depots.UtilisateurDepot;
import ci.propreci.api.dto.Dtos.*;
import ci.propreci.api.entites.Utilisateur;
import ci.propreci.api.erreurs.ApiException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Service
public class SupabaseAuthService {
    private final UtilisateurDepot utilisateurs;
    private final RestClient rest;
    private final String frontendUrl;
    private final ObjectMapper json;

    public SupabaseAuthService(UtilisateurDepot utilisateurs, PropreciProperties props, ObjectMapper json) {
        this.utilisateurs = utilisateurs;
        this.frontendUrl = props.frontendUrl();
        this.json = json;
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(15));
        this.rest = RestClient.builder()
                .baseUrl(props.supabase().url() + "/auth/v1")
                .requestFactory(requestFactory)
                .defaultHeader("apikey", props.supabase().anonKey())
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + props.supabase().anonKey())
                .build();
    }

    public SessionDto connecter(LoginRequest r) {
        Map<String, Object> body = poster("/token?grant_type=password",
                Map.of("email", r.email().trim().toLowerCase(), "password", r.motDePasse()));
        String token = (String) body.get("access_token");
        if (token == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Email ou mot de passe incorrect");
        return session(body);
    }

    public SessionDto rafraichir(RefreshRequest r) {
        Map<String, Object> body = poster("/token?grant_type=refresh_token",
                Map.of("refresh_token", r.refreshToken()));
        return session(body);
    }

    public MessageDto inscrire(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        String redirect = frontendUrl.replaceAll("/$", "");
        Map<String, Object> corps = Map.of(
                "email", email,
                "password", r.motDePasse(),
                "data", Map.of("nom", r.nom().trim()));
        poster("/signup?redirect_to=" + java.net.URLEncoder.encode(redirect, java.nio.charset.StandardCharsets.UTF_8), corps);
        return new MessageDto("Un lien de vérification a été envoyé à " + email);
    }

    public MessageDto verifierEmail(VerificationEmailRequest r) {
        String type = (r.type() == null || r.type().isBlank()) ? "email" : r.type();
        Map<String, Object> corps;
        if (r.email() != null && !r.email().isBlank()) {
            corps = Map.of("email", r.email().trim().toLowerCase(), "token", r.token(), "type", type);
        } else {
            corps = Map.of("token_hash", r.token(), "type", type);
        }
        poster("/verify", corps);
        return new MessageDto("Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter.");
    }

    public MessageDto renvoyerVerification(EmailRequest r) {
        poster("/resend", Map.of("email", r.email().trim().toLowerCase(), "type", "signup"));
        return new MessageDto("Un nouveau lien de vérification a été envoyé.");
    }

    private SessionDto session(Map<String, Object> body) {
        String token = (String) body.get("access_token");
        String refresh = (String) body.get("refresh_token");
        Object expires = body.get("expires_in");
        long duree = expires instanceof Number n ? n.longValue() : 3600L;
        @SuppressWarnings("unchecked")
        Map<String, Object> authUser = (Map<String, Object>) body.get("user");
        if (authUser == null || authUser.get("id") == null) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Réponse Supabase Auth incomplète");
        }
        UUID authId = UUID.fromString(authUser.get("id").toString());
        Utilisateur u = utilisateurs.findByAuthUserId(authId)
                .orElseThrow(() -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Profil introuvable : appliquez la migration Supabase (trigger auth.users)."));
        return new SessionDto(token, refresh, duree, UtilisateurDto.de(u));
    }

    private Map<String, Object> poster(String chemin, Object corps) {
        try {
            ResponseEntity<String> reponse = rest.post()
                    .uri(chemin)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corps)
                    .retrieve()
                    .toEntity(String.class);
            if (reponse.getBody() == null || reponse.getBody().isBlank()) return Map.of();
            return json.readValue(reponse.getBody(), new TypeReference<Map<String, Object>>() {});
        } catch (RestClientResponseException e) {
            throw new ApiException(HttpStatus.valueOf(e.getStatusCode().value()), messageErreur(e));
        } catch (RestClientException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Supabase Auth est injoignable");
        } catch (java.io.IOException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Réponse Supabase Auth illisible");
        }
    }

    static String messageErreur(RestClientResponseException e) {
        try {
            Map<String, Object> body = new ObjectMapper().readValue(e.getResponseBodyAsString(),
                    new TypeReference<Map<String, Object>>() {});
            String message = null;
            for (String cle : new String[] {"msg", "message", "error_description", "error"}) {
                Object valeur = body.get(cle);
                if (valeur instanceof String s && !s.isBlank()) {
                    message = s;
                    break;
                }
            }
            if (body.get("error_code") instanceof String code && !code.isBlank()) {
                String traduit = traduire(code);
                if (!traduit.equals(code)) return traduit;
            }
            if (message != null) return traduire(message);
        } catch (java.io.IOException ignored) {
            return "Erreur Supabase Auth (" + e.getStatusCode().value() + ")";
        }
        return "Erreur Supabase Auth (" + e.getStatusCode().value() + ")";
    }

    private static String traduire(String message) {
        String m = message.toLowerCase();
        if (m.contains("email not confirmed")) {
            return "Veuillez confirmer votre adresse e-mail avant de vous connecter";
        }
        if (m.contains("invalid login credentials")) {
            return "Email ou mot de passe incorrect";
        }
        if (m.contains("user already registered")) {
            return "Cet email est déjà utilisé";
        }
        if (m.contains("over_email_send_rate_limit")) {
            return "Trop d'e-mails envoyés récemment. Réessayez dans quelques minutes ou configurez un SMTP personnalisé.";
        }
        if (m.contains("email_address_invalid")) {
            return "Cette adresse e-mail n'est pas valide ou n'existe pas";
        }
        return message;
    }
}
