import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from '../vendor/three.module.min.js';
import { loadModel } from './load-model.mjs';
import { createExterior } from '../vehicle-view.js';
import { FLEET } from '../fleet.js';
import { STATIONS, venueOrDefault } from '../grounds.js';
import { createScenario, assess } from '../courses.js';
import { demonstration } from '../training.js';
import { collision, parkingLandmarks, CAR, corners } from '../physics.js';
import { bestScores, unlocked, vehicleFor } from '../progress.js';

test('one award per distinct clear, with legacy migration and no rolling-window loss', () => {
  let best = bestScores(null, [
    null,
    { exercise: 'garage', passed: false, score: 99 },
    { exercise: 'unknown', passed: true, score: 88 },
  ]);
  assert.equal(unlocked(best).length, 2);
  assert.equal(vehicleFor('pickup', best).id, 'sedan');
  assert.equal(venueOrDefault('constructor'), 'exam');
  for (const [i, { kind }] of STATIONS.entries()) {
    const win = { passed: true, score: 83, exercise: kind };
    best = bestScores(best, [win, { ...win, score: 72 }]);
    assert.equal(best[kind], 83);
    assert.equal(unlocked(best).length, i + 3);
  }
  best = bestScores(
    JSON.parse(JSON.stringify(best)),
    Array(50).fill({ exercise: 'parallel', passed: false, score: 12 }),
  );
  assert.equal(vehicleFor('pickup', best).id, 'pickup');
  assert.equal(unlocked(best).length, FLEET.length);
});

test('Blender scenery has vertex colours on each instanced prop', async () => {
  const model = await loadModel('grounds.glb');
  for (const name of ['cone', 'pavilion', 'arcade', 'cottage', 'fence']) {
    const { attributes } = model.getObjectByName(name).geometry;
    assert.equal(attributes.color.count, attributes.position.count);
  }
});

for (const spec of FLEET) {
  test(
    spec.id + ' model matches the vehicle, wheels and all lamp anchors',
    async () => {
      const model = await loadModel(spec.id + '-exterior.glb');
      const bounds = new Box3().setFromObject(model, true);
      const close = (a, b) =>
        assert.ok(Math.abs(a - b) < 0.0001, a + ' vs ' + b);
      close(bounds.min.y, 0);
      close(bounds.max.y, spec.height);
      close(bounds.min.z, -spec.length / 2);
      close(bounds.max.z, spec.length / 2);
      for (const side of ['left', 'right']) {
        const front = model.getObjectByName('front-wheel-' + side);
        const rear = model.getObjectByName('rear-wheel-' + side);
        close(front.position.z, -spec.length / 2 + spec.front);
        close(rear.position.z - front.position.z, spec.wheelbase);
        close(Math.abs(front.position.x), spec.track / 2);
      }
      const car = createExterior(model, spec.paint).userData;
      assert.deepEqual(
        [
          car.lights.length,
          car.reverseLights.length,
          car.indicators.length,
          car.frontWheels.length,
        ],
        [2, 2, 4, 2],
      );
    },
  );
  test(
    spec.id +
      ' starts flush, clears both sides of all five standard courses and passes in P',
    () => {
      for (const side of [-1, 1])
        for (const { kind } of STATIONS) {
          const scene = createScenario('normal', side, kind, spec);
          assert.equal(scene.start.spec, spec);
          assert.equal(collision(scene.start, scene), false);
          if (kind === 'parallel') {
            assert.ok(
              Math.abs(parkingLandmarks(scene.start, scene).rearAlignment) <
                1e-6,
            );
            const gap =
              Math.abs(scene.start.x - scene.obstacles[0].x) -
              (spec.width + CAR.width) / 2;
            assert.ok(Math.abs(gap - 0.5) < 1e-6);
            assert.equal(
              Math.max(...corners({ ...scene.start, z: 0 }).map((p) => p.z)),
              spec.length / 2,
            );
          }
          const frames = demonstration(scene);
          assert.ok(frames?.length, kind + ' on ' + side);
          assert.equal(frames.at(-1).spec, spec);
          assert.ok(
            assess(
              frames.at(-1),
              scene,
              { hits: 0, corrections: 0 },
              { exam: true },
            ).passed,
            kind,
          );
        }
    },
  );
}
