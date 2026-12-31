#!/bin/bash
# Joins the parts in src/ into the finished game, index.html. Needs bash and node.
set -e; export LC_ALL=C; cd "$(dirname "$0")"
cp -n ../three.min.js three.min.js 2>/dev/null || true
{ cat src/00_page.html; for f in src/[1-9]*.js; do cat "$f"; echo; done; printf '</script></body></html>\n'; } > index.html
node -e 'const h=require("fs").readFileSync("index.html","utf8");for(const x of h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g))new Function(x[1]);console.log("built, syntax ok",(h.length/1024|0)+" KB")'
