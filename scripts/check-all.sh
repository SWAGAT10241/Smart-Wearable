#!/usr/bin/env bash
# Runs verification & quality suites across all TrailGuard tiers
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> 1/6 Checking Backend syntax & Jest suite..."
(cd "$ROOT_DIR/backend" && node --check server.js && ./node_modules/.bin/jest --runInBand)

echo "==> 2/6 Checking Frontend OKLCH tokens, Vitest, Build & Playwright specs..."
(
  cd "$ROOT_DIR/frontend"
  if grep -rnI --exclude-dir=assets --exclude="index.css" --exclude="LiveMap.jsx" -E "rgba?\(|hsla?\(|#[0-9a-fA-F]{3,8}" src; then
    echo "Legacy rgb/hsl/hex color literals detected in frontend/src."
    exit 1
  fi
  ./node_modules/.bin/eslint src
  ./node_modules/.bin/tsc --noEmit -p jsconfig.json
  ./node_modules/.bin/vitest run
  ./node_modules/.bin/vite build
  ./node_modules/.bin/playwright test --list
)

echo "==> 3/6 Checking Mobile syntax & unit tests..."
(cd "$ROOT_DIR/mobile" && node scripts/check-syntax.js && node --test tests/*.test.js)

echo "==> 4/6 Checking Hardware Python toolchain..."
python3 -m compileall -q "$ROOT_DIR/hardware"

echo "==> 5/6 Checking Python Analytics Engine..."
(cd "$ROOT_DIR/services/analytics-py" && python3 -m compileall -q analytics tests && python3 -m unittest discover -s tests -v)

echo "==> 6/6 Checking Architecture & Dependency Boundaries..."
(cd "$ROOT_DIR" && depcruise backend/server.js frontend/src mobile/src --config .dependency-cruiser.cjs --output-type err-long)

echo "==> All TrailGuard tiers verified successfully!"
