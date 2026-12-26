/**
 * The still pictures, in numbers. Nothing from three.js in here, because the
 * page needs this before any 3D has been loaded.
 *
 * w, h   the frame they were taken in (tools/studio/stills.sh)
 * pin    the point, from the top, that stays put when a screen has another
 *        shape. Must match background-position in styles.css
 * near   how far the picture moves aside for the words in a session
 * stone  how far down the first stone stands in the picture
 */
export const STILL = {
  tall: { w: 540, h: 1170, pin: 0.45, near: [0, -0.21], stone: 0.59 },
  wide: { w: 960, h: 600, pin: 0.45, near: [0.19, 0], stone: 0.67 },
} as const;

export const isTall = (width: number, height: number) => width / Math.max(1, height) < 0.95;
export const stillFor = (width: number, height: number) => (isTall(width, height) ? STILL.tall : STILL.wide);

/**
 * How far the picture moves up at home, as a share of the screen, so that its
 * first stone clears words that begin at `floor`. Not so far that the ring
 * leaves the screen.
 */
export function liftFor(floor: number | null, width: number, height: number): number {
  if (floor === null) return 0;
  const s = stillFor(width, height);
  const grown = (Math.max(width / s.w, height / s.h) * s.h) / Math.max(1, height);
  const stone = (1 - grown) * s.pin + s.stone * grown;
  return Math.min(0.14, Math.max(0, stone - (floor - 0.1)));
}
