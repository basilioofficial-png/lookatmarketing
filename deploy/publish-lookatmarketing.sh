#!/bin/bash
# Keep this script outside www. No remote code is executed.
set -eu
umask 077
cd "$(dirname "$0")"
base=$PWD
site="$base/www/lookatmarketing.ru"
state="$base/.lookatmarketing"
mkdir -p "$state"
if command -v flock >/dev/null; then
  exec 9>"$state/lock"
  flock -n 9 || exit 0
else
  mkdir "$state/lockdir" 2>/dev/null || exit 0
  trap 'rmdir "$state/lockdir"' EXIT
fi
tmp=$(mktemp -d "$state/run.XXXXXXXX")
trap 'rm -rf "$tmp"; if [[ -d "$state/lockdir" ]]; then rmdir "$state/lockdir"; fi' EXIT
trap 'rc=$?; echo "Publish failed at line $LINENO, code $rc" >&2' ERR
test -d "$site"
curl -fsSL --proto '=https' --max-time 90 --max-filesize 52428800 'https://codeload.github.com/basilioofficial-png/lookatmarketing/zip/refs/heads/main' -o "$tmp/repo.zip"
rev=$(unzip -z "$tmp/repo.zip" | tail -1)
[[ "$rev" =~ ^[0-9a-f]{40}$ ]]
if [[ -f "$state/current" && $(cat "$state/current") == "$rev" ]]; then exit 0; fi
files=(eyes.svg style.css main.js index.html)
for name in "${files[@]}"; do
  unzip -p "$tmp/repo.zip" "lookatmarketing-main/$name" > "$tmp/$name"
  test -s "$tmp/$name"
  chmod 644 "$tmp/$name"
done
grep -qi '</html>' "$tmp/index.html"
grep -q '<svg' "$tmp/eyes.svg"
mkdir "$tmp/previous"
for name in "${files[@]}"; do
  if [[ -f "$site/$name" ]]; then cp "$site/$name" "$tmp/previous/$name"; fi
done
rm -rf "$state/previous"
mv "$tmp/previous" "$state/previous"
for name in "${files[@]}"; do
  mv -f "$tmp/$name" "$site/$name"
done
echo "$rev" > "$tmp/current"
mv "$tmp/current" "$state/current"
echo "Published $rev"
