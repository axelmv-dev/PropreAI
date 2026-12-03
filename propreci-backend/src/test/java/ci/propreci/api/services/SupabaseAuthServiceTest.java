package ci.propreci.api.services;

import static org.assertj.core.api.Assertions.assertThat;

import ci.propreci.api.security.SupabaseTokenService;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.client.HttpClientErrorException;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SupabaseAuthServiceTest {

    @Test
    void traduitLeMessageDerreurDeSupabaseAuth() {
        var e = new HttpClientErrorException(HttpStatus.BAD_REQUEST, "bad",
                "{\"msg\":\"Email not confirmed\"}".getBytes(StandardCharsets.UTF_8), StandardCharsets.UTF_8);
        assertThat(SupabaseAuthService.messageErreur(e))
                .isEqualTo("Veuillez confirmer votre adresse e-mail avant de vous connecter");
    }

    @Test
    void traduitLeMessageDeLimiteDenvoiDeSupabaseAuth() {
        var e = new HttpClientErrorException(HttpStatus.TOO_MANY_REQUESTS, "limit",
                "{\"msg\":\"email rate limit exceeded\",\"error_code\":\"over_email_send_rate_limit\"}"
                        .getBytes(StandardCharsets.UTF_8), StandardCharsets.UTF_8);
        assertThat(SupabaseAuthService.messageErreur(e))
                .isEqualTo("Trop d'e-mails envoyés récemment. Réessayez dans quelques minutes ou configurez un SMTP personnalisé.");
    }

    @Test
    void litLidentifiantAuthDepuisLeJetonSupabase() {
        UUID id = UUID.randomUUID();
        JwtDecoder decodeur = mock(JwtDecoder.class);
        Jwt jwt = Jwt.withTokenValue("jeton")
                .header("alg", "ES256")
                .claim("sub", id.toString())
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();
        when(decodeur.decode("jeton")).thenReturn(jwt);
        assertThat(new SupabaseTokenService(decodeur).lireIdAuth("jeton")).contains(id);
    }
}
