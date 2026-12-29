#!/usr/bin/env bash
set -euo pipefail

# separate project name: never touches the dev stack's containers or volume
COMPOSE="docker compose -p smoke -f compose.yaml -f compose.ci.yml"

cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then
    echo "--- FAILED, container logs:"
    $COMPOSE logs --no-color || true
  fi
  $COMPOSE down -v
  exit "$status"
}
trap cleanup EXIT

$COMPOSE up -d --build --wait

echo "create"
ID=$(curl -fsS -X POST localhost:3009/tasks -H 'Content-Type: application/json' \
  -d '{"title":"smoke"}' | python3 -c 'import sys,json; print(json.load(sys.stdin)["id"])')

echo "read"
curl -fsS "localhost:3009/tasks/$ID" > /dev/null

echo "update"
curl -fsS -X PATCH "localhost:3009/tasks/$ID" -H 'Content-Type: application/json' \
  -d '{"done":true}' | grep -q '"done":true'

echo "delete"
test "$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "localhost:3009/tasks/$ID")" = 204
test "$(curl -s -o /dev/null -w '%{http_code}' "localhost:3009/tasks/$ID")" = 404

echo "SMOKE TEST PASSED"
