#!/bin/bash
# tools/author.sh NN          run every example of draft module NN, save the real outputs and print them
# tools/author.sh NN full     the complete test: code, page at two widths, Firefox
# Only a few of these run at once on this computer (file locks), so it may wait for its turn.
cd "$(dirname "$0")/.." || exit 1; ID=$1; export DRAFT=$ID
slot() { local n=$1 i; shift; while :; do for i in $(seq "$n"); do exec 9>"/tmp/jsnote-slot-$i"; if flock -n 9; then "$@" 9>&-; local r=$?; exec 9>&-; return $r; fi; done; sleep 1; done; }
if [ "$2" = full ]; then
  slot 3 timeout 200 node tools/check.mjs "$ID"; a=$?
  slot 3 timeout 280 node tools/ui-check.mjs "$ID"; b=$?
  slot 3 timeout 90 node tools/firefox.mjs "$ID"; c=$?
  echo "RESULT $ID  code:$a  page:$b  firefox:$c   (0 means passed)"; [ $a$b$c = 000 ]
else
  slot 3 timeout 200 node tools/check.mjs --record "$ID" || exit 1
  node -e 'const o=JSON.parse(require("fs").readFileSync("content/outputs/'"$ID"'.json"));for(const[k,v]of Object.entries(o))console.log("#",k,"|",v.lines.map(l=>(l.l=="log"?"":"["+l.l+(l.line?" L"+l.line:l.html?" H"+l.html:"")+"] ")+l.s).join(" / ").replace(/\n\s*/g,"\\n "))'
fi
