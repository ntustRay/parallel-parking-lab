import { COURSE_NAMES } from './courses.js';

export const VENUES = { exam: '考試場地', city: '市區', country: '鄉村' };
export const STATIONS = Object.keys(COURSE_NAMES).map((kind, i) => ({
  kind,
  x: [-42, -20, 2, 21, 38][i],
  name: COURSE_NAMES[kind],
  front: [24, 16, 26, 17, 17][i],
  back: [24, 16, 10, 17, 17][i],
}));

export function venueOrDefault(value) {
  return Object.hasOwn(VENUES, value) ? value : 'exam';
}
