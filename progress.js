import { COURSE_NAMES } from './courses.js';
import { FLEET } from './fleet.js';

export function bestScores(saved, history) {
  const best = {};
  for (const key of Object.keys(COURSE_NAMES)) {
    const scores = history
      .filter((entry) => entry?.exercise === key && entry.passed === true)
      .map((entry) => entry.score);
    const valid = [saved?.[key], ...scores].filter(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100,
    );
    if (valid.length) best[key] = Math.max(...valid);
  }
  return best;
}

export function unlocked(best) {
  const count = Object.keys(COURSE_NAMES).filter((key) =>
    Object.hasOwn(best, key),
  ).length;
  return FLEET.slice(0, 2 + count);
}

export function vehicleFor(id, best) {
  return unlocked(best).find((spec) => spec.id === id) ?? FLEET[0];
}
