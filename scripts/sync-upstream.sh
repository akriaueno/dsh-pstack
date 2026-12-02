#!/bin/sh
# Copy pstack's skills, agents and guide from cursor/plugins, unmodified.
#
#   scripts/sync-upstream.sh            # latest main
#   scripts/sync-upstream.sh <commit>   # a specific commit
#
# The copied commit is recorded in UPSTREAM. Never edit the copied files here;
# DSH-specific wording belongs in harness/dsh.md.
set -eu

ref="${1:-main}"
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

git clone --quiet --filter=blob:none https://github.com/cursor/plugins.git "$tmp/plugins"
git -C "$tmp/plugins" checkout --quiet "$ref"
commit="$(git -C "$tmp/plugins" rev-parse HEAD)"
version="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$tmp/plugins/pstack/plugin.json")"

mkdir -p "$root/docs"
for dir in skills agents docs/guide; do
  rm -rf "${root:?}/$dir"
  cp -R "$tmp/plugins/pstack/$dir" "$root/$dir"
done
cp "$tmp/plugins/pstack/LICENSE" "$root/LICENSE.pstack"

printf 'repository: https://github.com/cursor/plugins\npath: pstack\ncommit: %s\nversion: %s\n' \
  "$commit" "$version" > "$root/UPSTREAM"
echo "synced pstack $version ($commit)"
