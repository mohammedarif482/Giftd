#!/bin/sh
# Tests the database rules on a throwaway Postgres. Needs initdb, pg_ctl and psql, nothing from Supabase.
set -e
cd "$(dirname "$0")/.."
for d in /opt/homebrew/opt/postgresql@*/bin /usr/lib/postgresql/*/bin; do [ -d "$d" ] && PATH="$PATH:$d"; done
tmp=$(mktemp -d)
trap 'pg_ctl -D "$tmp/db" -m immediate stop >/dev/null 2>&1; rm -rf "$tmp"' EXIT
initdb -D "$tmp/db" -U postgres -A trust >/dev/null
pg_ctl -D "$tmp/db" -o "-p 55433 -k $tmp -c listen_addresses=''" -l "$tmp/log" -w start >/dev/null
run() { psql -h "$tmp" -p 55433 -U postgres -v ON_ERROR_STOP=1 -q -f "$1"; }
run tests/stub.sql
for f in migrations/*.sql; do run "$f"; done
run seed.sql
run seed.sql
run demo-stories.sql
run demo-stories.sql
run tests/marketplace.sql 2>&1 | grep -E "ok  |FAILED|ERROR" | sed 's/.*NOTICE:  //' | tee "$tmp/out"
! grep -qE "FAILED|ERROR" "$tmp/out" && echo "All passed"
