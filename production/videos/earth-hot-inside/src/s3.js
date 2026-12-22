film({ title: 'seeds', seconds: 3.82, stage: '3d', size: [1080, 1920], look: NIGHT, lens: LENS,
  moves: { frost: [{ t: 0, v: .34 }, { t: 3.82, v: .30, quiet: 'ice' }], 'seg.out': [{ t: 0, v: 1.25 }, { t: 3.82, v: 1.5, ease: 'soft', quiet: 'drift' }], 'seg.turn': [{ t: 0, v: .62 }, { t: 3.82, v: .8, ease: 'soft', quiet: 'drift' }], spin: [{ t: 0, v: .02 }, { t: 3.82, v: .22, ease: 'soft', quiet: 'turning' }] },
  follows: { chips: { of: 'seg.out', swing: .7, damp: .22, gain: .2 } },
  light: { key: [{ t: 0, v: .6 }, { t: 3.8, v: .55 }], heat: [{ t: 0, v: .95 }, { t: 1.8, v: .62, ease: 'soft' }, { t: 3.82, v: .6 }], seeds: [{ t: 0, v: .55 }, { t: 1.2, v: .7 }, { t: 2.3, v: 1.25, ease: 'soft' }] },
  focus: [{ t: 0, on: 'core' }], camera: [{ t: 0, look: [.05, .12, 0], from: [.36, .10, 1], wide: 2.7 }, { t: 3.82, look: [-.18, .22, .2], from: [.62, .06, 1], wide: 1.25, ease: 'soft' }],
  sound: { bed: 'wonder', cues: [{ t: 2.3, s: 'shimmer', db: -2, for: 'uranium' }, { t: 2.5, s: 'chime', db: -5, for: 'uranium' }] },
  setup(D) { EARTH(D); }, draw(t, m, D) { EDRAW(t + 3, m, D); } });
