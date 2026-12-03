#!/usr/bin/env bash
# One-command local build on a Mac: ./build-dmg.sh
set -e
command -v node >/dev/null || { echo "Install Node.js 18+ from nodejs.org first"; exit 1; }
npm install
npm run dist
open dist
echo "Done. Your .dmg files are in the dist/ folder."
