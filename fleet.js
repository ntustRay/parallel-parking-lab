import { CAR, CABIN } from './vehicle-spec.js';

// Wheel centres and bumper overhangs are also consumed by Blender.
function variant(id, name, paint, length, width, height, wheelbase) {
  const front = (length - wheelbase) / 2 - 0.04;
  const rear = length - wheelbase - front;
  return Object.freeze({
    id,
    name,
    paint,
    length,
    width,
    height,
    wheelbase,
    front,
    rear,
    track: (CAR.track * width) / CAR.width,
    maxSteer: CAR.maxSteer,
  });
}

export const FLEET = [
  { ...CAR, id: 'sedan', name: '四門房車', paint: '#176371' },
  variant('hatch', '小型掀背', '#ed9a25', 3.98, 1.7, 1.5, 2.48),
  variant('coupe', '雙門跑車', '#be3433', 4.23, 1.8, 1.34, 2.55),
  variant('wagon', '旅行車', '#4f739c', 4.54, 1.79, 1.51, 2.69),
  variant('suv', '休旅車', '#748552', 4.37, 1.83, 1.68, 2.65),
  variant('van', '廂型車', '#e4e1d4', 4.48, 1.81, 1.86, 2.72),
  variant('pickup', '雙廂皮卡', '#cc6036', 4.62, 1.84, 1.74, 2.76),
];

export function cabinFor(spec = CAR) {
  const x = spec.width / CAR.width,
    z = spec.length / CAR.length;
  const lift = (spec.height - CAR.height) * 0.68;
  return {
    ...CABIN,
    x,
    z,
    lift,
    eyeHeight: CABIN.eyeHeight + lift,
    eyeX: CABIN.eyeX * x,
    eyeForward: CABIN.eyeForward * z,
    mirrorHeight: CABIN.mirrorHeight + lift,
    mirrorForward: CABIN.mirrorForward * z,
    wheelX: CABIN.wheelX * x,
    wheelY: CABIN.wheelY + lift,
    wheelZ: CABIN.wheelZ * z,
  };
}
