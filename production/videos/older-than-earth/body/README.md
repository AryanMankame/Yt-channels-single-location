# How `src/human.js` and `assets/` were made

Only needed if the body or the maps must be rebuilt. The finished files are already in `src/` and `assets/`.

- **Body:** a neutral, featureless mannequin from the CC0 MakeHuman base mesh (the MPFB2 data inside the PyPI package `anny`), eyes closed. The skeleton, heart and blood-vessel tree are our own shapes.
- **Maps:** the example images in the npm package `three-globe` 2.45.7 (MIT). Day and city-light images come from NASA, so the video description carries "Earth imagery: NASA". `heat.jpg` (lava crust) and `space.jpg` (nebula) are our own. The script for `space.jpg` was not kept.

Python packages: scipy, scikit-image, trimesh, fast-simplification (in a folder given as the first argument, `LIB`).

```
python3 -I make_human.py <anny>/data/mpfb2 <work folder> 31 30
python3 make_skeleton.py LIB
python3 make_vessels.py LIB
python3 pack.py LIB ../src/human.js
python3 make_maps.py LIB <three-globe>/example ../assets
```
