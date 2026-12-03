# PropreCI

Application de signalement des dépôts sauvages en Côte d'Ivoire.

- `propreci-backend/` : API Spring Boot 3.3 / Java 17.
- `propreci-frontend/` : interface TanStack Start / React / TypeScript.
- `supabase/` : migrations SQL (schéma `public`, synchronisation `auth.users`, RLS) et données de démo.

La base de données et l'authentification sont hébergées par Supabase :
`https://dhzxhfadeicyeuqfpbos.supabase.co`. Spring Boot se connecte en JDBC et proxie Supabase Auth
(inscription, connexion, vérification d'e-mail, renouvellement de session). Voir
[`propreci-backend/README.md`](propreci-backend/README.md) pour la configuration complète.

Démarrage rapide :

```bash
export SUPABASE_DB_PASSWORD="$(cat .db-password)"
./supabase/apply-migrations.sh
(cd propreci-backend && mvn spring-boot:run)
(cd propreci-frontend && npm run dev)
```

Si la connexion directe en IPv6 est refusée, récupère la **Session pooler** dans le dashboard
(`Connect` → `Session`) et utilise `export SUPABASE_DB_URL='postgres://…@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require'`
à la place du mot de passe.
