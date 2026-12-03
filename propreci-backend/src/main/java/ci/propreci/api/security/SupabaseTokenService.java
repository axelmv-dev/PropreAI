package ci.propreci.api.security;

import java.util.Optional;
import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;

@Service
public class SupabaseTokenService {
    private final JwtDecoder decodeur;

    public SupabaseTokenService(JwtDecoder decodeur) {
        this.decodeur = decodeur;
    }

    public Optional<UUID> lireIdAuth(String jeton) {
        try {
            Jwt jwt = decodeur.decode(jeton);
            return Optional.of(UUID.fromString(jwt.getSubject()));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
