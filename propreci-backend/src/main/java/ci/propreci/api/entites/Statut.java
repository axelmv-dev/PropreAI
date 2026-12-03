package ci.propreci.api.entites;

public enum Statut {
    SIGNALE, EN_COURS, RESOLU, REJETE;

    public boolean estCloture() {
        return this == RESOLU || this == REJETE;
    }
}
