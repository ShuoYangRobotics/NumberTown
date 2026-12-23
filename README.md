# NumberTown

**NumberTown is an educational 3D browser game inspired by Numberblocks.** Choose a character from **Zero to Seventy**, explore a colorful town, and discover math through shapes, conversations, and play. Each character from One to Seventy contains exactly its number of equal-sized cubes. Zero is a floating smile.

Turn a number into a rectangle, a staircase, or a surprising connected shape without changing its cube count. Ask for a math fact, meet another number to hear a calculation involving both, or simply wander through the town. The game is designed for children to explore at their own pace, with optional spoken dialogue and on-screen speech bubbles.

![Numberblock characters exploring NumberTown's square and its colorful cube statue](docs/screenshots/town-square.jpg)

*The town square is a starting point for exploring both riverbanks and meeting number friends.*

## What you can do

- **Play with numbers:** control 71 characters, change their expressions, and transform their cube arrangements. Larger numbers can form butterflies, rockets, castles, bridges, and other funny shapes. Try Sixty-One’s diamond, Sixty-Seven’s rainbow and Seventy’s seven towers of ten. Select Sixty-Four and press **T** to turn an 8 × 8 square into a 4 × 4 × 4 cube. Math conversations cover addition, subtraction, multiplication, division, and number properties.
- **Explore a lively town:** visit 90 houses, 30 stores, a library, and a school. Cross three river bridges, follow flower-lined roads, meet ten cats and ten dogs, and watch 90 colorful Numberblobs bounce around and visit houses. Nearby blobs share 30 varied responses about math, weather, mountains, and the sea.
- **Find activities:** kick a football, visit the 18-cabin Ferris wheel, climb Sunny Hill, swim with sea life, and throw a beach ball. Ride a train through desert, rainforest, snow mountains, and farmland, learning animal facts along the way.
- **Explore the northern mountains.** Walk the winding trail to the 105 m terrace and 300 m lookout. For a view of both riverbanks and the sea, ride a cable car from the valley to the 1,000 m sky deck.

![Sixty-One through Seventy, from a purple diamond to seven rainbow columns](docs/screenshots/sixty-one-to-seventy.jpg)

*Press **Tab**, type a number, and press **Enter**. Press **T** to try [each character’s first transformation](docs/PLAYING.md#sixty-one-through-seventy).*

![The east-bank park with its Ferris wheel and colorful cabins](docs/screenshots/wheel-park.jpg)

*The Ferris wheel has 18 cabins. The park and football field sit on the east bank.*

![A Numberblock exploring the underwater garden among marine plants and sea life](docs/screenshots/underwater-garden.jpg)

*Swim up and down, follow the garden's seabed path, and discover corals, kelp, crabs, fish, and sea stars.*

![The mountain summit deck overlooking NumberTown and its surroundings](docs/screenshots/mountain-summit.jpg)

*Choose **Mountain trail → Follow trail**. The guide stops at 105 m. Choose **Continue to 300 m** for the second climb, or explore on foot.*

![Twenty-Seven riding a cable car above the winding mountain trail](docs/screenshots/cable-car.jpg)

*Choose **Cable car** and press **F** to board. You step off automatically at the 1,000 m station. Press **F** there to ride back down.*

## Run locally

You need **Python 3.9 or newer** and a browser with **WebGL 2** support. To get a fresh copy and start the game:

```sh
git clone https://github.com/ShuoYangRobotics/NumberTown.git
cd NumberTown
python3 serve.py
```

Already have the repository? Run `python3 serve.py` from its folder. Open [http://127.0.0.1:5181](http://127.0.0.1:5181) and keep the terminal running while you play. Press **Ctrl+C** in that terminal to stop the server.

If port 5181 is already in use, choose another port:

```sh
python3 serve.py --port 5182
```

Then open [http://127.0.0.1:5182](http://127.0.0.1:5182). The repository can live in any directory; the launcher always serves its own `dist/` folder, so this also works:

```sh
python3 /absolute/path/to/NumberTown/serve.py
```

**No package installation, build step, account, or internet connection is needed to play once the repository is downloaded.** Node.js and npm are not required; if you already use npm, `npm start` runs the same Python launcher. Three.js is included locally. Use the launcher instead of opening `dist/index.html` directly, because the game uses JavaScript modules.

## Basic controls

Click the game scene first to give it keyboard focus.

| Control | Action |
| --- | --- |
| **WASD** or arrow keys | Walk |
| Drag / mouse wheel | Rotate the camera / zoom |
| **Tab**, type **0–70**, then **Enter** | Choose a character |
| **M** | Open the town map and travel to a destination |
| **T** / **Shift + T** | Cycle arrangements / make a fresh connected crazy shape |
| **K** | Ask your selected character for a math fact |
| **Z / X** | Swim up / down; release to hold your height |
| **F** | Kick, pick up or throw a ball, or board a train or cable car at its stop |
| **Space** / **Esc** | Hop on land or hold for 2× train and cable car speed / leave the train only |

Sound starts muted. Use the sound button to hear character voices, robot-voiced Numberblobs, and pet greetings. Speech voices depend on the browser's installed English voices; speech bubbles also work silently. Unselected Numberblocks wander on their own, while friends you leave on a scenic trail or underwater stay where you put them.

## More information

- [Playing guide](docs/PLAYING.md): all controls, destinations, activities, shapes, and math speech.
- [Development guide](docs/DEVELOPMENT.md): source layout, tests, and browser debugging.
- [Character references](references/characters/README.md) and [Numberblob references](references/numberblobs/README.md): saved design references.
- [Audio credits](dist/assets/audio/README.md): the dog bark recording bundled with the game.

`dist/` is the authoritative, hand-edited game source. There is no separate `src/` copy or generated build to synchronize.
