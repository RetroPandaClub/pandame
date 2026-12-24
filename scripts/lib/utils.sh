#!/usr/bin/env bash

set -euo pipefail

SCRIPTS_LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS_ROOT="$(cd "$SCRIPTS_LIB/.." && pwd)"
PROJECT_ROOT="$(cd "$SCRIPTS_ROOT/.." && pwd)"

export SCRIPTS_LIB SCRIPTS_ROOT PROJECT_ROOT
