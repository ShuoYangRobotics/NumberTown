# NumberTown

**NumberTown is an unofficial 3D browser game inspired by Numberblocks.** Pick a number from 0 to 110 and explore a town built around counting and shapes. A child can turn 12 into three rows of four, rearrange the same cubes into two rows of six, and take the new shape for a walk. Friends share math facts in speech bubbles and optional English audio.

[Run locally](#run-locally) · [Controls](#basic-controls) · [Playing guide](docs/PLAYING.md) · [Shape catalogue](docs/SHAPES.md)

![The town square and its rotating cube sculpture](docs/screenshots/town-square.jpg)

## What’s new in 4.16.0

Since [4.14.0](https://github.com/ShuoYangRobotics/NumberTown/tree/359c2ef68fca6057816c920f25378f6dcf6d79af), the cast has grown from 71 to **111 playable characters**.

- **Meet 71–110.** The 40 new friends include superhero 80, octopus 88, the 10 × 10 square 100 and the 14-step staircase 105. Each has a voice profile, expressions and math facts about its shapes.
- **Start tall, then transform.** Every positive number starts in a tower one cube wide. Press **T** for the illustrated design and again for more shapes. Press **V** to fit through a narrow street. Zero is still a floating smile.
- **Choose a shape directly.** Press **G** to browse [5,505 gallery entries](docs/SHAPES.md) across the cast. Different orientations count separately. **Shift + T** generates a fresh connected shape outside that count.
- **Explore [Magic Land](docs/PLAYING.md#magic-land) west of town.** Characters turn black and white on a glowing grid. A live plot tracks their X and Y coordinates while the vertical Z axis shows height. Watch numbers and symbols form a heart, a double helix, a star and an infinity sign.
- **Travel in larger shapes.** Wider trails and deck entrances give the staircase room to climb. Adjusted bridge approaches, boarding spots and train exits help large characters get around. Roaming friends now favor nearby first stops in a crowd.

### Try a transformation

![Eighty as a caped superhero, a robot, a dinosaur and an eight-legged spider](docs/screenshots/eighty-hero.jpg)

*Press **Tab**, type **80**, and press **Enter**. Choose **Hero** first. Press **T** to turn the same 80 cubes into a robot, then a dinosaur, then a spider. [Meet Seventy-One through Eighty](docs/PLAYING.md#seventy-one-through-eighty).*

### Explore Magic Land

![Magic Land’s glowing grid with a live coordinate plot](docs/screenshots/magic-land.jpg)

*Choose **Magic Land** on the map. East increases X and north increases Y. Choose **Stage view** to watch the show, then walk to return to the grid. [Learn the controls](docs/PLAYING.md#magic-land).*

<details>
<summary>See more screenshots and try 81–110</summary>

![Eighty-One through Ninety as a star, bow tie, crown, clover, whale, game controller, palette, octopus, snowflake and lighthouse](docs/screenshots/eighties-transformations.jpg)

*Press **Tab**, type **88**, and press **Enter**. Press **T** for an 8 × 11 rectangle, then **T** again for an octopus. Press **G** to browse all 74 shapes or **V** to stand tall again. [See the designs and shapes for 81–90](docs/PLAYING.md#eighty-one-through-ninety).*

![The ten designs from 101 to 110, including 105’s staircase and 109’s silver square](docs/screenshots/101-110.jpg)

*Press **Tab**, type **105** and press **Enter**. Press **T** to unfold the fourteen steps. How many blocks are in the bottom row? Press **T** again to see the same 105 blocks in a new arrangement. [Explore 101–110](docs/PLAYING.md#one-hundred-and-one-through-one-hundred-and-ten).*

![Ninety-One through One Hundred, including Ninety-Nine with a missing corner and One Hundred as a red square](docs/screenshots/ninety-one-to-one-hundred.jpg)

*Press **Tab**, type **100**, and press **Enter**. Press **T** for a 10 × 10 square, again to spell out 100, and once more to build a castle courtyard. [Try the other transformations for 91–100](docs/PLAYING.md#ninety-one-through-one-hundred).*

![Ten alternate forms including a racing car, a pink hourglass and a cat](docs/screenshots/101-110-shapes.jpg)

*Choose **110**. Starting from its tower, press **T** twice for a cat face, then once more for a grand piano with ten white keys.*

</details>

## Around town

- Visit 90 houses, 30 stores, the library and the school. Look for ten cats, ten dogs and 90 bouncing Numberblobs.
- Cross the river for football, an 18-cabin Ferris wheel or a train ride through four animal habitats.
- Walk up to the 105 m and 300 m lookouts, or ride the cable car to the 1,000 m sky deck.
- Head south for the beach, then dive into the underwater garden.

<details>
<summary>See the park, underwater garden, mountain trail and cable car</summary>

![Sixty-One through Seventy, from a purple diamond to seven rainbow columns](docs/screenshots/sixty-one-to-seventy.jpg)

*Press **Tab**, type a number, and press **Enter**. Press **T** for the designs above, then again to try [each character’s next transformation](docs/PLAYING.md#sixty-one-through-seventy).*

![The east-bank park with its Ferris wheel and colorful cabins](docs/screenshots/wheel-park.jpg)

*The Ferris wheel has 18 cabins. The park and football field sit on the east bank.*

![A Numberblock exploring the underwater garden among marine plants and sea life](docs/screenshots/underwater-garden.jpg)

*Swim up and down, follow the garden's seabed path, and discover corals, kelp, crabs, fish, and sea stars.*

![The mountain summit deck overlooking NumberTown and its surroundings](docs/screenshots/mountain-summit.jpg)

*Choose **Mountain trail → Follow trail**. The guide stops at 105 m. Choose **Continue to 300 m** for the second climb, or explore on foot.*

![Twenty-Seven riding a cable car above the winding mountain trail](docs/screenshots/cable-car.jpg)

*Choose **Cable car** and press **F** to board. You step off automatically at the 1,000 m station. Press **F** there to ride back down.*

</details>

## Run locally

You need **Python 3.9 or newer** and a browser with **WebGL 2** support. Run these commands in a terminal for a fresh copy.

```sh
git clone https://github.com/ShuoYangRobotics/NumberTown.git
cd NumberTown
python3 serve.py
```

If you already have a clone on `main`, run `git pull --ff-only` in its folder to get the latest version, then `python3 serve.py`.

Open [http://127.0.0.1:5181](http://127.0.0.1:5181) and keep the terminal running while you play. Press **Ctrl+C** in that terminal to stop the server.

If port 5181 is busy, you can choose another port.

```sh
python3 serve.py --port 5182
```

Then open [http://127.0.0.1:5182](http://127.0.0.1:5182). The launcher serves its own `dist/` folder. You can also run it from another directory.

```sh
python3 /absolute/path/to/NumberTown/serve.py
```

**No package installation, build step, account, or internet connection is needed to play once the repository is downloaded.** If you already use npm, `npm start` runs the same Python launcher. Three.js is included locally. Use the launcher instead of opening `dist/index.html` directly, because the game uses JavaScript modules.

## Basic controls

Click the game scene first to give it keyboard focus.

| Control | Action |
| --- | --- |
| **WASD** or arrow keys | Walk |
| Drag / mouse wheel | Rotate the camera / zoom |
| **Tab**, type **0–110**, then **Enter** | Choose a character |
| **M** | Open the town map and travel to a destination |
| **T** / **Shift + T** | Cycle through shapes / make a fresh random shape |
| **G** / **V** | Choose a shape from the gallery / return to a one-cube-wide tower |
| **K** | Ask your selected character for a math fact |
| **Z / X** | Swim up / down. Release to hold your height |
| **F** | Kick, pick up or throw a ball, or board a train or cable car at its stop |
| **Space** / **Esc** | Hop on land or hold for 2× train and cable car speed / leave the train only |

Sound starts muted. Use the sound button to hear character voices, robot-voiced Numberblobs, and pet greetings. Speech voices depend on the browser's installed English voices. Speech bubbles also work silently. Unselected Numberblocks wander on their own, while friends you leave on a scenic trail or underwater stay where you put them.

## More information

- [Playing guide](docs/PLAYING.md) covers all controls, destinations, activities, shapes, and math speech.
- [Development guide](docs/DEVELOPMENT.md) covers the source layout, tests, and browser debugging.
- [Character references](references/characters/README.md) and [Numberblob references](references/numberblobs/README.md) collect the design references.
- [Audio credits](dist/assets/audio/README.md) list the source of the dog bark recording.

`dist/` is the authoritative, hand-edited game source. There is no separate `src/` copy or generated build to synchronize.
