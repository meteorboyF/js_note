#!/bin/bash
# tools/merge.sh "part-B1 part-C1" "12 13" "Add modules 12 and 13: Events, Forms"    merge an author's branch, mark modules ready, test everything, push
cd "$(dirname "$0")/.." || exit 1; [ -z "$(git status --porcelain -- content engine tools)" ] || { echo "main checkout is not clean"; git status --short; exit 1; }
for b in $1; do git merge --no-ff --no-edit -q "$b"; done; [ -z "$(git ls-files -u)" ] || { echo "conflict: resolve it, commit, and run again"; exit 1; }
for id in $2; do for f in "content/$id.md" "content/outputs/$id.json"; do [ -f "$f" ] || { echo "missing $f"; exit 1; }; done; sed -i -E "s/(\['$id', '[^']+')\]/\1, 1]/" content/index.js; done
node tools/build.mjs && bash tools/ship.sh "$2" "$3"
