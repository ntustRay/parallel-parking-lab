import * as THREE from './vendor/three.module.min.js';
import { CAR, CABIN, MODEL_ANCHORS } from './vehicle-spec.js';
import { STEERING_LOCK } from './steering.js';
export { CABIN } from './vehicle-spec.js';

function display(anchor, w, h, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  anchor.add(mesh);
  return { canvas, texture, mesh, ctx: canvas.getContext('2d') };
}

// The asset supplies shape and named anchors; this adapter supplies behaviour.
export function createCockpit(model) {
  const group = model.clone(true);
  group.name = 'driver-cabin';
  const rotating = group.getObjectByName(MODEL_ANCHORS.steering);
  const instruments = display(
    group.getObjectByName(MODEL_ANCHORS.instruments),
    0.49,
    0.156,
    960,
    340,
  );
  const mirrorFaces = {};
  for (const side of ['left', 'right']) {
    const material = new THREE.ShaderMaterial({
      uniforms: { image: { value: null } },
      vertexShader:
        'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        'uniform sampler2D image;varying vec2 vUv;void main(){gl_FragColor=texture2D(image,vec2(1.-vUv.x,vUv.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.177, 0.102),
      material,
    );
    group.getObjectByName('mirror-' + side).add(face);
    mirrorFaces[side] = face;
  }
  const trim = new Map();
  group.traverse((item) => {
    if (
      !item.isMesh ||
      !['index', 'saddle', 'stitch', 'perforated-suede'].includes(
        item.material.name,
      )
    )
      return;
    const name = item.material.name;
    if (!trim.has(name)) trim.set(name, item.material.clone());
    item.material = trim.get(name);
  });
  group.userData = { rotating, instruments, mirrorFaces, trim, lastKey: '' };
  return group;
}

function dial(ctx, cx, cy, r, start, end, value, label, color) {
  ctx.strokeStyle = '#395165';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, r, start, end);
  ctx.stroke();
  for (let i = 0; i <= 20; i++) {
    const a = start + ((end - start) * i) / 20,
      major = i % 5 === 0;
    ctx.strokeStyle = major ? '#e9f3ff' : '#84a6c5';
    ctx.lineWidth = major ? 3 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.lineTo(
      cx + Math.cos(a) * (r - (major ? 20 : 10)),
      cy + Math.sin(a) * (r - (major ? 20 : 10)),
    );
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#bdcfe0';
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      const tick =
        label === 'km/h'
          ? i * 2
          : Math.round((((i - 10) / 10) * CAR.maxSteer * 180) / Math.PI);
      ctx.fillText(
        String(tick),
        cx + Math.cos(a) * (r - 40),
        cy + Math.sin(a) * (r - 40) + 7,
      );
    }
  }
  const a = start + (end - start) * Math.max(0, Math.min(1, value));
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    r,
    label === 'km/h' ? start : (start + end) / 2,
    a,
    label !== 'km/h' && value < 0.5,
  );
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26));
  ctx.stroke();
  ctx.fillStyle = '#324958';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9cb2c8';
  ctx.font = '19px sans-serif';
  ctx.fillText(label, cx, cy + 43);
}
export function updateCockpit(
  cabin,
  car,
  scenario,
  { braking = false, hazards = false } = {},
) {
  const data = cabin.userData;
  if (car.spec && data.vehicle !== car.spec) {
    data.vehicle = car.spec;
    const paint = car.spec.paint ?? '#176371';
    const original = !car.spec.id || car.spec.id === 'sedan';
    data.trim.get('index')?.color.set(original ? '#e1ab59' : paint);
    data.trim
      .get('saddle')
      ?.color.set(original ? '#824930' : paint)
      .multiplyScalar(original ? 1 : 0.42);
    data.trim
      .get('perforated-suede')
      ?.color.set(original ? '#5f392c' : '#303942');
    data.trim.get('stitch')?.color.set(original ? '#c1ab8a' : paint);
  }
  data.rotating.rotation.z = (-car.steer * STEERING_LOCK * Math.PI) / 180;
  const key = [
    (Math.abs(car.speed) * 3.6).toFixed(1),
    car.gear,
    car.steer.toFixed(2),
    car.x.toFixed(1),
    car.z.toFixed(1),
    car.angle.toFixed(2),
    scenario.length,
    braking,
    hazards,
  ].join(':');
  if (key === data.lastKey) return;
  data.lastKey = key;
  const c = data.instruments.ctx;
  const backdrop = c.createLinearGradient(0, 0, 0, 340);
  backdrop.addColorStop(0, '#1c3342');
  backdrop.addColorStop(0.65, '#08121b');
  backdrop.addColorStop(1, '#03080c');
  c.fillStyle = backdrop;
  c.fillRect(0, 0, 960, 340);
  dial(
    c,
    257,
    211,
    103,
    Math.PI * 0.78,
    Math.PI * 2.22,
    (Math.abs(car.speed) * 3.6) / 40,
    'km/h',
    '#76dfcc',
  );
  dial(
    c,
    703,
    211,
    103,
    Math.PI * 0.78,
    Math.PI * 2.22,
    (car.steer + 1) / 2,
    '輪角 °',
    '#76dfcc',
  );
  c.textAlign = 'center';
  c.fillStyle = '#f1f7ff';
  c.font = '600 84px sans-serif';
  c.fillText((Math.abs(car.speed) * 3.6).toFixed(1), 480, 142);
  c.font = '24px sans-serif';
  c.fillStyle = '#adbecd';
  c.fillText('km/h', 480, 176);
  c.fillStyle = car.gear === 'R' ? '#ffc478' : '#8fe1d0';
  c.beginPath();
  c.roundRect(445, 191, 70, 59, 12);
  c.fill();
  c.fillStyle = '#102630';
  c.font = 'bold 43px sans-serif';
  c.fillText(car.gear, 480, 237);
  c.font = '28px sans-serif';
  c.fillStyle = hazards ? '#ffcc77' : '#384b55';
  c.fillText('◀', 404, 230);
  c.fillText('▶', 556, 230);
  if (braking) {
    c.font = 'bold 20px sans-serif';
    c.fillStyle = '#ff9d91';
    c.fillText('BRAKE', 480, 64);
  }
  data.instruments.texture.needsUpdate = true;
}
