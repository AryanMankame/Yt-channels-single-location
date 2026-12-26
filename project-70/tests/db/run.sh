#!/usr/bin/env bash
# Runs the database tests against a real, throwaway Supabase: Postgres with
# Supabase's roles, Auth for sign-in and PostgREST for the API. Needs Docker.
#
#   npm run test:db            start, migrate, test, stop
#   KEEP=1 npm run test:db     leave it running (http://127.0.0.1:54321)
set -euo pipefail
cd "$(dirname "$0")/../.."

PG=supabase/postgres:17.6.1.054
AUTH=supabase/gotrue:v2.180.0
REST=postgrest/postgrest:v13.0.7
export JWT_SECRET=local-test-secret-that-is-at-least-32-characters
PASS=postgres
DB=postgres://%s:$PASS@127.0.0.1:55432/postgres

stop() { docker rm -f p70-db p70-auth p70-rest >/dev/null 2>&1 || true; }
stop
[ "${KEEP:-}" ] || trap 'stop; [ -z "${GATEWAY:-}" ] || kill "$GATEWAY" 2>/dev/null || true' EXIT

docker run -d --name p70-db --network host -e POSTGRES_PASSWORD=$PASS -e JWT_SECRET=$JWT_SECRET -e PGPORT=55432 -e POSTGRES_PORT=55432 \
  "$PG" postgres -c config_file=/etc/postgresql/postgresql.conf -c port=55432 -c log_min_messages=fatal >/dev/null

sql() { docker exec -i -e PGPASSWORD=$PASS p70-db psql -h 127.0.0.1 -p 55432 -U "${1:-postgres}" -d postgres -v ON_ERROR_STOP=1 -qtA "${@:2}"; }
echo "waiting for the database"
for _ in $(seq 90); do sql postgres -c "select 1 from pg_roles where rolname = 'authenticator'" 2>/dev/null | grep -q 1 && break; sleep 1; done
sql supabase_admin -c "alter user supabase_auth_admin password '$PASS'; alter user authenticator password '$PASS';"

docker run -d --name p70-auth --network host \
  -e GOTRUE_API_HOST=127.0.0.1 -e GOTRUE_API_PORT=59999 -e API_EXTERNAL_URL=http://127.0.0.1:54321/auth/v1 \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL="$(printf "$DB" supabase_auth_admin)?search_path=auth" \
  -e GOTRUE_SITE_URL=http://127.0.0.1:3000 -e GOTRUE_JWT_SECRET=$JWT_SECRET -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
  -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true -e GOTRUE_DISABLE_SIGNUP=false "$AUTH" >/dev/null
for _ in $(seq 60); do curl -fs http://127.0.0.1:59999/health >/dev/null 2>&1 && break; sleep 0.5; done

for f in supabase/migrations/*.sql; do echo "applying $(basename "$f")"; sql postgres < "$f"; done

docker run -d --name p70-rest --network host -e PGRST_DB_URI="$(printf "$DB" authenticator)" -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon \
  -e PGRST_JWT_SECRET=$JWT_SECRET -e PGRST_SERVER_PORT=53000 "$REST" >/dev/null

nohup node tests/db/gateway.ts >/dev/null 2>&1 </dev/null & GATEWAY=$!
for _ in $(seq 60); do curl -fs http://127.0.0.1:54321/health >/dev/null 2>&1 && break; sleep 0.5; done

npx vitest run --config tests/db/vitest.config.ts
if [ "${KEEP:-}" ]; then echo "still running: http://127.0.0.1:54321  key: $(node tests/db/gateway.ts --key)"; fi
