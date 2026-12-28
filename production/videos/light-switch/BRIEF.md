# Film 2: where does the light go when you switch it off? (started 2026-12-28)
**The user said: start building; don't spend too long; same voice (Zeno) and same music as the last film.**
**Status:** test shot sent (17 s), script v1 in `SCRIPT.md`. Waiting for the user on both. Next: voice in Google AI Studio (Zeno), then the shots, then `flat/music.py` style music. Title and thumbnail still open.
**The look:** `sim/room.c` follows light through a bedroom with real travel times (path tracing). One run (3 min at 960x540, 420 samples) gives every moment of one camera angle. Build: `gcc -O3 -march=native -ffast-math -fopenmp room.c -o ../build/room -lm`, run `../build/room 960 540 420 200 12 ../build/a.f32 1.75 1.45 4.45 2.25 1.0 0.6 62` (last seven: camera, target, view angle). `sim/clip.py` makes the clip (40 s).
The last leg to the camera is left out on purpose: we show where the light is, not when an eye would get it.
**Plan to stay fast:** one room, about 6 camera angles, plus an infrared version of the same room, and the old film's star scenes for parts 6 to 8.
**Checked with our own sums:** darkness crosses the room in about 10 ns; gone well under 1 microsecond; light in the room about 0.1 microjoule (3 W for about 37 ns), a 0.5 mm grain of sand falling 50 cm about 0.8 microjoule; Moon 1.3 s; Neptune about 4 h; Vega 25 light-years.
**Demand (98 results, 2026-12-28):** same-question hits: 1.27M (47.9K subs), 471K, 86K, 45K, 34K, 12K. Most copies under 5K; half of all results under about 150. Nearly all are 15 minutes to 2 hours of talking.
**Comment hook:** "Tell me your age, I'll tell you which star your first light has reached." Only keep it if we really answer.
**Voice (2026-12-28, evening):** the user finds Zeno still a bit robotic and is testing Sadaltager and Algieba himself in Google AI Studio. Test text and a night-time style line sent. Don't record the film until he picks.
