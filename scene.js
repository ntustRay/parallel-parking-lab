import * as THREE from './vendor/three.module.min.js';
import { step, CAR, ROAD, bodyHalfWidth, collision } from './physics.js';
import { asphalt, roadBlock } from './streetscape.js';
import { buildScenery } from './scenery.js';
import { createScenario } from './courses.js';
import { STATIONS } from './grounds.js';
import { FLEET } from './fleet.js';
import {
  backdropTemplate,
  createExterior,
  updateExterior,
} from './vehicle-view.js';
export { THREE };

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const sphereGeometry = new THREE.SphereGeometry(1, 12, 9);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 16);
const matrix = new THREE.Matrix4(),
  position = new THREE.Vector3(),
  rotation = new THREE.Quaternion(),
  scale = new THREE.Vector3();
const materials = new Map();
function material(color, roughness = 0.85, metalness = 0) {
  const key = `${color}-${roughness}-${metalness}`;
  if (!materials.has(key))
    materials.set(
      key,
      new THREE.MeshStandardMaterial({ color, roughness, metalness }),
    );
  return materials.get(key);
}
function unlit(color, opacity = 1) {
  const key = 'unlit:' + color + opacity;
  if (!materials.has(key))
    materials.set(
      key,
      new THREE.MeshBasicMaterial({
        color,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity === 1,
      }),
    );
  return materials.get(key);
}
function guideMaterial(color) {
  const key = 'line:' + color;
  if (!materials.has(key))
    materials.set(key, new THREE.LineBasicMaterial({ color, depthTest: true }));
  return materials.get(key);
}
function mesh(geometry, color, x, y, z, w = 1, h = 1, d = 1, parent) {
  const item = new THREE.Mesh(
    geometry,
    typeof color === 'string' ? material(color) : color,
  );
  item.position.set(x, y, z);
  item.scale.set(w, h, d);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}
function box(parent, color, x, y, z, w, h, d) {
  return mesh(boxGeometry, color, x, y, z, w, h, d, parent);
}

function signTexture(text, background, foreground) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = background;
  c.fillRect(0, 0, 512, 128);
  c.strokeStyle = foreground + '66';
  c.lineWidth = 3;
  c.strokeRect(10, 10, 492, 108);
  c.font = text === 'P' ? 'bold 96px sans-serif' : '600 52px sans-serif';
  if (text === 'P') {
    c.translate(256, 0);
    c.scale(4, 1);
    c.translate(-256, 0);
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = foreground;
  c.fillText(text, 256, 65, 460);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
}

function daylightEnvironment() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#8fb7cf');
  sky.addColorStop(0.43, '#d2e1df');
  sky.addColorStop(0.52, '#f0e8d3');
  sky.addColorStop(0.6, '#89968f');
  sky.addColorStop(1, '#424e52');
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 3 ? '#b1bab1' : '#e9e5ce';
    c.fillRect(i * 67, 97 - (i % 3) * 7, 32 + (i % 2) * 17, 36 + (i % 3) * 7);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
