# SLEIGHBYTE '96

An original 90s-style platformer, built as a single web page with no downloads or libraries.
Every sprite, tile, backdrop, song and sound effect is generated in code.

> **Dec 24th, 1996.** The very last gift of the night fell through a crack in the world and into the Glitch.
> Pip, the tin courier, must chase it through four worlds before midnight.

## Screenshots

| | |
|---|---|
| ![Title screen](screenshots/title.png) | ![World map](screenshots/worldmap.png) |
| ![Neon Mall with the CRT filter](screenshots/mall.png) | |
| ![Tin Titan guardian](screenshots/guardian.png) | ![The Cybergrid](screenshots/cybergrid.png) |
| ![KRAMPUS.EXE says hello](screenshots/boss.png) | ![The secret Pocket Zone](screenshots/pocket.png) |

![Enemies of every world](screenshots/enemies.png)

## Play

Open `index.html` in any modern browser (phone or computer). Progress saves automatically in the browser.

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Move | Arrows / WASD | D-pad | Stick / D-pad |
| Jump | Z / Space | A | A |
| Dash | X / Shift | B | X / B |
| Pause | Enter / P | START or II | Start |

Turn your phone sideways and tap **FULL** for the best view.

## What's in it

- **Overworld map:** islands for each world, with Pip walking the paths between stages.
- **4 worlds, 9 stages:** Frostbyte Workshop (snowy toy factory), Neon Mall '93 (vaporwave mall),
  Midnight Rooftops (synthwave city in the rain), The Cybergrid (wireframe VR), then a boss fight
  against **KRAMPUS.EXE**, a haunted CRT monitor with horns and three phases: bullet spreads and dives,
  then falling error pop-ups, then a floor laser you have to jump. Worlds 1 to 3 end with a crowned guardian
  (Tin Titan, Cart King, Neon Gargoyle) that guards the exit gift.
- **Chips that change how you play:** Rocket Boots (double jump) after World 1, Turbo Chip (dash) after
  World 2. High-up tapes in early stages need them, so old stages are worth replaying.
- **Secret world:** find 18 mixtapes to open the Pocket Zone, two stages drawn in four shades of handheld green
  with floaty low gravity, its own song, a remix of every world's gimmick and the Pixel Ogre guardian.
- **30 hidden mixtapes**, 3 per stage, plus best times and S/A/B/C ranks per stage.
- **Sleigh Ride bonus round:** find 6 mixtapes to unlock a 60-second flight over the rooftops on a rocket
  sleigh. Dodge chimneys and icicles, grab bits for the Toy Shop, beat your best.
- **Three tin couriers:** Pip (all-rounder), Bolt (fast, lower jump, unlocked by clearing World 2) and
  Dot (floaty, high jump, unlocked by finding 12 mixtapes). Press down on the stage select to swap.
- **Trophy Room:** 14 trophies to earn, with a pop-up when you get one (Options > Trophies).
- **Daily Run:** an arcade island on the map (after World 1) holds a stage with a new layout and world every
  day, with its own best time.
- **Walkman power-up:** one gift block in every stage hides a Walkman. Grab it for 8 seconds of its own
  theme tune, extra speed and a rainbow trail, and anything you touch gets taken out.
- **City lights:** windows, neon signs and rooftop beacons glow and flicker (toggle in Options). On phones,
  Options also sets the touch button size and a left-handed layout.
- **Race your ghost:** every stage replays your best run as a see-through ghost (toggle in Options). Each
  stage shows its S-rank target time, and the results screen has a quick Retry (B).
- **Midnight Mode:** beat the game to unlock a harder replay with faster enemies (toggle in Options).
- **Toy Shop:** bits you collect are banked when you clear a stage. Spend them on Extra Heart, Mega Heart,
  Bit Magnet, Lucky Ribbon (better gift blocks) and Turbo Sneakers.
- Gift blocks, springs, crumbling blocks, checkpoint trees, stomp combos with impact pauses,
  walkers, flyers, hoppers and turrets, with their own designs in each world (wind-up toys, shopping-cart
  bots and winged floppy disks, pigeon bots, glitch cubes and virus orbs).
- **A gimmick per world:** slippery snow in the Workshop, moving walkways in the Mall, updraft fans on the
  Rooftops and on/off blocks that swap every few seconds in the Cybergrid.
- 27 hand-made level sections remixed into every stage, and an ending with a cast roll of every character.
- Tutorial signposts in the first stage, and hint signs when you unlock a new move.
- Chiptune soundtrack per world (8-bar songs with a second section), with a Sound Test in Options (WebAudio pulse/triangle/noise channels).
- Story beats: pager messages from HQ as you enter each world, an error-window greeting from the final boss
  and a blue crash screen when it goes down. Shooting stars and a sleigh crossing the moon in the sky.
- A foreground scenery layer in every world for extra depth.
- Optional CRT filter with scanlines, bloom and the odd glitch.

## Files

- `index.html` – page shell and touch controls
- `js/util.js` – pixel font, sprite builder, seeded random
- `js/audio.js` – chiptune sequencer and sound effects
- `js/input.js` – keyboard, touch and gamepad
- `js/art.js` – themes, tiles, parallax backdrops, sprites
- `js/levels.js` – level chunks and stage list
- `js/entities.js` – player, enemies, pickups, boss
- `js/game.js` – game states, rendering, saving
- `js/bonus.js` – the Sleigh Ride bonus round
