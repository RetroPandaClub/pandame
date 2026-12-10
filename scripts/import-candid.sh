#!/usr/bin/env bash

source "$(dirname "$0")/lib/utils.sh" "$@"

download_did() {
  local raw_url="$1"
  local out_filename="$2"
  local dir="$3"

  local out_path="${dir}/${out_filename}"

  # Extract repository, branch, and file path from the raw URL
  local repo=$(echo "$raw_url" | awk -F '/' '{print $4"/"$5}')
  local branch=$(echo "$raw_url" | awk -F '/' '{print $6}')
  local file_path=$(echo "$raw_url" | awk -F "$branch/" '{print $2}')

  # Get the latest commit hash for the specified file
  local api_url="https://api.github.com/repos/${repo}/commits?path=${file_path}&sha=${branch}"
  local commit_hash=$(curl -s "$api_url" | jq -r '.[0].sha')

  if [ -z "$commit_hash" ] || [ "$commit_hash" = "null" ]; then
    echo "Failed to retrieve commit hash for ${file_path} in ${repo}."
    return 1
  fi

  echo "Downloading ${raw_url} -> REPO_ROOT/${out_path}"
  {
    echo "// Generated from ${repo} commit ${commit_hash} for file '${file_path}'"
    echo ""
    curl -s "$raw_url"
  } >"${out_path}"
}

# Move to root of the repo
cd "$SCRIPT_DIR/.."

# Pin the upstream escrow canister contract here. Bump ESCROW_REF (tag,
# branch, or commit on AntonioVentilii/escrow) when consuming a newer
# canister, then run "npm run did".
ESCROW_REF="d7117e71fe8d9883163ecdd73e94e97dfc13551d"

mkdir -p src/declarations/escrow
download_did \
  "https://raw.githubusercontent.com/AntonioVentilii/escrow/${ESCROW_REF}/src/escrow/escrow.did" \
  "escrow.did" \
  "src/declarations/escrow"
