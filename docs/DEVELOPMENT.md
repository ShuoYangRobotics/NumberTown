# Developing NumberTown

Start with the [local launch instructions](../README.md#run-locally). Playing requires Python 3.9+ and a WebGL 2 browser. Node.js 22+ is needed only for the JavaScript tests; npm is an optional command wrapper.

## Source and local workflow

**`dist/` is the authoritative, hand-edited source.** The browser loads these HTML, CSS, and JavaScript files directly. There is no duplicate `src/` tree, transpiler, bundler, or generated build step. Edit the files in `dist/` and refresh the browser.

`serve.py` uses only the Python standard library. It serves the `dist/` beside the script, independently of the current working directory, and defaults to `127.0.0.1:5181`. Run it from the repository root with `python3 serve.py`, or pass its absolute path from another directory. Use `--port 5182` for another local port and Ctrl+C to stop it. `npm start` invokes this same launcher.

The renderer is vendored in `dist/vendor/`: Three.js r180 and its MIT license. The game uses local modules and procedural geometry, so it needs no package installation or external asset downloads. Keep the vendored modules and license together when updating the renderer.

## Source map

Paths below are relative to the repository root.

| File | Responsibility |
| --- | --- |
| `serve.py` | Local HTTP launcher and command-line options |
| `package.json` | Optional start and JavaScript test commands |
| `dist/index.html`, `dist/styles.css` | Game controls, dialogs, layout, and responsive styling |
| `dist/game.js` | Scene setup, camera, input, selection, game loop, and interface integration |
| `dist/character-data.js` | Number identities, cube layouts, display dimensions, and collision sizes |
| `dist/characters3d.js` | Character geometry, expressions, accessories, and animation |
| `dist/eighty.js` | Eighty’s six arms, mask, badge, cape animation, and placement of the face and feet on special shapes |
| `dist/eighties.js`, `dist/nineties.js`, `dist/hundreds.js` | Facial details, colors and accessories for 81–110 |
| `dist/play-forms.js` | Starting towers and shape order during play |
| `dist/shape-gallery.js` | SVG previews and direct selection of arrangements |
| `dist/arrangements.js` | Factor rectangles and cuboids, connected silhouettes, seeded random growth, and safe shape placement |
| `dist/character-shortcut.js` | Tab-and-number selection, validation, and focus behavior |
| `dist/geography.js` | Shared world bounds, river course, coast, bridges, hills, and activity offsets |
| `dist/magic-land.js` | Grid bounds, coordinate conversion, stage choreography and temporary black-and-white character materials |
| `dist/magic-plot.js` | Live position, north-up coordinate plot and grid resizing |
| `dist/world-data.js` | Buildings, roads, scenery obstacles, destinations, and spawn positions |
| `dist/world3d.js` | Town geometry, spinning cube statue, pond, vegetation, and furniture |
| `dist/terrain-data.js`, `dist/terrain.js` | Walking heights and collision data; river, bridges, hill, beach, and sea rendering |
| `dist/mountain-route.js` | Summit route, elevations, boundaries, landmarks, and progress |
| `dist/mountain-summit.js` | Paved mountain path, railings, 105 m terrace and 300 m lookout |
| `dist/mountain-walk.js` | Guided walking with a stop at the terrace in both directions |
| `dist/cable-route.js` | Alpine terrain, station footprints, passenger placement and paired cabin motion |
| `dist/cable-car.js` | Station roofs, suspended cabins, cable geometry and 1,000 m sky deck |
| `dist/park.js` | Ferris wheel, upright cabins, and park scenery |
| `dist/football.js` | Pitch and ball geometry, kicks, dribbling, physics, scoring, and reset |
| `dist/water-ball.js` | Beach ball geometry, pickup, carrying, throw arcs, buoyancy, shoreward current, and sand drag |
| `dist/sea-life.js` | Fish schools, sea stars, and turtles with swimming, beach approach, and basking cycles |
| `dist/swimming.js` | Absolute swimming altitude, Z/X controls, seabed and surface limits |
| `dist/underwater-garden.js` | Garden road loop, marine plants, crabs, corals and sea urchins |
| `dist/train-park.js` | Eastern landscapes, animals, track, occupied train movement and boarding |
| `dist/animal-facts.js` | Animal facts and proximity encounters with depth checks and cooldowns |
| `dist/water-view.js` | Depth, complete character immersion, and underwater camera transitions |
| `dist/ground-marker.js` | Selection ring and shadow that follow sloping ground |
| `dist/town-map.js`, `dist/map-view.js` | Large map, bounded pan/zoom, follow marker, responsive destinations, and label visibility |
| `dist/road-flowers.js` | Deterministic verge planting clear of roads, doors, water, and activities |
| `dist/town-pets.js` | Twenty instanced cats/dogs, validated road graph, wandering, and approach greetings |
| `dist/assets/audio/` | Bundled CC0 dog recording and source/license credits |
| `dist/numberblobs.js` | Ninety instanced bouncing residents, shared road graph, home entrance routes, and proximity greetings |
| `dist/numberblob-dialogue.js` | Thirty shuffled responses, readable math, and separate robot speech profiles |
| `dist/pet-sounds.js` | Recorded dog barks, generated meows, gesture-based activation, and cancellation of playing/pending audio |
| `dist/camera-clearance.js` | Roof and wall sight lines; gentle automatic camera lift |
| `dist/navigation.js` | Camera-relative movement, collision checks, and safe positions |
| `dist/roaming.js` | Destination choice, route planning, and unselected character movement |
| `dist/scenic-stay.js` | Hill and mountain regions where user-controlled friends retain their position |
| `dist/personalities.js` | Emotions, contextual dialogue, and truthful math facts for the current form |
| `dist/voice-profiles.js` | Stable per-number pitch, rate, volume and available English voice selection |
| `references/characters/` | Available original user-supplied character references and archive index |
| `dist/math-conversations.js`, `dist/number-encounters.js` | Exact pair arithmetic, spatial meetings, and conversation cooldowns |
| `dist/speech.js` | Conversion of written equations into spoken operator words |
| `dist/vendor/` | Pinned Three.js modules and license |
| `tests/` | JavaScript behavior and geometry checks; Python launcher checks |

## Working with game data

World coordinates use **+x east, +z south, and +y up**. The world spans **1,670 × 1,450** units, from x = −600 to 1070 and z = −760 to 690. `WORLD.width` is the eastern boundary. Use `WORLD.width - WORLD.minX` for the horizontal span. Shared geographic data drives rendering, collision boundaries, and the map. Keep these representations aligned when changing a place.

Magic Land uses a local graph with **+X east, +Y north, and +Z up**. Its origin is at world (x, z) = (−460, 218), with 12 blocks per graph unit and ground axes from −10 to 10. Use `plotPosition(player, height)` for the conversion. The plot shows (X, Y) with north up regardless of camera rotation. Crossing the edge swaps the model’s materials and restores them on exit. The underlying cube colors stay intact.

The town island ends at the coastline; the bay has its own sloping sand geometry and a transparent water surface. The seabed uses the same height function as walking and wildlife, reaching −18 beyond the 120-unit descent.

Characters are identified by their **number**, from 0 through 110. The cast has 111 entries. Use the last character’s number as the upper selection bound. Zero has no occupied cube cells but has finite display and navigation dimensions. Numbers 1–110 have exactly their number of unit cubes, totaling 6,105.

Keep the illustrated designs in `CHARACTERS` for portraits and reference. Use `startingForm(number)` and its metrics when spawning a player or roaming friend. The play cycle moves the existing single column to the front, then follows the canonical order without duplicating the column. The gallery and keyboard share the `playForms(number)` cycle. The [shape counts](SHAPES.md) total 5,505 entries, including Zero’s smile, One’s cube, and Two’s three orientations. Fresh random shapes made with Shift + T are outside that count.

The first designs for 91–100 pair a flat picture or staircase with 3D builds. Most of their small sculptures start with a 30-cell silhouette repeated in three layers, then add the ones. One Hundred’s castle has 80 wall cubes around the courtyard, 12 in the towers, and 8 battlements.

For 101–110, the first two special forms are a picture and a 3D model. The gallery adds two entries per number, from 102 for 101 to 120 for 110. The models in `HUNDRED_MODELS` use a core of 100 cells. Keep the colored extras in character order when adapting a model for another number. One Hundred and Five’s fourteen steps are the widest illustrated design, with a ground radius of `Math.hypot(7, 0.5)`. Check gates, ramps, arrival points and room to turn when adding a wider friend.

Arrangement changes preserve number identity, exact cube count and the color/outline multiset. Every arrangement uses unique integer grid cells connected through cube faces. `createCrazyArrangement(number, seed)` generates a deterministic bounded random form; Shift + T supplies a fresh seed. Shape metadata labels irregular bodies without treating their bounding rectangle as a filled body. Use the current definition for geometry, collision size, and shape-specific speech. Math facts distinguish a number property, such as 27 being a cube number, from the shape currently being shown. The game limits number dialogue to the selected character; nearby cats and dogs have their own brief greeting bubbles and calls. Pet and number movement share dynamic collision avoidance without adding moving pets to cached static navigation grids. Animal encounters share the same speech pipeline, with global and per-species cooldowns. Swimming stores the absolute feet height in `swimY`; camera, carrying, immersion and character rendering all use that height. Empty trains never advance their motion clock. Switching characters and fast travel disembark before changing the active friend or position.

After changing the shape collection, run `node scripts/shape-catalogue.mjs` to rebuild the [shape guide](SHAPES.md) from the playable galleries.

## Tests

Run commands from the repository root. No dependency installation is required.

With **Node.js 22+**, run the JavaScript suite:

```sh
npm test
```

The equivalent command without npm is:

```sh
node --test --test-concurrency=1 tests/*.test.js
```

Tests cover character geometry and arrangements, counts, controls, Magic Land dialogue, collision and terrain behavior, roaming and scenic stays, football, beach ball physics, shallow-water boundaries, park animation, math facts, and speech conversion. Test files run sequentially so CPU-heavy suites do not compete with roaming frame-budget checks.

Run the Python launcher tests with Python 3.9+:

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
```

## Browser checks

Open [http://127.0.0.1:5181/?debug=1](http://127.0.0.1:5181/?debug=1) for coordinates, camera angles, shape and cube counts, rendering statistics, roaming/staying state, beach ball position and carrier, and runtime errors. Adjust the port in the URL if you started a different one.

For interface or rendering changes, check the affected behavior in the browser as well as the relevant tests. Useful checks include Zero and a wide transformed character, number entry and keyboard focus, touch controls at a narrow viewport, collision near scenery, and the map’s destination buttons. Changes to character speech should keep the displayed equation intact and stop the previous voice when switching friends.

In [Magic Land](PLAYING.md#magic-land), rotate the camera and confirm that the plot keeps north at the top. Switch acts, leave the stage view by walking, and check that colors return when the friend exits the grid. Test changing shape both inside and outside the grid.

See the [playing guide](PLAYING.md) for the expected controls and activities.

Houses and stores are generated in `world-data.js`, and each bank’s counts appear in `?debug=1` diagnostics. The train park’s authored scenery is offset through `TRAIN_PARK_OFFSET`, while all public coordinates and physics use world space.

Number encounters use body-edge distance and vertical separation. Only the active visible character speaks, with a shared 12-second quiet interval, a 45-second unordered-pair cooldown, and alternating solo/nearby math. Named voices must be recognized natural English voices; browser-default English is the fallback. Speaker identities are deduplicated across quality variants, preferring premium/enhanced local voices. Each of the 111 characters has a stable pitch/pace combination, within pitch 0.90–1.16 and rate 0.90–1.08, at full volume. Adjacent profiles contrast even with one installed voice.

Dog greetings use `dist/assets/audio/dog-bark.wav`, a bundled recording decoded once when sound is enabled. A pending greeting is canceled if sound is muted, the friend changes, or another pet call replaces it. The debug panel shows `pets.audio.bark` (`idle`, `loading`, `ready`, or `unavailable`) and pending/playing state. Fetch or decoding failure leaves the game and cat calls working.

Numberblob homes share `NUMBERBLOB_HOMES` entrance metadata with the hollow house models. Ordinary characters still collide with whole houses. A blob may ignore only its destination house obstacle while following its own validated doorway corridor; other walls, water and residents stay solid. The simulation reuses the pets’ road graph instead of running ninety path searches each frame. Numberblobs are residents, not selectable Numberblocks, and do not contribute to cube totals. Their thirty-response shuffled bag is shared across the town. Blob greetings and selected-character facts share the speech channel and alternate, with global/per-resident cooldowns. The debug panel exposes resident positions, movement and home visits under `numberblobs`.

The original user-supplied Numberblob pictures are archived unchanged in `references/numberblobs/`.
