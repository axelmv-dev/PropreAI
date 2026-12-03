-- Les 13 communes du district autonome d'Abidjan peuvent recevoir des signalements.
insert into public.mairies (nom, commune, latitude, longitude, rayon_km) values
    ('Mairie d''Abobo',      'Abobo',      5.4090, -4.0180, 4),
    ('Mairie d''Adjamé',     'Adjamé',     5.3600, -4.0120, 3),
    ('Mairie d''Anyama',     'Anyama',     5.4660, -4.0520, 5),
    ('Mairie d''Attécoubé',  'Attécoubé',  5.3470, -4.0520, 3),
    ('Mairie de Bingerville','Bingerville',5.3600, -3.8980, 5),
    ('Mairie de Cocody',     'Cocody',     5.3599, -3.9870, 6),
    ('Mairie de Koumassi',   'Koumassi',   5.3260, -4.0010, 3),
    ('Mairie de Marcory',    'Marcory',    5.3180, -3.9860, 2),
    ('Mairie du Plateau',    'Plateau',    5.3197, -4.0167, 2),
    ('Mairie de Port-Bouët', 'Port-Bouët', 5.2640, -3.9250, 4),
    ('Mairie de Songon',     'Songon',     5.3890, -4.1320, 5),
    ('Mairie de Treichville','Treichville',5.3120, -4.0070, 2),
    ('Mairie de Yopougon',   'Yopougon',   5.3364, -4.0726, 7)
on conflict (nom) do nothing;

create unique index if not exists ux_mairies_commune on public.mairies (commune);