let contactMaterial;
function contactShadow() {
  if (contactMaterial) return contactMaterial;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(32, 32, 7, 32, 32, 32);
  g.addColorStop(0, '#17232b88');
  g.addColorStop(1, '#17232b00');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  contactMaterial = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
    toneMapped: false,
  });
  return contactMaterial;
}
function disposeObject(object) {
  const sharedGeometry = new Set([
    boxGeometry,
    sphereGeometry,
    cylinderGeometry,
  ]);
  const sharedMaterials = new Set([...materials.values(), contactMaterial]);
  const geometries = new Set(),
    privateMaterials = new Set();
  object.traverse((item) => {
    if (item.isInstancedMesh) item.dispose();
    if (
      item.geometry &&
      !item.userData.assetGeometry &&
      !sharedGeometry.has(item.geometry)
    )
      geometries.add(item.geometry);
    for (const mat of Array.isArray(item.material)
      ? item.material
      : [item.material])
      if (
        mat &&
        (!item.userData.assetGeometry || item.userData.privateMaterial) &&
        !sharedMaterials.has(mat)
      )
        privateMaterials.add(mat);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const mat of privateMaterials) {
    mat.map?.dispose();
    mat.dispose();
  }
}
class Batches {
  constructor(parent) {
    this.parent = parent;
    this.items = new Map();
  }
  add(color, x, y, z, w, h, d, geometry = boxGeometry, angle = 0) {
    const key = color + '-' + geometry.id;
    let list = this.items.get(key);
    if (!list) {
      list = {
        mat: materials.get(color) ?? material(color),
        geometry,
        transforms: [],
      };
      this.items.set(key, list);
    }
    position.set(x, y, z);
    rotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    scale.set(w, h, d);
    matrix.compose(position, rotation, scale);
    list.transforms.push(matrix.clone());
  }
  flush() {
    for (const { mat, geometry, transforms } of this.items.values()) {
      const item = new THREE.InstancedMesh(geometry, mat, transforms.length);
      transforms.forEach((m, i) => item.setMatrixAt(i, m));
      item.castShadow = true;
      item.receiveShadow = true;
      this.parent.add(item);
    }
    this.items.clear();
  }
}

export function createWorld(assets) {
  let backdrop;
  const makeCar = (color, distant = false, spec = FLEET[0]) => {
    if (distant) backdrop ??= backdropTemplate(assets.exteriors.get(spec.id));
    const vehicle = createExterior(
      distant ? backdrop : assets.exteriors.get(spec.id),
      color,
    );
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.width * 1.35, spec.length * 1.08),
      contactShadow(),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.008;
    vehicle.add(shadow);
    return vehicle;
  };
  const world = new THREE.Scene();
  world.background = new THREE.Color('#a9cee6');
  world.fog = new THREE.Fog('#d4e0e3', 29, 158);
  world.environment = daylightEnvironment();
  world.environmentIntensity = 0.62;
  world.add(new THREE.HemisphereLight('#e0ecfd', '#aaa198', 1.54));
  const sun = new THREE.DirectionalLight('#fff1de', 3.55);
  sun.position.set(-17, 38, -28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 32;
  sun.shadow.camera.bottom = -32;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 100;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  world.add(sun);
  world.add(sun.target);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(180, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color('#2776ba') },
        horizon: { value: new THREE.Color('#c9dce8') },
      },
      vertexShader:
        'varying vec3 vPosition;void main(){vPosition=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        'varying vec3 vPosition;uniform vec3 top;uniform vec3 horizon;void main(){vec3 d=normalize(vPosition);float h=pow(max(d.y,0.0),.55);vec3 c=mix(horizon,top,h);float sun=pow(max(dot(d,normalize(vec3(-17.,38.,-28.))),0.),300.);c+=vec3(1.,.86,.65)*sun*.55;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }),
  );
  sky.material.fog = false;
  world.add(sky);
  const campus = new THREE.Group();
  world.add(campus);
  const environments = new Map();
  for (const venue of ['exam', 'city', 'country']) {
    const group = new THREE.Group();
    group.name = venue;
    buildScenery(
      venue,
      assets.grounds,
      group,
      new Batches(group),
      cylinderGeometry,
      sphereGeometry,
      signTexture,
    );
    campus.add(group);
    environments.set(venue, group);
  }
  const players = new Map(
    FLEET.map((spec) => [spec.id, makeCar(spec.paint, false, spec)]),
  );
  const player = players.get('sedan');
  world.add(player);
  const guides = new THREE.Group();
  world.add(guides);
  if (!materials.has('road'))
    materials.set(
      'road',
      new THREE.MeshStandardMaterial({ map: asphalt(), roughness: 0.91 }),
    );
  return {
    world,
    sun,
    campus,
    player,
    players,
    guides,
    environments,
    makeCar,
    courts: new Map(),
    scenario: null,
    roadMaterial: materials.get('road'),
  };
}

function buildStreet(state, side) {
  const group = state.street,
    batch = new Batches(group);
  const width = ROAD.curb - ROAD.oppositeCurb;
  const center = ((ROAD.curb + ROAD.oppositeCurb) / 2) * side;
  const road = mesh(
    roadBlock(width, 48),
    state.roadMaterial,
    center,
    -0.035,
    0,
    width,
    0.07,
    48,
    group,
  );
  road.name = 'road-surface';
  for (const sign of [-1, 1]) {
    const edge = sign > 0 ? ROAD.curb : ROAD.oppositeCurb;
    for (let i = 0; i < 32; i++)
      batch.add(
        i % 2 ? '#dee1de' : '#9da7aa',
        (edge + 0.1 * sign) * side,
        0.075,
        -23.25 + 1.5 * i,
        0.2,
        0.15,
        1.49,
      );
    batch.add(
      '#c7c8bb',
      (edge + sign * 1.12) * side,
      0.048,
      0,
      1.84,
      0.096,
      48,
    );
    batch.add('#ebebde', center, 0.014, sign * 24, width, 0.02, 0.14);
    batch.add(
      '#ddbf62',
      (ROAD.divider + sign * 0.08) * side,
      0.012,
      0,
      0.09,
      0.014,
      48,
    );
    for (let z = -21; z <= 21; z += 6)
      batch.add(
        '#ebe8d9',
        (edge - sign * ROAD.parkingWidth) * side,
        0.012,
        z,
        0.1,
        0.014,
        3,
      );
  }
  batch.flush();
}

