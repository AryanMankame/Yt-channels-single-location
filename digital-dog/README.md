# Digital dog

**He has moved.** Since 2 January 2027 he lives in his own repository, `digital-dog`, on the same GitHub account, and goes
online through Vercel from there. Change him there. This is the older copy, kept as it was.

A puppy in a sunny meadow, drawn live in 3D in the browser. Stroke him and he leans in, shuts his eyes and
rolls over. Flick the ball and he fetches it. Ask him to sit, lie down or give his paw, or give him a biscuit.
He has a name on his tag and five coats to choose from. There is nothing to win, and he is always glad to see you.

Separate from the YouTube channel and from `project-70`.

## Run it

```
npm install
node tools/serve.mjs      # then open the address it prints
```

The page itself (`page/`) is plain files and needs no build step.

## What is where

| File | What it does |
|---|---|
| `page/js/main.js` | Puts everything in the meadow, follows him with the camera, buttons, name and coat, draws less on slow devices |
| `page/js/mind.js` | What he feels like doing, and what he does when you ask, stroke, throw or offer something |
| `page/js/moves.js` | Walking, running, sitting, lying, rolling, paw, wagging, blinking |
| `page/js/rig.js` | Turns a pose into 46 bones; legs reach for the ground; ears and tail swing |
| `page/js/coat.js` | Grows his hair (about 136,000 hairs) and colours the coats |
| `page/js/things.js` | Collar, name tag, ball, biscuit, butterfly |
| `page/js/world.js`, `light.js` | Grass, flowers, sky and sunlight |
| `page/js/touch.js` | Fingers and mouse: stroking, throwing, calling him, walking round him |
| `page/js/keep.js` | Remembers his name and coat, in the browser and in your own claude.ai data |
| `tools/shape.mjs`, `sculpt.mjs` | His body as shapes, turned into `page/dog.json` (run `node tools/sculpt.mjs`, about 20 seconds) |
| `tools/vendor.mjs` | Rebuilds `page/vendor/three.js` with only the parts used, and copies the fonts |
| `tools/play.mjs` | Opens the page, plays with him by script and takes pictures, for checking changes |

## Made with

[three.js](https://threejs.org) (MIT) and the [Baloo 2](https://fontsource.org/fonts/baloo-2) typeface (OFL). Both licences are in `page/`.
