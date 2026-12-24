#!/usr/bin/env bash

source "$(dirname "$0")/lib/utils.sh"

"$SCRIPTS_ROOT/import-candid.sh"

"$SCRIPTS_ROOT/compile-idl-js.sh"