function buildParkingCourt(state, scenario) {
  const group = state.street,
    batch = new Batches(group),
    side = scenario.side;
  const edge = scenario.bounds.maxX,
    min = scenario.bounds.minX;
  mesh(
    roadBlock(edge - min, 32),
    state.roadMaterial,
    ((edge + min) / 2) * side,
    -0.035,
    0,
    edge - min,
    0.07,
    32,
    group,
  );
  // Visible curb edges match the collision envelope exactly.
  for (const x of [min - 0.15, edge + 0.15])
    batch.add('#d6d6c9', x * side, 0.09, 0, 0.3, 0.18, 32.6);
  for (const z of [-16.15, 16.15])
    batch.add(
      '#d6d6c9',
      ((edge + min) / 2) * side,
      0.09,
      z,
      edge - min,
      0.18,
      0.3,
    );
  for (let z = -14; z < 16; z += 4)
    batch.add('#d8d9c7', -2.6 * side, 0.012, z, 0.12, 0.018, 1.8);
  for (const z of [-11, 11]) {
    batch.add(
      '#65716c',
      (edge + 1.8) * side,
      2.5,
      z,
      0.12,
      5,
      0.12,
      cylinderGeometry,
    );
    batch.add('#e9e7ce', (edge + 1.35) * side, 4.9, z, 1.2, 0.08, 0.4);
    batch.add('#8b9b85', (edge + 1.8) * side, 0.25, z + 2, 1.5, 0.5, 2);
    for (let j = 0; j < 4; j++)
      batch.add(
        '#5a805b',
        (edge + 1.8) * side,
        0.8,
        z + 1.3 + j * 0.45,
        0.8,
        0.9,
        0.7,
        sphereGeometry,
      );
  }
  batch.flush();
}

