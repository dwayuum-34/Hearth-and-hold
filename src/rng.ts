// A seeded random number generator: the same seed always gives the same
// sequence of numbers, so the same seed always builds the same map.
let seed = 1;

export function setSeed(s: number): void { seed = s; }

export function rnd(): number {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
