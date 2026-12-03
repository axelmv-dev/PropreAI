package ci.propreci.api.security;

import ci.propreci.api.depots.UtilisateurDepot;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class SupabaseJwtAuthFilter extends OncePerRequestFilter {
    private final SupabaseTokenService tokens;
    private final UtilisateurDepot utilisateurs;

    public SupabaseJwtAuthFilter(SupabaseTokenService tokens, UtilisateurDepot utilisateurs) {
        this.tokens = tokens;
        this.utilisateurs = utilisateurs;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String entete = req.getHeader("Authorization");
        if (entete != null && entete.startsWith("Bearer ")) {
            tokens.lireIdAuth(entete.substring(7).trim())
                    .flatMap(utilisateurs::findByAuthUserId)
                    .filter(u -> u.isActif() && u.isEmailVerifie())
                    .ifPresent(u -> {
                        var principal = new UtilisateurConnecte(u.getId(), u.getEmail(), u.getRole(),
                                u.getMairie() != null ? u.getMairie().getId() : null);
                        var auth = new UsernamePasswordAuthenticationToken(principal, null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + u.getRole().name())));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
        }
        chain.doFilter(req, res);
    }
}
