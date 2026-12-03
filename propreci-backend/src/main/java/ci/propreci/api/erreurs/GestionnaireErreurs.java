package ci.propreci.api.erreurs;

import ci.propreci.api.dto.Dtos.ErreurDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** Toutes les erreurs ont le même format JSON : { "message": "..." }. */
@RestControllerAdvice
public class GestionnaireErreurs {
    private static final Logger log = LoggerFactory.getLogger(GestionnaireErreurs.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ErreurDto> metier(ApiException e) {
        return ResponseEntity.status(e.getStatus()).body(new ErreurDto(e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErreurDto> validation(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .findFirst().map(f -> f.getDefaultMessage()).orElse("Données invalides");
        return ResponseEntity.badRequest().body(new ErreurDto(message));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingServletRequestPartException.class,
            HttpMediaTypeNotSupportedException.class})
    ResponseEntity<ErreurDto> requeteInvalide(Exception e) {
        return ResponseEntity.badRequest().body(new ErreurDto("Requête invalide"));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErreurDto> tropGros(MaxUploadSizeExceededException e) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(new ErreurDto("Photo trop volumineuse (10 Mo maximum)"));
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErreurDto> interdit(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErreurDto("Accès refusé"));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<ErreurDto> introuvable(NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErreurDto("Ressource introuvable"));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErreurDto> inattendue(Exception e) {
        log.error("Erreur inattendue", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErreurDto("Erreur interne du serveur"));
    }
}
