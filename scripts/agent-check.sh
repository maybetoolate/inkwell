#!/bin/sh
# Agent hook: check what the agent changed before it stops. Written for Claude Code's Stop hook;
# wire the same script into another agent's after-turn hook, adapting the exit code and input to its docs.
# Exit 2 sends the findings back so the agent fixes them; a second block in a row
# lets it stop, so a finding it can't fix doesn't loop forever. Checks run in parallel
# and every failure lands in this one block, because the stand-down skips the next stop.
#
# Wire it in .claude/settings.json:
#   { "hooks": { "Stop": [{ "hooks": [{ "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/scripts/agent-check.sh", "timeout": 180 }] }] } }

cd "$(dirname "$0")/.." || exit 0

if [ ! -t 0 ]; then
  stop_hook_active=$(node -e 'let s = ""; process.stdin.on("data", (d) => { s += d }); process.stdin.on("end", () => { let active = false; try { active = JSON.parse(s).stop_hook_active === true } catch {} process.stdout.write(String(active)) })' 2>/dev/null)
  [ "$stop_hook_active" = "true" ] && exit 0
fi

# File-scoped checks lint the changed source files.
# ponytail: word-splits on spaces in file names; switch to xargs -0 if the repo has them.
files=$({ git diff --name-only --diff-filter=d HEAD; git ls-files --others --exclude-standard; } |
  grep -E '\.([cm]?[jt]sx?)$' | sort -u)
# Whole-project checks run on any change outside the content folders: tsc and tests read
# imported JSON, package.json and tsconfig; knip's plugins read configs and workflows.
project=$({ git diff --name-only HEAD; git ls-files --others --exclude-standard; } |
  grep -vE '^(README\.md|AGENTS\.md|anti-slop/|docs/|public/)')
[ -z "$files$project" ] && exit 0

tmp=$(mktemp -d) || exit 0
trap 'rm -rf "$tmp"' EXIT

# check <name> <command...>: runs in the background; a failure's output lands in $tmp/<name>.failed.
check() {
  name=$1
  shift
  { "$@" >"$tmp/$name" 2>&1 || mv "$tmp/$name" "$tmp/$name.failed"; } &
}

# One line per check. Delete the lines for tools the project doesn't use.
# Keep the line for the project's linter; each treats warnings as errors on changed files.
[ -n "$files" ] && check lint ./scripts/lint-changed.sh $files
# Whole-project: they see what a change breaks in files it didn't touch, like the unchanged
# callers of a function that gained a required parameter. Add one only while it reports new
# findings only (a clean baseline, a backlog at zero) and the hook stays within its budget.
[ -n "$project" ] && check typecheck pnpm -s typecheck
[ -n "$project" ] && check test pnpm -s test
[ -n "$project" ] && check deadcode pnpm -s deadcode
[ -n "$project" ] && check dup pnpm -s dup
wait

for f in "$tmp"/*.failed; do
  [ -e "$f" ] || exit 0
  printf '\n## %s\n' "$(basename "$f" .failed)" >&2
  cat "$f" >&2
done
exit 2
