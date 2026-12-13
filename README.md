# Tideglass: The Last Light

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/DJNEUHF/tideglass-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/DJNEUHF/tideglass-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A single-player shore-fishing game on a 1280×720 canvas. One coast, three
waters, and a twelve-minute working day that slides from dawn through day
and dusk into night. Every cast is a wager: read the bobber, set the hook
at the decisive plunge, then manage tension against a fish that runs,
leaps, and would love to snap your line. Sell your catch or keep it in the
log, upgrade your tackle, and beat your best day.

Everything is drawn with canvas primitives and every sound is synthesized
with WebAudio — no image, font, or audio files, and no network requests.
Open `game/index.html` in a browser and fish.

## How to play

1. Pick a spot: **Glasswater Cove** (calm, quick bites), **Bracken Mouth**
   (windy estuary, strong runs), or **Lantern Shelf** (deep water, rare
   giants, best at night).
2. Aim with the mouse, hold **Space** or the mouse button to charge, and
   release to cast. Wind pushes the cast sideways; farther water holds
   rarer fish.
3. Watch the bobber. A single quick dip is a false nibble — striking then
   spooks the fish. A true bite dips twice, pauses, then the bobber
   **plunges**: press **F** (or click) in that moment to set the hook.
4. Fight: hold **Space** to reel and drain the fish's stamina, release to
   let tension fall, and lean with **A/D** against the fish's announced
   left/right run. Tension in the green band is safe; at the snap
   threshold the line breaks, and a fully slack line lets the hook slip.
5. On landing, **Enter** sells the fish, **K** keeps it in your log.
   Spend coins in the shop (**E**) on better rods, stronger line, salt
   shrimp bait, and a luminous lure. Check the catch log with **L**.
6. At the end of the twelve-minute day you are settled up: net earnings,
   bonuses for landed and kept fish and a full species set, penalties for
   snapped lines and missed hooks. Your best day score is saved locally.

## Features

- Three fishing spots with distinct shorelines, palettes, species tables,
  bite rates, wind, and preferred casting distances.
- Four day phases (dawn, day, dusk, night) that recolor the scene and
  genuinely change which fish bite where.
- Six species with hand-drawn silhouettes and markings — pebble dart,
  copper bream, reed pike, moon perch, glass eel, and the armored crown
  sturgeon — each with its own weight range, value, and fight character.
- Bobber-reading hook timing: false nibbles versus the decisive plunge.
- A tension/stamina/lean fight with directional runs, surface leaps,
  line-color feedback, snap and hook-slip failures.
- A tackle shop (two rod tiers, two line tiers, one-cast bait, luminous
  lure), a persistent catch log, day-end settlement and scoring, pause,
  mute, and a help overlay.
- Synthesized ambience and effects: sea wash, wind, phase drone, cast,
  plop, bite ping, reel ratchet, splashes, and coin chimes.
- Deterministic demo scenes for screenshots: append `?demo=fight`,
  `?demo=catch`, `?demo=log`, or `?demo=spot` to the page address.

## Controls

| Action | Keys / mouse |
| --- | --- |
| Aim | Mouse over the water |
| Charge and cast | Hold and release Space or left mouse button |
| Set the hook | F or click, on the bobber's plunge |
| Reel | Hold Space (or hold mouse) |
| Lean against a run | A / D (or arrow keys) |
| Sell / keep catch | Enter / K |
| Choose spot | 1 / 2 / 3 or click the spot strip |
| Shop / log / help | E / L / H |
| Pause / mute | Esc / M |
| Return to title | R (from pause, with confirmation) |

## File map

- `game/index.html` — page shell; loads the ES modules.
- `game/src/main.js` — boot, animation loop, input routing, rendering.
- `game/src/game-state.js` — shared state, spot/phase/species tables,
  day clock, seeded RNG, effects helpers.
- `game/src/input.js` — pointer/keyboard mapping and button hit-testing.
- `game/src/world.js` — palettes, sky, water, shorelines, boat and angler.
- `game/src/fishing.js` — casting, bite attraction, bobber cues, hook
  timing, weighted fish selection.
- `game/src/fight.js` — tension, stamina, runs, snap/slip rules, landing.
- `game/src/fish-art.js` — species-specific fish drawing.
- `game/src/ui.js` — HUD, panels, buttons, overlays.
- `game/src/economy.js` — shop, purchases, selling/keeping, scoring.
- `game/src/audio.js` — WebAudio synthesis and ambience.
- `game/src/demo.js` — frozen deterministic demo scenes.
- `main.ts` — submission packager with offline/screenshot preflight.
- `screenshots/` — the four demo-scene captures.

## License

MIT — see `LICENSE`.
