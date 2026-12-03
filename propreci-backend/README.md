# PropreCI — API Spring Boot

Serveur de l'application PropreCI (signalement des dépôts sauvages en Côte d'Ivoire).
Java 17 · Spring Boot 3.3 · Spring Data JPA · PostgreSQL hébergé par **Supabase** · Spring Security · JWT **ES256** vérifié via JWKS · Supabase Auth (inscription, connexion, vérification d'e-mail).

Deux rôles seulement : `CITOYEN` et `RESPONSABLE_MAIRIE`. Aucun rôle ADMIN.

## 1. Architecture

```
Navigateur ──REST──> Spring Boot ──JDBC──> Supabase PostgreSQL (public.*)
                          │
                          └──HTTP──> Supabase Auth (/auth/v1) : signup, token, verify, resend
```

- Les données métier sont dans le schéma `public` de Supabase.
- Les comptes et les mots de passe sont dans `auth.users` (Supabase Auth).
- Un trigger `auth.users` → `public.utilisateurs` crée le profil avec le rôle `CITOYEN`.
- Le frontend ne connaît que la clé **publishable** (via le backend) ; aucun secret n'est exposé au navigateur.
- Les jetons d'accès Supabase (ES256) sont vérifiés côté backend via
  `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` (issuer `<url>/auth/v1`, audience `authenticated`).
- Le backend relit l'utilisateur via `utilisateurs.auth_user_id` à chaque requête : désactiver un compte
  (`actif = false`) coupe immédiatement l'accès, même avec un jeton valide.

## 2. Configuration Supabase (à faire une fois)

Projet : `https://dhzxhfadeicyeuqfpbos.supabase.co` (ref `dhzxhfadeicyeuqfpbos`).

1. **Schéma et données de démo** : exécuter les deux fichiers `supabase/migrations/*.sql` dans le
   **SQL Editor** du dashboard (ou `SUPABASE_DB_PASSWORD=… ./supabase/apply-migrations.sh` en local).
   Si la connexion directe IPv6 est refusée, récupérer la chaîne **Session pooler** (`Connect` → `Session`)
   et la passer dans `SUPABASE_DB_URL`.
2. **Authentication → URL Configuration** :
   - Site URL : `http://localhost:5173`
   - Additional Redirect URLs : `http://localhost:5173/**` et `http://localhost:8081/api/auth/verify-email`
3. **Authentication → Providers → Email** : laisser **Confirm email** activé (`mailer_autoconfirm=false` déjà vérifié).
4. **Authentication → SMTP** : configurer un SMTP (Resend, SendGrid, Gmail…) pour la production.
   Le SMTP par défaut de Supabase fonctionne mais est limité (quelques e-mails par heure). Sans SMTP,
   l'inscription renvoie `429 over_email_send_rate_limit` et aucun lien de vérification n'est envoyé.
5. **Project Settings → Database** : récupérer le mot de passe de la base et l'exporter dans
   `SUPABASE_DB_PASSWORD` (script de migration) et `DB_PASSWORD` (backend).

## 3. Démarrer le backend

```bash
export DB_PASSWORD="$(cat ../.db-password)"
mvn spring-boot:run
```

L'API répond sur `http://localhost:8081`. Tests : `mvn test`.

### Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://db.dhzxhfadeicyeuqfpbos.supabase.co:5432/postgres?sslmode=require` | Base Supabase |
| `DB_USER` | `postgres` | Utilisateur PostgreSQL |
| `DB_PASSWORD` | *(vide)* | **Obligatoire** : mot de passe du projet Supabase |
| `SUPABASE_URL` | url du projet | API Supabase Auth |
| `SUPABASE_ANON_KEY` | clé publishable du projet | Clé publique utilisée par le proxy Auth |
| `SUPABASE_ISSUER` | `<url>/auth/v1` | Issuer attendu des JWT |
| `SUPABASE_JWKS_URL` | `<url>/auth/v1/.well-known/jwks.json` | Clés publiques de vérification |
| `SUPABASE_AUDIENCE` | `authenticated` | Audience attendue des JWT |
| `FRONTEND_URL` | `http://localhost:5173` | Utilisée comme `redirect_to` à l'inscription |
| `PORT` | `8081` | Port HTTP |
| `PUBLIC_URL` | `http://localhost:8081` | Préfixe des URLs de photos |
| `UPLOADS_DIR` | `uploads` | Dossier des photos |
| `CORS_ORIGINES` | localhost + `*.lovable.app` | Origines autorisées (virgules) |

Le frontend doit définir `VITE_API_URL=http://localhost:8081` (dans `propreci-frontend/.env.local`).

## 4. Comptes démo (mot de passe `demo1234`)

- `citoyen@propreci.ci` — CITOYEN
- `cocody@propreci.ci` — RESPONSABLE_MAIRIE de la Mairie de Cocody

Ils sont créés dans `auth.users` par la migration de seed, avec e-mail déjà confirmé.

## 5. Créer une mairie et son responsable

Il n'existe aucune inscription publique pour les responsables. Dans le SQL Editor Supabase :

```sql
insert into public.mairies (nom, commune, latitude, longitude, rayon_km)
values ('Mairie d''Abobo', 'Abobo', 5.4164, -4.0159, 6);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
)
select gen_random_uuid(), gen_random_uuid(), 'authenticated', 'authenticated',
       'abobo@propreci.ci',
       extensions.crypt('MotDePasseSolide', extensions.gen_salt('bf')),
       now(), now(), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       '{"nom":"Service Salubrité Abobo"}'::jsonb, false, false
where not exists (select 1 from auth.users where lower(email) = 'abobo@propreci.ci');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.email = 'abobo@propreci.ci'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

update public.utilisateurs
set role = 'RESPONSABLE_MAIRIE', mairie_id = (select id from public.mairies where nom = 'Mairie d''Abobo')
where lower(email) = 'abobo@propreci.ci';
```

Désactiver un compte : `update public.utilisateurs set actif = false where lower(email) = '…';`

## 6. Contrat d'API

Toutes les erreurs : `{ "message": "texte lisible" }`. Dates au format ISO 8601 (UTC).
Jeton : en-tête `Authorization: Bearer <access_token Supabase>`.

| Méthode | URL | Accès | Corps | Réponse |
|---|---|---|---|---|
| POST | `/api/auth/login` | public | `{ email, motDePasse }` | `200 { token, refreshToken, expiresIn, utilisateur }` · 401 · 403 |
| POST | `/api/auth/register` | public | `{ nom, email, motDePasse }` (8 car. min.) | `201 { message }` — e-mail de vérification envoyé par Supabase |
| POST | `/api/auth/verify-email` | public | `{ token, type?, email? }` | `{ message }` |
| GET | `/api/auth/verify-email?token=…&type=…` | public | — | 302 vers `/connexion?verified=1` |
| POST | `/api/auth/resend-verification` | public | `{ email }` | `{ message }` |
| POST | `/api/auth/refresh` | public | `{ refreshToken }` | session renouvelée |
| GET | `/api/auth/me` | connecté | — | `Utilisateur` |
| GET | `/api/mairies` | public | — | `Mairie[]` |
| GET | `/api/signalements` | connecté | — | Citoyen : les siens · Responsable : ceux de sa mairie |
| GET | `/api/signalements/{id}` | connecté | — | `Signalement` · 403 si hors périmètre |
| POST | `/api/signalements/verifier-doublons` | CITOYEN | `{ latitude, longitude }` | Signalements ouverts à moins de 50 m |
| POST | `/api/signalements` | CITOYEN | multipart `photo` + `donnees` (JSON) | `201 Signalement` |
| PATCH | `/api/signalements/{id}/statut` | RESPONSABLE_MAIRIE | `{ statut, commentaire }` | `Signalement` |
| GET | `/uploads/{fichier}` | public | — | la photo |

### Parcours de vérification d'e-mail

1. `POST /register` appelle Supabase `/auth/v1/signup?redirect_to=<frontend>/connexion` avec `data.nom`.
2. Supabase envoie le courriel de confirmation (token hash) et crée le profil via le trigger SQL.
3. L'utilisateur clique : Supabase vérifie le hash puis redirige vers `/connexion` avec le session
   dans le fragment de l'URL. Le frontend lit `access_token`/`refresh_token`, appelle `/api/auth/me`
   et entre dans l'espace correspondant au rôle lu en base.
4. Si le lien mène au backend (`/api/auth/verify-email`), celui-ci vérifie puis redirige vers
   `/connexion?verified=1`. Le bouton « Renvoyer le lien » de l'écran d'inscription appelle `/resend`.

### Règles appliquées par le serveur

- Un citoyen ne voit que ses signalements ; un responsable ne voit et ne traite que ceux de sa mairie.
- Attribution automatique à la mairie couvrante (centre + rayon), la plus proche si chevauchement.
- Doublon : signalement encore ouvert à moins de 50 m (`doublonDeId` renseigné).
- Statuts : SIGNALE → EN_COURS / RESOLU / REJETE ; RESOLU et REJETE sont définitifs.
- RLS est activé sur les tables Supabase ; le backend (rôle `postgres`) y accède en JDBC,
  les clients PostgREST ne peuvent lire que leur propre profil et leurs signalements.

## 7. Arborescence

```text
../supabase/
├── migrations/   schéma public, trigger auth.users, RLS, données de démo
└── apply-migrations.sh
src/main/java/ci/propreci/api/
├── config/        SecurityConfig, SupabaseJwtConfig (JWKS/ES256), WebConfig, PropreciProperties
├── security/      SupabaseTokenService, SupabaseJwtAuthFilter, UtilisateurConnecte
├── entites/       Mairie, Utilisateur (auth_user_id), Signalement, HistoriqueStatut, Role, Statut
├── depots/        Repositories Spring Data JPA
├── dto/           Formats JSON échangés avec le frontend
├── services/      SupabaseAuthService, SignalementService, StockagePhotoService, Geo
├── controleurs/   AuthControleur, MairieControleur, SignalementControleur
├── erreurs/       ApiException, GestionnaireErreurs
src/main/resources/application.properties
```
