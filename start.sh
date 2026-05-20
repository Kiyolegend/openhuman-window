#!/usr/bin/env bash
set -e

echo "============================================"
echo " OpenHuman - Starting services"
echo "============================================"
echo ""

# Load .env if present
if [ -f .env ]; then
  echo "Loading environment from .env ..."
  set -o allexport
  source .env
  set +o allexport
fi

# Check required vars
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL is not set."
  echo "Copy .env.example to .env and fill in your PostgreSQL connection string."
  exit 1
fi

if [ -z "$SESSION_SECRET" ]; then
  echo "ERROR: SESSION_SECRET is not set."
  echo "Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  exit 1
fi

# Push DB schema
echo "Pushing database schema..."
pnpm --filter @workspace/db run push

echo ""
echo "Starting API server on port 8080..."
PORT=8080 pnpm --filter @workspace/api-server run dev &
API_PID=$!

echo "Waiting for API server to start..."
sleep 6

echo "Starting web server on port 3000..."
PORT=3000 pnpm --filter @workspace/web run dev &
WEB_PID=$!

echo ""
echo "============================================"
echo " OpenHuman is running!"
echo " Open http://localhost:3000 in your browser"
echo " Press Ctrl+C to stop both servers"
echo "============================================"

trap "kill $API_PID $WEB_PID 2>/dev/null; exit" INT TERM
wait
