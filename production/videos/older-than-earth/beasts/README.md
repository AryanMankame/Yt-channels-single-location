# The stag and the T. rex (part 2)

Both are by **Quaternius, CC0 1.0** (free to use, no credit needed; we thank him in the description). They come from the npm package `@netforge/asset-library-files` 0.2.0, folder `library/lowpoly` (`trex.glb`, stag and many more animals). The files are packed with meshopt; the decoder is `meshopt_decoder.mjs` from the npm package `meshoptimizer`.

What we change: the low-poly shape is smoothed in the browser (`src/beasts.js`, two rounds of Loop subdivision), and gets our own skin, eyes and light. The T. rex's jaw is closed a little, the mouth filled, the arms shortened (a real T. rex's were tiny).

```
node poses.mjs <meshopt_decoder.mjs> <trex.glb> trex.json TRex_Walk 24 TRex_Idle 16     # poses of named clips
python3 jaw.py trex.json trex2.json 5.5                                                 # jaw 5.5 degrees, arms, mouth
node pack.mjs trex2.json stag_all.json ../src/beast_data.js                             # small numbers for the browser
```
`stag_all.json` comes from the same `poses.mjs` with the stag's eating clip (as `lift`, played once) and its idle clip.
