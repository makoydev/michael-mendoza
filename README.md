# Michael Mendoza

One page for my apps and games made with AI: <https://makoydev.github.io/michael-mendoza/>

It's plain HTML, CSS and JavaScript, with nothing to install or build. To run it on your own computer, start a small web server in this folder and open <http://localhost:8000>:

```sh
python3 -m http.server
```

## Files

- `index.html`: all the text, links and pictures
- `styles.css`: colors, type and layout
- `main.js`: the traveling dot, the ninja's moves, the binocular views, the plate calculator and the lift demos
- `lifts.js`: the poses for the lift demos
- `giant-bt/`: the Giant BT simulator, a page of its own
- `images/` and `fonts/`

## How the dot works

One red circle follows the page as it scrolls. It's the dot on the "i" in Michael, the sun behind the ninja, a weight plate for Strength Block, the eyepiece of the giant binoculars and the full stop at the end. Each stop is an empty box with a `data-a` attribute, and `main.js` moves the circle between them. To add a stop, copy one of those boxes into the new section and set its size and place in `styles.css`.

If someone's device asks for less motion, the circle doesn't travel. Every stop shows its own still dot.

## The Giant BT simulator

It has its own link: <https://makoydev.github.io/michael-mendoza/giant-bt/>. Add `?look=moon` to choose what it points at first: `mbs`, `moon`, `birds`, `orion`, `pleiades` or `jupiter`.

The view opens on the whole circle, shrunk to fit the screen. "Show life size" makes the Moon cover as much of your sight as it does at the real eyepiece, so the circle runs past the edges and you drag to look around it. Browsers can't tell how wide a screen is, so the size starts from a guess, and "Set your screen" fixes it with a bank card and your distance from the screen.

Power, field of view and brightness are calculated from published numbers. Glare, edge blur and ghost reflections are estimates from reviews.

## Credits

The fonts are Dela Gothic One and Figtree, both under the SIL Open Font License. Their licenses are in `fonts/`.

In the simulator, and in its pictures on the main page:

- The kingfishers were photographed in Singapore by Samuel Lee on iNaturalist ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The surroundings were extended and the picture was cropped.
- The Moon is lit from NASA LOLA elevation data over the USGS Clementine map.
- Star positions are from the HYG catalogue by Astronexus ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
- 3D is by three.js (MIT).
