package ci.propreci.api.services;

import ci.propreci.api.config.PropreciProperties;
import ci.propreci.api.erreurs.ApiException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Enregistre les photos sur le disque du serveur (dossier "uploads").
 * Pour passer sur S3 / MinIO plus tard, il suffit de remplacer cette classe.
 */
@Service
public class StockagePhotoService {
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");

    private final Path dossier;
    private final String urlPublique;

    public StockagePhotoService(PropreciProperties props) throws IOException {
        this.dossier = Path.of(props.uploads().dossier()).toAbsolutePath().normalize();
        this.urlPublique = props.urlPublique().replaceAll("/+$", "");
        Files.createDirectories(dossier);
    }

    /** Renvoie l'URL absolue de la photo, à placer dans photoUrl. */
    public String enregistrer(MultipartFile photo) {
        if (photo == null || photo.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "La photo est obligatoire");
        String extension = EXTENSIONS.get(photo.getContentType());
        if (extension == null) throw new ApiException(HttpStatus.BAD_REQUEST, "Format de photo non accepté (JPEG, PNG ou WebP)");
        try {
            if (!signatureImageValide(photo)) throw new ApiException(HttpStatus.BAD_REQUEST, "Le fichier envoyé n'est pas une image valide");
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Photo illisible");
        }
        try (InputStream in = photo.getInputStream()) {
            String nom = UUID.randomUUID() + "." + extension;
            Files.copy(in, dossier.resolve(nom), StandardCopyOption.REPLACE_EXISTING);
            return urlPublique + "/uploads/" + nom;
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Impossible d'enregistrer la photo");
        }
    }

    /** Vérifie les premiers octets du fichier (JPEG, PNG, WebP) pour refuser les faux fichiers image. */
    private static boolean signatureImageValide(MultipartFile f) throws IOException {
        byte[] b;
        try (InputStream in = f.getInputStream()) {
            b = in.readNBytes(12);
        }
        if (b.length < 4) return false;
        boolean jpeg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean webp = b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpeg || png || webp;
    }
}
