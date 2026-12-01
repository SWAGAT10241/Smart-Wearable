#!/usr/bin/env bash
# SWAAS / TrailGuard Skills Sync & Update Utility
# Syncs local skills from .agents/skills/ to global ~/.agents/skills/

set -euo pipefail

LOCAL_SKILLS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../skills" && pwd)"
GLOBAL_SKILLS_DIR="$HOME/.agents/skills"

echo "=================================================="
echo " SWAAS / TrailGuard Agent Skills Sync & Updater"
echo "=================================================="
echo "Local source : $LOCAL_SKILLS_DIR"
echo "Global target: $GLOBAL_SKILLS_DIR"
echo ""

mkdir -p "$GLOBAL_SKILLS_DIR"

for skill_path in "$LOCAL_SKILLS_DIR"/*; do
  if [ -d "$skill_path" ]; then
    skill_name="$(basename "$skill_path")"
    echo "Syncing skill: $skill_name -> $GLOBAL_SKILLS_DIR/$skill_name"
    mkdir -p "$GLOBAL_SKILLS_DIR/$skill_name"
    cp -R "$skill_path/"* "$GLOBAL_SKILLS_DIR/$skill_name/"
  fi
done

echo ""
echo "All skills successfully synchronized to $GLOBAL_SKILLS_DIR!"
echo "Current active skills in global directory:"
ls -1 "$GLOBAL_SKILLS_DIR"