function buildDrivingCourse(state, scene) {
  const group = state.street,
    batch = new Batches(group),
    area = scene.drivingArea;
  const shape = new THREE.Shape();
  area.forEach((p, i) => (i ? shape.lineTo(p.x, p.z) : shape.moveTo(p.x, p.z)));
  shape.closePath();
  const surface = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    state.roadMaterial,
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.005;
  surface.receiveShadow = true;
  group.add(surface);
  function strip(a, b, color, w = 0.14, height = 0.02) {
    batch.add(
      color,
      (a.x + b.x) / 2,
      height / 2 + 0.015,
      -(a.z + b.z) / 2,
      Math.hypot(b.x - a.x, b.z - a.z) + 0.015,
      height,
      w,
      boxGeometry,
      Math.atan2(b.z - a.z, b.x - a.x),
    );
  }
  const winding = Math.sign(
    area.reduce(
      (sum, p, i) =>
        sum +
        p.x * area[(i + 1) % area.length].z -
        area[(i + 1) % area.length].x * p.z,
      0,
    ),
  );
  for (let i = 0; i < area.length; i++) {
    const a = area[i],
      b = area[(i + 1) % area.length],
      length = Math.hypot(b.x - a.x, b.z - a.z),
      nx = ((winding * (b.z - a.z)) / length) * 0.09,
      nz = ((-winding * (b.x - a.x)) / length) * 0.09;
    strip(
      { x: a.x + nx, z: a.z + nz },
      { x: b.x + nx, z: b.z + nz },
      i % 12 < 6 ? '#deddd0' : '#b1b4a5',
      0.18,
      0.15,
    );
  }
  const start = scene.start,
    startWidth = scene.lane || scene.width;
  strip(
    { x: start.x - startWidth / 2 + 0.2, z: start.z + 2.8 },
    { x: start.x + startWidth / 2 - 0.2, z: start.z + 2.8 },
    '#9bd4c5',
    0.16,
  );
  if (scene.kind === 's-curve') {
    // Subtle centre dots are a teaching aid; solid edges remain the road limits.
    for (let i = 8; i < scene.centerline.length - 8; i += 10) {
      const a = scene.centerline[i],
        b = scene.centerline[i + 2];
      strip(a, b, '#b6b6a2', 0.08);
    }
    for (const [i, g] of scene.gates.entries()) {
      const p = scene.centerline.reduce((best, p) =>
          Math.hypot(p.x - g.x, p.z - g.z) <
          Math.hypot(best.x - g.x, best.z - g.z)
            ? p
            : best,
        ),
        index = scene.centerline.indexOf(p),
        a = scene.centerline[index - 1],
        b = scene.centerline[index + 1],
        d = Math.hypot(b.x - a.x, b.z - a.z),
        nx = (b.z - a.z) / d,
        nz = -(b.x - a.x) / d;
      strip(
        {
          x: g.x - nx * (scene.width / 2 - 0.2),
          z: g.z - nz * (scene.width / 2 - 0.2),
        },
        {
          x: g.x + nx * (scene.width / 2 - 0.2),
          z: g.z + nz * (scene.width / 2 - 0.2),
        },
        '#829e91',
        0.08,
      );
      batch.add(
        '#e4a569',
        g.x + nx * (scene.width / 2 + 0.45),
        0.3,
        -g.z - nz * (scene.width / 2 + 0.45),
        0.3,
        0.6,
        0.3,
        cylinderGeometry,
      );
    }
    const t = scene.turnaround;
    for (const z of [t.z - 2.7, t.z + 2.7])
      strip(
        { x: t.x - scene.width / 2 + 0.16, z },
        { x: t.x + scene.width / 2 - 0.16, z },
        '#d6ba79',
        0.15,
      );
  } else {
    for (let x = -scene.width / 2 + 3.25; x < scene.width / 2 - 0.1; x += 3.25)
      for (let z = -15; z < 16; z += 3) {
        if (Math.abs(x) < 0.1 && z > -2 && z < 8) continue;
        strip(
          { x, z },
          { x, z: z + 1.4 },
          Math.abs(x) < 0.1 ? '#d4bc78' : '#d7d7c9',
          0.1,
        );
      }
  }
  batch.flush();
}

// The simulation and all cameras use station-local metres. Move the campus
// under them, leaving the other four roads and three venue groups resident.
function buildCourt(state, scenario, active) {
  const street = new THREE.Group();
  const local = { street, roadMaterial: state.roadMaterial };
  if (scenario.drivingArea) buildDrivingCourse(local, scenario);
  else if (scenario.kind === 'garage') buildParkingCourt(local, scenario);
  else buildStreet(local, scenario.side);
  scenario.obstacles.forEach((p, i) => {
    const v = state.makeCar(i ? '#ac633d' : '#d5dbde', !active);
    v.position.set(p.x, 0, -p.z);
    v.rotation.y = -p.angle;
    street.add(v);
  });
  for (const bay of scenario.parkingBays) {
    const group = new THREE.Group(),
      L = bay.length,
      w = bay.width / 2,
      lineMat = unlit('#eaeade');
    group.position.set(bay.x, 0, -bay.z);
    group.rotation.y = -bay.angle;
    street.add(group);
    for (const x of [-w, w]) box(group, lineMat, x, 0.016, 0, 0.09, 0.018, L);
    for (const z of [-L / 2, L / 2])
      box(group, lineMat, 0, 0.017, z, bay.width, 0.02, 0.09);
    if (scenario.kind === 'garage') {
      box(
        group,
        lineMat,
        0,
        0.026,
        -L / 2 + 0.65,
        Math.max(0.8, bay.width - 0.4),
        0.025,
        0.12,
      );
    }
    const highlighted = bay.active && (active || Boolean(scenario.drivingArea));
    if (highlighted) {
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(bay.width - 0.12, L - 0.12),
        unlit('#68a092', 0.16),
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = 0.012;
      group.add(fill);
      const accent = unlit('#9fd4bc');
      for (const x of [-w, w])
        for (const z of [-L / 2, L / 2]) {
          box(
            group,
            accent,
            x,
            0.03,
            z - Math.sign(z) * 0.25,
            0.12,
            0.018,
            0.5,
          );
          box(group, accent, x - Math.sign(x) * 0.2, 0.03, z, 0.4, 0.018, 0.12);
        }
    }
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const c = canvas.getContext('2d');
    c.font = '600 82px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = highlighted ? '#b4dfcc' : '#e5e5d9';
    c.fillText(bay.number, 128, 67);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(bay.number.length > 2 ? 1.5 : 0.65, 0.325),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    label.rotation.x = -Math.PI / 2;
    label.position.set(0, 0.025, L / 2 - 0.37);
    group.add(label);
  }
  return street;
}

