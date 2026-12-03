package ci.propreci.api.config;

import java.nio.file.Path;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Sert les photos enregistrées sur disque à l'adresse /uploads/nom-fichier.jpg */
@Configuration
public class WebConfig implements WebMvcConfigurer {
    private final PropreciProperties props;

    public WebConfig(PropreciProperties props) {
        this.props = props;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String dossier = Path.of(props.uploads().dossier()).toAbsolutePath().normalize().toUri().toString();
        registry.addResourceHandler("/uploads/**").addResourceLocations(dossier.endsWith("/") ? dossier : dossier + "/");
    }
}
