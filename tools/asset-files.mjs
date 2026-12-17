import { FLEET } from '../fleet.js';

export const models = [
  'sedan-cabin.glb',
  'grounds.glb',
  ...FLEET.map((v) => v.id + '-exterior.glb'),
];
export const photos = [
  ...FLEET.map((v) => v.id + '-studio.webp'),
  'exam.webp',
  'city.webp',
  'country.webp',
];