function placeCourts(state, scenario) {
  for (const station of STATIONS) {
    const active = scenario.kind === station.kind;
    const existing = state.courts.get(station.kind);
    const layout = active
      ? scenario
      : (existing?.layout ?? createScenario('normal', 1, station.kind));
    if (active) state.campus.position.x = -station.x;
    const key = [
      layout.side,
      layout.width,
      layout.length,
      layout.target.width,
      active && !layout.drivingArea,
    ].join(':');
    if (existing?.key === key) continue;
    if (existing) {
      state.campus.remove(existing.group);
      disposeObject(existing.group);
    }
    const group = buildCourt(state, layout, active);
    group.position.x = station.x;
    group.name = station.kind;
    state.campus.add(group);
    state.courts.set(station.kind, { group, key, layout });
  }
}

export function updateWorld(
  state,
  car,
  scenario,
  {
    guides = true,
    exam = false,
    braking = false,
    hazards = false,
    venue = 'exam',
  } = {},
) {
  if (state.venue !== venue) {
    for (const [id, group] of state.environments) group.visible = id === venue;
    state.world.fog.color.set(
      { exam: '#d4e0e3', city: '#ccd4df', country: '#f2e4cd' }[venue],
    );
    state.sun.color.set(venue === 'country' ? '#ffdfb0' : '#fff1de');
    state.venue = venue;
    state.renderer.shadowMap.needsUpdate = true;
  }
  if (state.scenario !== scenario) {
    placeCourts(state, scenario);
    state.world.remove(state.player);
    state.player = state.players.get(car.spec?.id ?? 'sedan');
    state.world.add(state.player);
    state.scenario = scenario;
    state.guideKey = '';
    state.shadowKey = '';
    state.renderer.shadowMap.needsUpdate = true;
  }
  updateExterior(state.player, car, { braking, hazards });
  const spec = car.spec ?? CAR;
  const key = [car.x, car.z, car.angle, car.steer]
    .map((n) => n.toFixed(3))
    .join(':');
  if (guides && !exam && state.guideKey !== key) {
    const segments = [],
      warning = [];
    let predicted = {
      ...car,
      gear: 'R',
      speed: -0.8,
      steerTarget: null,
      steerVelocity: 0,
    };
    const point = (pose, sign) => {
      const a = pose.angle;
      return [
        pose.x +
          sign * bodyHalfWidth(-spec.length / 2, spec) * Math.cos(a) -
          (spec.length / 2) * Math.sin(a),
        0.035,
        -(
          pose.z -
          sign * bodyHalfWidth(-spec.length / 2, spec) * Math.sin(a) -
          (spec.length / 2) * Math.cos(a)
        ),
      ];
    };
    let previous = [point(predicted, -1), point(predicted, 1)];
    for (let i = 0; i < 100; i++) {
      predicted = step(
        predicted,
        { throttle: true, slow: true, holdSteering: true },
        1 / 30,
      );
      const pair = [point(predicted, -1), point(predicted, 1)],
        blocked = collision(predicted, scenario);
      for (let j = 0; j < 2; j++)
        (blocked ? warning : segments).push(...previous[j], ...pair[j]);
      if (i % 25 === 0 || blocked)
        (blocked ? warning : segments).push(...pair[0], ...pair[1]);
      previous = pair;
      if (blocked) break;
    }
    for (const child of state.guides.children) child.geometry.dispose();
    state.guides.clear();
    for (const [points, color] of [
      [segments, '#e4c471'],
      [warning, '#e78570'],
    ]) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(points, 3),
      );
      state.guides.add(new THREE.LineSegments(geometry, guideMaterial(color)));
    }
    state.guideKey = key;
  }
  state.guides.visible = guides && !exam && car.gear === 'R';
}
