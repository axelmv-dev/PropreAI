package ci.propreci.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

// Pas de UserDetailsService par défaut : l'authentification passe uniquement par JWT.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@ConfigurationPropertiesScan
public class PropreciApplication {
    public static void main(String[] args) {
        SpringApplication.run(PropreciApplication.class, args);
    }
}
