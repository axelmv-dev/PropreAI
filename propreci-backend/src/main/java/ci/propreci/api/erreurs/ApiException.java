package ci.propreci.api.erreurs;

import org.springframework.http.HttpStatus;

/** Erreur métier renvoyée au frontend sous la forme { "message": "..." }. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }
}
