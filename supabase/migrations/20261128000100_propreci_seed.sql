insert into public.mairies (nom, commune, latitude, longitude, rayon_km) values
    ('Mairie de Cocody',   'Cocody',   5.3599, -3.9870, 6),
    ('Mairie de Yopougon', 'Yopougon', 5.3364, -4.0726, 7),
    ('Mairie du Plateau',  'Plateau',  5.3197, -4.0167, 2)
on conflict (nom) do nothing;

insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    confirmation_token, recovery_token, email_change_token_new, email_change_token_current,
    email_change, reauthentication_token, phone_change_token, phone_change,
    created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
)
select
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    v.email,
    '$2a$10$mkYlsZ0MgRl2KrKKenjprOfBWdYzceyaVuYHSbSvxjBHMvh/suK4W',
    now(),
    '', '', '', '', '', '', '', '', '',
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('nom', v.nom),
    false,
    false
from (values
    ('Awa Koné', 'citoyen@propreci.ci'),
    ('Yao Kouassi', 'cocody@propreci.ci')
) as v(nom, email)
where not exists (select 1 from auth.users a where lower(a.email) = v.email);

insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
    gen_random_uuid(),
    u.id,
    u.id::text,
    jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
    'email',
    now(),
    now(),
    now()
from auth.users u
where u.email in ('citoyen@propreci.ci', 'cocody@propreci.ci')
  and not exists (
      select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email'
  );

update public.utilisateurs
set role = 'RESPONSABLE_MAIRIE',
    mairie_id = (select id from public.mairies where nom = 'Mairie de Cocody'),
    email_verifie = true
where lower(email) = 'cocody@propreci.ci';

update public.utilisateurs
set email_verifie = true
where lower(email) = 'citoyen@propreci.ci';

insert into public.signalements (description, photo_url, latitude, longitude, statut, mairie_id, citoyen_id, date_creation)
select v.description, v.photo_url, v.lat, v.lng, v.statut,
       (select id from public.mairies where nom = v.mairie),
       (select id from public.utilisateurs where lower(email) = 'citoyen@propreci.ci'),
       now() - (v.heures || ' hours')::interval
from (values
    ('Tas d''ordures au bord de la route près du carrefour Riviera 2.', 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=800', 5.3612, -3.9781, 'SIGNALE',  'Mairie de Cocody',   5),
    ('Dépôt sauvage derrière le marché, odeurs fortes.',                'https://images.unsplash.com/photo-1605600659908-0ef719419d41?w=800', 5.3401, -4.0702, 'EN_COURS', 'Mairie de Yopougon', 48),
    ('Sacs plastiques dans le caniveau, Angré 8e tranche.',             'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800', 5.3955, -3.9890, 'RESOLU',   'Mairie de Cocody',   120)
) as v(description, photo_url, lat, lng, statut, mairie, heures)
where not exists (select 1 from public.signalements);

insert into public.historique_statuts (signalement_id, statut, date, auteur_id)
select s.id, 'SIGNALE', s.date_creation, s.citoyen_id
from public.signalements s
where not exists (select 1 from public.historique_statuts h where h.signalement_id = s.id);

insert into public.historique_statuts (signalement_id, statut, date, commentaire, auteur_id)
select s.id, s.statut, s.date_creation + interval '1 day',
       case s.statut when 'EN_COURS' then 'Équipe de ramassage prévue.' else 'Nettoyé.' end, null
from public.signalements s
where s.statut in ('EN_COURS', 'RESOLU')
  and not exists (
      select 1 from public.historique_statuts h
      where h.signalement_id = s.id and h.statut = s.statut
  );
