#!/usr/bin/env bash

set -euo pipefail

SCRIPTS_LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS_ROOT="$(cd "$SCRIPTS_LIB/.." && pwd)"
PROJECT_ROOT="$(cd "$SCRIPTS_ROOT/.." && pwd)"

# Back-compat: historically `SCRIPT_DIR` meant the `scripts/` root.
export SCRIPTS_LIB SCRIPTS_ROOT PROJECT_ROOT
export SCRIPT_DIR="$SCRIPTS_ROOT"
