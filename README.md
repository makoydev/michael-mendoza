# Michael Mendoza

One page for my apps and games made with AI: <https://makoydev.github.io/michael-mendoza/>

It's plain HTML, CSS and JavaScript, with nothing to install or build. To run it on your own computer, start a small web server in this folder and open <http://localhost:8000>:

```sh
python3 -m http.server
```

## Files

- `index.html`: all the text, links and pictures
- `styles.css`: colors, type and layout
- `main.js`: the traveling dot, the ninja's moves, the plate calculator and the lift demos
- `lifts.js`: the poses for the lift demos
- `images/` and `fonts/`

## How the dot works

One red circle follows the page as it scrolls. It's the dot on the "i" in Michael, the sun behind the ninja, a weight plate for Strength Block and the full stop at the end. Each stop is an empty box with a `data-a` attribute, and `main.js` moves the circle between them. To add a stop, copy one of those boxes into the new section and set its size and place in `styles.css`.

If someone's device asks for less motion, the circle doesn't travel. Every stop shows its own still dot.

## Weights on the page

The numbers in the Strength Block pictures are samples, not anyone's real training weights. Keep it that way when you replace a screenshot.

## Credits

The fonts are Dela Gothic One and Figtree, both under the SIL Open Font License. Their licenses are in `fonts/`.
