film({ title: 'hook', seconds: 6.3, stage: '3d', size: [1080, 1920], look: NIGHT, lens: LENS,
  moves: {
    frost: [{ t: 0, v: .46 }, { t: 2.0, v: .74, ease: 'soft', sound: 'shimmer', db: -5 }, { t: 3.5, v: .74 }, { t: 6.3, v: .34, ease: 'soft', sound: 'air', db: -8 }],
    'seg.out': [{ t: 0, v: 0 }, { t: 1.95, v: 0 }, { t: 3.75, v: 1, ease: 'io', pull: .07, wind: .28, sound: 'rumble', db: 2 }],
    'seg.turn': [{ t: 0, v: 0 }, { t: 2.6, v: 0 }, { t: 4.15, v: .62, ease: 'soft', quiet: 'same move' }],
    spin: [{ t: 0, v: -.34 }, { t: 6.3, v: .10, ease: 'soft', quiet: 'turning' }] },
  follows: { chips: { of: 'seg.out', swing: .7, damp: .22, gain: .8 } },
  light: { key: [{ t: 0, v: 1 }, { t: 2.2, v: .85 }, { t: 3.4, v: .6 }], heat: [{ t: 0, v: 0 }, { t: 2.3, v: 0 }, { t: 3.35, v: 1.15, ease: 'out' }, { t: 4.4, v: .8, ease: 'soft' }, { t: 6.3, v: .95 }], seeds: [{ t: 0, v: 0 }, { t: 4.35, v: 0 }, { t: 5.5, v: 1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'earth' }, { t: 2.65, on: 'core', over: .7 }],
  camera: [{ t: 0, look: [0, .06, 0], from: [.10, .20, 1], wide: 2.95 }, { t: 2.2, look: [0, .08, 0], from: [.16, .16, 1], wide: 2.7 }, { t: 4.1, look: [.20, .10, 0], from: [.34, .20, 1], wide: 2.95 }, { t: 6.3, look: [.16, .12, 0], from: [.40, .14, 1], wide: 2.2, ease: 'soft' }],
  sound: { bed: 'night', hush: [[2.0, 2.6]], cues: [{ t: 2.6, s: 'crackle', for: 'crust' }, { t: 3.35, s: 'power-up', db: -3, for: 'heat' }, { t: 4.69, s: 'chime', db: -1, for: 'dead stars' }] },
  setup(D) { EARTH(D); }, draw(t, m, D) { EDRAW(t, m, D); } });
