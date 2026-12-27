# KOMOREBI

A photoreal driving game in a Japanese forest that runs in the browser. Every mesh, texture, shader and sound is made in code, no downloaded models, images or audio.

![The car on a dirt lane between cedars](docs/media/hero.jpg)

*Komorebi* (木漏れ日) is the light that falls through leaves.

Most pictures here come from the trailer. It was rendered offline in 4K with the engine of the game, so the game itself looks simpler while you drive. The ones of the garage and the tunnel are from the running game.

[Watch the trailer](https://github.com/Leonxlnx/komorebi/releases/latest)

## Play

**[Play KOMOREBI on claude.ai](https://claude.ai/artifact/AV8f7sBcorcrrtaCtFRTgq)**, right in the browser, with nothing to install. It needs WebGL 2, so a current Chrome, Edge or Firefox, and a real graphics card helps a lot.

You can also [build it yourself](#build). That gives you `KOMOREBI.html`, one file that opens with a double click, with no server and no network. Photo mode can save its pictures there.

This is a fork of [Leonxlnx/komorebi](https://github.com/Leonxlnx/komorebi) with Endless Drive, the Thunder Straight and a garage of twelve cars. The original game is in [its releases](https://github.com/Leonxlnx/komorebi/releases/latest).

| Key | Action |
|---|---|
| WASD or arrows | Drive |
| Space | Handbrake |
| C | Camera |
| R | Back to the lane |
| L | Lights |
| F | Photo mode |
| H | Hide the display |
| Esc | Pause |

A gamepad and touch work too. The interface is in English, German is in the settings.

## Twelve cars

![Suzaku in evening light and Kaguya at night](docs/media/vision.jpg)
![Nine more of the twelve cars in the forest](docs/media/cars.jpg)

| Car | | Power | Weight | 0 to 100 km/h | Top speed |
|---|---|---|---|---|---|
| **Hayate**, gale | open V12 racer | 740 hp | 1,460 kg | 3.8 s | 349 km/h |
| **Tsubame**, swallow | flat six behind the seats | 362 hp | 1,190 kg | 3.9 s | 287 km/h |
| **Shirasagi**, white heron | grand tourer of the sixties, small V12 | 300 hp | 1,120 kg | 5.1 s | 269 km/h |
| **Suzume**, sparrow | tiny open two-seater | 125 hp | 690 kg | 6.2 s | 196 km/h |
| **Yaiba**, blade | wedge of the seventies, V12 | 455 hp | 1,420 kg | 4.4 s | 300 km/h |
| **Kitsune**, fox | rally car of the eighties, five-cylinder turbo | 531 hp | 1,110 kg | 3.0 s | 237 km/h |
| **Shizuku**, droplet | streamliner of the thirties, supercharged straight eight | 211 hp | 1,360 kg | 6.9 s | 209 km/h |
| **Arashi**, storm | endurance racer with twelve open trumpets | 450 hp | 860 kg | 3.4 s | 318 km/h |
| **Raijin**, god of thunder | hybrid hypercar, V8 with two turbos | 1,253 hp | 1,450 kg | 2.1 s | 380 km/h |
| **Hotaru**, firefly | electric, one motor per wheel | 1,924 hp | 2,080 kg | 2.2 s | 387 km/h |
| **Suzaku**, vermilion bird | vision car, V16 with four turbos under a tail of feathers | 2,101 hp | 1,580 kg | 2.0 s | 472 km/h |
| **Kaguya**, moon princess | vision car, a gas turbine that feeds four electric motors | 2,449 hp | 1,690 kg | 2.0 s | 517 km/h |

Speed and acceleration are measured, not made up: a script drives every car on flat asphalt in the game's own physics and writes down what it can do. Each car has its own engine, gearbox, tyres, weight and sound. Five of them drive all four wheels, one only hums, and one sounds like a jet. Paint and rims are up to you.

![The garage](docs/media/garage.jpg)

## Five levels of detail

| Level | Made for |
|---|---|
| Low | computers without a real graphics card |
| Medium | integrated graphics and the plain Apple M chips |
| High | the look of Ultra in version 1.0 |
| Ultra | graphics cards, with extra undergrowth |
| Max | strong graphics cards, about three times the plant triangles of High |

Auto picks a level at the start and corrects it while you play. You can fix one in the settings. Every level has a budget of pixels: on a large screen about half as many are drawn per side as the finished picture has, the others come from the pictures before.

Milliseconds per picture in the maple lane on an Apple M4 that also ran other programs. 60 pictures per second leave 16.7 for each:

| Screen | Low | Medium | High | Ultra | Max |
|---|---|---|---|---|---|
| 1920 x 1080 | 7 | 15 | 17 | 17 | 21 |
| 3840 x 2160 | 7 | 16 | 26 | 39 | 61 |

## What is in it

- Free drive, an endless lane through a forest that keeps growing, time trial against your own ghost, drift scoring, a garage with twelve cars and photo mode
- Three routes with a cedar forest, maples, a bamboo grove, a creek ford, a waterfall, shrine gates and a mountain ridge
- The Thunder Straight: 4.7 km of wide asphalt south of the map, with a tunnel of 700 m in the middle. Reach it without a cut from Cedar Lane in free drive, or as the fourth route of the time trial, out and back
- Six kinds of weather and light, from sunbeams to a moonlit night
- Twelve hidden stone lanterns

![Kaguya at 513 km/h in the tunnel of the Thunder Straight](docs/media/tunnel.jpg)
![The car in front of the tea house in evening light](docs/media/teahouse.jpg)
![The car in the bamboo grove](docs/media/bamboo.jpg)

## How it works

three.js is only the base for WebGL 2. On top of it sits an own renderer: shadow cascades, a live reflection probe at the car, a geometry buffer with one light pass, ambient occlusion, a baked volume of sky visibility for the light under the trees, volumetric air, temporal upsampling, motion blur and a film grade.

- **Plants** are modelled leaf by leaf and needle by needle, then photographed into texture arrays while the game starts.
- **The landscape** is grown once by the build: lanes, erosion, creek, and the place of every plant.
- **The cars** are sculpted as mathematical solids and turned into triangles by a tool of this repository. One driving model with tyres, drivetrain and surfaces carries them all.
- **The sound** is synthesised live: engines, tyres, forest, rain and music. An engine is a model of its valves and pipes, so a flat six, a five-cylinder turbo and a V12 sound the way they are built.

[docs/CONTRACT.md](docs/CONTRACT.md) describes the units, the render core and the interfaces between the parts.

## Build

```
npm install
npm run dev      # http://localhost:5175
npm run build    # writes KOMOREBI.html
```

The first build grows the landscape and takes a minute or two. Node 20 or newer.

## Credits

Built with Claude Opus 5.6 in Claude Code. three.js and esbuild are the only things that were not made for this game.

The music in the trailer is "Drums Epic Action" by Alec_Koff from [Pixabay](https://pixabay.com/music/rock-drums-epic-action-493411/). It is not part of the game.

## License

[MIT](LICENSE)
