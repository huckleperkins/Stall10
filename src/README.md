# Source

The game is written in parts, and `build.sh` joins them into the one page that people play, `index.html` in the folder above.

    bash src/build.sh

Change the parts here, not `index.html`, because the next build replaces it.

| Parts | What is in them |
|---|---|
| `00_page.html` | The page itself: styles and menus |
| `10` to `16` | Basics, music, small pictures, touch controls, clothes and kits |
| `20_*` | Career, Franchise, challenges, tutorial and other modes |
| `25` to `36` | The world, the stadium, heads and clothes |
| `40_body.js` | How players move |
| `50_play.js` | Rules, running, throwing and catching |
| `52` to `70` | Wind, drills, computer players, scenes and drawing |

The order matters: later parts use earlier ones.
