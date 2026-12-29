#!/bin/bash
# Usage: tools/ship.sh NN "Commit title"   Runs every check, pushes only if all pass, then WAIT=1 waits for the live version.
cd "$(dirname "$0")/.." || exit 1
PREV=$(git rev-parse origin/main); LIVE=$(curl -s "https://meteorboyf.github.io/js_note/version.json?$RANDOM"); case "$LIVE" in *$PREV*) echo "previous push is live";; *) echo "WARNING: previous push $PREV is not live: $LIVE";; esac
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
timeout 120 node tools/check.mjs >"$T/code" 2>&1 & A=$!
timeout 120 node tools/ui-check.mjs "$1" >"$T/ui" 2>&1 & B=$!
timeout 90 node tools/firefox.mjs "$1" >"$T/ff" 2>&1 & C=$!
wait $A; a=$?; wait $B; b=$?; wait $C; f=$?
tail -4 "$T/code"; tail -3 "$T/ui"; grep -A2 'OUTPUT DIFFERS' "$T/ff"; tail -1 "$T/ff"
[ $a = 0 ] || cat "$T/code"; [ $b = 0 ] || cat "$T/ui"
[ $a$b = 00 ] || { echo "NOT PUSHED"; exit 1; }
[ $f = 0 ] || [ -n "$FF_OK" ] || { echo "NOT PUSHED: Firefox differs. Explain the difference in the lesson, then set FF_OK=1"; exit 1; }
git add -A && git commit -q -m "$2" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git push -q || exit 1
SHA=$(git rev-parse HEAD); echo "pushed $SHA"
[ -z "$WAIT" ] && exit 0 # the next run reports whether this push went live
for _ in $(seq 40); do curl -s "https://meteorboyf.github.io/js_note/version.json?$RANDOM" | grep -q "$SHA" && { echo "live"; exit 0; }; sleep 5; done
echo "NOT LIVE YET"; exit 1
