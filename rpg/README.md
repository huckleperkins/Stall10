# Hollowcrown

A third-person, over-the-shoulder fantasy RPG that runs in the browser. One road, four chapters: the village of Brackenford, Thornwood, the Sunken Barrow and the Hollow Throne. It is separate from Stall 10, but borrows its drawing code: the people, the toon light, the ink lines, the sky, the trees and the grass.

Open `index.html` through any web server (`python3 -m http.server` in this folder will do).

## Playing

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Walk, look | WASD, mouse | sticks | left thumb, drag on the right |
| Attack | left click | RT | sword |
| Block or aim | right click | LT | shield or sight |
| Roll, run | Space, Shift | | arrow button |
| Skills | Q, R | | upper buttons |
| Potion, use, lock on | F, E, Tab | | flask, hand, sight |

The Controls screen in the game shows the keys for whatever you are playing with. Raise a shield just before a blow lands to parry it. Red rings on the ground show where a heavy blow will come down.

Every attack rolls a d20 plus a bonus against armour class. Meeting it lands in full, missing it only glances, and a 20 is a critical. Conversations use the same die for persuasion, strength, lore and so on.

## Changing it

The parts are in `src/`, joined in order of their number by `./build.sh` into `index.html`. Edit the parts, never `index.html`.

- `46_people.js`: the four classes, and every monster with its numbers
- `60_fight.js`: rolls, damage, skills, monster behaviour, boss moves
- `62_story.js`: the chapters, their layout, all the talking, boons and endings
- `70_main.js`: camera, menus, saving, the loop

## Licences

three.js r160, MIT. Alegreya Sans, copyright 2013 The Alegreya Sans Project Authors, and Grenze Gotisch, copyright 2020 The Grenze Gotisch Project Authors, both under the SIL Open Font License 1.1 (https://openfontlicense.org).
