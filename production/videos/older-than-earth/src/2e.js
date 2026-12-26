// uses: beast_data place beasts lake
// 2E, 53.40 to 59.20: "And some of them were almost certainly inside other living things." One stream of your specks passes through everything alive at a lake.
film({ title: 'other living things', seconds: 5.8, stage: '3d', size: [1920, 1080], look: { ...SPACE, edge: 1, radius: 1.6, fill: '#1c2536' }, lens: { ...LENS, blur: .20, bloom: .62, exposure: 1.18, vignette: .32 },
  moves: { lift: [{ t: 0, v: 0 }, { t: 1.75, v: 0 }, { t: 3.35, v: 1, ease: 'soft', quiet: 'the stag lifts its head' }], wave: [{ t: 0, v: -7 }, { t: 1.2, v: -3.0, ease: 'soft', sound: 'air', db: -3, len: 1.3 }, { t: 2.45, v: -.2, ease: 'soft', sound: 'shimmer', db: -3, len: 1.1 }, { t: 3.55, v: 2.9, ease: 'soft', quiet: 'one long shimmer' }, { t: 5.1, v: 6.5, ease: 'soft', quiet: 'one long shimmer' }], leap: [{ t: 0, v: 0 }, { t: 3.98, v: 0 }, { t: 5.0, v: 1, ease: 'flow', sound: 'splash', db: -4, at: 'start', why: 'free fall' }] },
  focus: [{ t: 0, on: 'stag' }],
  camera: [{ t: 0, look: [-.34, .96, -.6], from: [-.11, .055, 1], wide: 5.5 }, { t: 5.8, look: [.16, .88, -.6], from: [.06, .035, 1], wide: 4.6, ease: 'soft' }],
  sound: { cues: [{ t: 2.42, s: 'chime', db: -6, pitch: .8, for: 'the stag lights up from inside' }, { t: 3.5, s: 'chime', db: -8, pitch: 1.1, for: 'the tree lights up' }, { t: 3.95, s: 'flutter', db: -4, for: 'birds pass' }, { t: 4.98, s: 'drop', db: -4, for: 'the fish drops back' }] },
  async setup(D) { await LAKE(D); }, draw(t, m, D) { LAKE_AT(D, t, m); } });
