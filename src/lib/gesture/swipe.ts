/** Where a release is heading, not just where it happened: a long drag or a flick both get there. */
export const SWIPE_DISTANCE_PX = 80;
/** Less travel than this is a tap, however fast the finger twitched. */
export const MIN_TRAVEL_PX = 10;
/** Velocity (px per second) against the drag that counts as changing your mind, not as jitter. */
const REVERSAL_VELOCITY = 100;
const DECELERATION = 0.995;

/** A critically damped spring: the default for anything that did not carry momentum. */
export const SPRING_SETTLE = { type: "spring", bounce: 0, duration: 0.35 } as const;

/** 1 = forward (finger moved left), -1 = back, 0 = spring back to where it was. */
export type SwipeDirection = -1 | 0 | 1;

/** How much further something released at this velocity would coast, as scrolling does. */
export function project(velocity: number): number {
  return ((velocity / 1000) * DECELERATION) / (1 - DECELERATION);
}

export function resolveSwipe(offsetX: number, velocityX: number): SwipeDirection {
  if (Math.abs(offsetX) < MIN_TRAVEL_PX) return 0;
  const along = Math.sign(velocityX) === Math.sign(offsetX);
  if (!along && Math.abs(velocityX) > REVERSAL_VELOCITY) return 0;
  const landing = Math.abs(offsetX) + (along ? Math.abs(project(velocityX)) : 0);
  if (landing < SWIPE_DISTANCE_PX) return 0;
  return offsetX < 0 ? 1 : -1;
}
