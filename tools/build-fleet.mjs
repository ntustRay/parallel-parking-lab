import { execFileSync } from 'node:child_process';
import { CAR } from '../vehicle-spec.js';
import { FLEET } from '../fleet.js';
import { bodyHalfWidth } from '../physics.js';

const profile = Array.from({ length: 441 }, (_, i) =>
  bodyHalfWidth(2.2 - i / 100),
);
for (const variant of FLEET.slice(1)) {
  if (process.env.MODEL && process.env.MODEL !== variant.id) continue;
  execFileSync(
    process.env.BLENDER || 'blender',
    [
      '--background',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--python',
      'models/sedan.py',
      '--',
      JSON.stringify({ car: CAR, cabin: {}, bounds: {}, profile, variant }),
      ...process.argv.slice(2),
    ],
    { stdio: 'inherit' },
  );
}
