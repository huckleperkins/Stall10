# Hollowcrown

A third-person, over-the-shoulder fantasy RPG that runs in the browser. A story in four chapters (the village of Brackenford, Thornwood, the Sunken Barrow and the Hollow Throne) and four open lands to roam between them: Brackenford Vale, the Thornwood Deeps, Greywater Fen and the Frostfells. The map (M, or L1 with d-pad up) takes you between any places you have opened. It began from Stall 10's drawing code.

Open `index.html` through any web server (`python3 -m http.server` in this folder will do).

## Playing

| | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Walk, look | WASD, mouse | sticks | left thumb, drag on the right |
| Attack | left click | RT (R2) | sword |
| Heavy attack | V | LT (L2). For bows and spells: hold LT to aim, RT for a charged shot | axe |
| Block and parry | right click (hold to aim) | RB (R1) | shield or sight |
| Roll, run | Space, Shift | B (○), left stick click | arrow button |
| Abilities | Q, R, 1 to 4 | X, Y, and LB (L1) with X, Y, B, A | upper buttons |
| Spells and abilities, short rest | B, G | d-pad up, left | book button |
| Map | M | LB (L1) with d-pad up | pause menu |
| Potion, use, lock on | F, E, Tab | d-pad down, A (✕), right stick click | flask, hand, sight |

In menus, the left stick or the d-pad moves the highlight in any direction, cross (A) picks, circle (B) goes back and the right stick scrolls. The Controls screen in the game shows the keys for whatever you are playing with. Enemies roll a d20 plus their bonus against your armour class as each swing starts, and the number shows over their head. Tap the parry button as the blow comes in for a plain block, which has a generous window. Tap it at the last instant to parry: a roll that would miss gives you plenty of time, a tie less, and each point over your armour class less again, up to 3 over. At 4 or more over you can only block, and a 20 always hits. If the roll misses and you do nothing, it glances off your armour or goes wide. Mashing does not work. Rolling has a 3 second cooldown. A parry slows time, as a clash of blades or a slip to the side, and then attack, heavy attack, or pulling back and attacking each give a different counter. If one of those counters would kill, it happens by itself as a finisher, with nothing to press. A heavy attack rolls the weapon's dice a second time and adds half. Locking on in a fight (R3 or Tab) starts a duel: the camera frames you and one enemy, and a flick of the right stick or mouse picks the next. T or d-pad right changes the everyday camera. Every attack rolls a d20, shown at the top of the screen with your bonus and the total. If it does not beat the enemy's armour class, they block or dodge it. Red rings on the ground show where a heavy blow will come down.

## The rules

Characters follow the fifth edition rules in the System Reference Document 5.1: nine races, twelve classes to level 10 with one subclass each, ability scores by standard array, point buy or 4d6, eighteen skills, saving throws, proficiency, about sixty spells with slots and concentration, short and long rests, and death saves. The numbers on the sheet are the numbers in the book. A few things bend so it can be played in real time by one hero:

- A round is 3 seconds and a minute is 30.
- Every hit point in the book is 3 here. Weapon and cantrip dice are as printed, because you swing many times a round. Anything that costs a slot or a use, or works once a round, does three times its dice.
- Experience comes quicker, so one road is enough to reach level 10.
- Features that help an ally help you instead, such as Bardic Inspiration.
- You get two short rests between long ones. A long rest is a shrine, or the start of a chapter.
- Races, subclasses and spells are only those in the SRD. There are no feats and no multiclassing. Backgrounds are this game's own.

## Changing it

Blows draw blood: drops that fall and mark the ground, stains on clothes and blades, and a pool under whoever dies. Settings has None, Some and A lot. Anyone who dies falls as a loose body, pushed the way the last blow was going.

The parts are in `src/`, joined in order of their number by `./build.sh` into `index.html`. Edit the parts, never `index.html`.

- `30_light.js`, `49_nature.js`, `50_world.js`: sky and weather, trees and leaves, ground, water and buildings
- `43_hides.js`: the fur and scales that beasts wear
- `46_people.js`: how heroes are dressed, and every monster with its numbers
- `47_rules.js`: races, classes, backgrounds, gear and spells, as tables
- `48_sheet.js`: works out a character from those tables
- `60_fight.js`: rolls, damage, monster behaviour, boss moves
- `61_magic.js`: what each spell and ability does, and resting
- `62_story.js`: the chapters, their layout, all the talking and endings
- `68_lands.js`: the open lands: camps, places, tasks, wondrous items, new creatures and the map
- `64_make.js`: character creation, levelling up, the sheet and the spell book
- `70_main.js`: camera, menus, saving, the loop

## Licences

three.js r160, MIT. Alegreya Sans, copyright 2013 The Alegreya Sans Project Authors, and Grenze Gotisch, copyright 2020 The Grenze Gotisch Project Authors, both under the SIL Open Font License 1.1 (https://openfontlicense.org).

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. The material has been changed as described above. This is an unofficial game, not made or endorsed by Wizards of the Coast.
