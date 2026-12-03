#!/usr/bin/env bash
set -euo pipefail

REF="dhzxhfadeicyeuqfpbos"

if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  PSQL_URL="$SUPABASE_DB_URL"
else
  : "${SUPABASE_DB_PASSWORD:?Définissez SUPABASE_DB_PASSWORD ou SUPABASE_DB_URL}"
  export PGPASSWORD="$SUPABASE_DB_PASSWORD"
  PSQL_URL="postgresql://postgres@db.${REF}.supabase.co:5432/postgres?sslmode=require"
fi

for fichier in "$(dirname "$0")"/migrations/*.sql; do
  echo "Application de $fichier"
  psql "$PSQL_URL" -v ON_ERROR_STOP=1 -f "$fichier"
done
