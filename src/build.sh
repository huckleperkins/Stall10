#!/bin/bash
# Joins the parts into the finished game: ../index.html (or the file you name). Needs bash, python3 and node.
set -e; export LC_ALL=C; cd "$(dirname "$0")"; O=${1:-../index.html}; T=$(mktemp)
cat 00_page.html 10_basics.js 12_music.js 13_views.js 14_touch.js 15_wardrobe.js 16_kits.js 20_*.js 25_cards.js 30_world.js 32_stadium.js 33_places.js 35_heads.js 36_clothes.js 40_body.js 50_play.js 52_wind.js 55_drills.js 57_trophy.js 58_best.js 59_photo.js 60_ai.js 62_bench.js 65_post.js 66_demo.js 67_faces.js 68_tv.js 68_stakes.js 69_finale.js 69_scenes.js 69_lockers.js 69_crew.js 69_half.js 69_goal.js 69_rival.js 69_tunnel.js 69_coach.js 69_howto.js 69_phone.js 69_gear.js 69_dares.js 69_stay.js 69_duo.js 69_versus.js 70_draw.js > "$T"
python3 web.py "$T" "$O"
node -e '
const h = require("fs").readFileSync(process.argv[1], "utf8");
for (const x of h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)) new Function(x[1]);
console.log("built, syntax ok");' "$O"
rm -f "$T"
