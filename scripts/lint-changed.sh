#!/bin/sh
# Lint the given repo-relative files with warnings denied inside each workspace.
# Usage: scripts/lint-changed.sh <file>...
# No arguments is a no-op; exits non-zero if any workspace linter fails.
set -u

cd "$(dirname "$0")/.." || exit 0

status=0

lint_workspace() {
  workspace=$1
  shift
  files=""
  for file in "$@"; do
    case "$file" in
      ./*) file=${file#./} ;;
    esac
    case "$file" in
      "$workspace"/*) files="$files ${file#"$workspace"/}" ;;
    esac
  done
  [ -n "$files" ] || return 0
  # Word-splitting is deliberate here; switch to xargs -0 if paths with spaces appear.
  (cd "$workspace" && ./node_modules/.bin/oxlint --deny-warnings $files) || status=1
}

lint_workspace client "$@"
lint_workspace server "$@"

exit "$status"
