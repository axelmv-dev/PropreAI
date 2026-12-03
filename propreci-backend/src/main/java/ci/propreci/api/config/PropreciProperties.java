package ci.propreci.api.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "propreci")
public record PropreciProperties(
        String urlPublique,
        String frontendUrl,
        Supabase supabase,
        Cors cors,
        Uploads uploads,
        Doublon doublon) {

    public record Supabase(String url, String anonKey, String issuer, String jwksUrl, String audience) {}
    public record Cors(List<String> origines) {}
    public record Uploads(String dossier) {}
    public record Doublon(double rayonMetres) {}
}
