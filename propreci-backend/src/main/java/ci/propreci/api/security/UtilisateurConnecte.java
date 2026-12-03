package ci.propreci.api.security;

import ci.propreci.api.entites.Role;

/** Identité extraite du JWT, disponible via @AuthenticationPrincipal dans les contrôleurs. */
public record UtilisateurConnecte(Long id, String email, Role role, Long mairieId) {}
