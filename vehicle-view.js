import * as THREE from './vendor/three.module.min.js';
import { frontWheelAngles } from './physics.js';

export function createExterior(model, color) {
  const group = model.clone(true);
  const lights = [],
    reverseLights = [],
    indicators = [],
    frontWheels = [];
  const paint = new Map();
  group.traverse((item) => {
    if (item.name.startsWith('front-wheel-')) frontWheels.push(item);
    if (!item.isMesh) return;
    item.castShadow = true;
    item.receiveShadow = true;
    item.userData.assetGeometry = true;
    if (item.material.name === 'body-paint') {
      if (!paint.has(item.material)) {
        const material = item.material.clone();
        material.color.set(color);
        paint.set(item.material, material);
      }
      item.material = paint.get(item.material);
      item.userData.privateMaterial = true;
    }
    const lamps = item.name.startsWith('brake-')
      ? lights
      : item.name.startsWith('reverse-')
        ? reverseLights
        : item.name.startsWith('indicator-')
          ? indicators
          : null;
    if (lamps) {
      item.material = item.material.clone();
      // Blender bakes emission into the lens color. Start parked cars unlit.
      item.material.emissiveIntensity = lamps === lights ? 0.35 : 0;
      item.userData.privateMaterial = true;
      lamps.push(item);
    }
  });
  group.userData = { frontWheels, lights, reverseLights, indicators };
  return group;
}

export function updateExterior(
  player,
  car,
  { braking = false, hazards = false } = {},
) {
  player.position.set(car.x, 0, -car.z);
  player.rotation.y = -car.angle;
  const angles = frontWheelAngles(car.steer, car.spec);
  for (const wheel of player.userData.frontWheels)
    wheel.rotation.y = -(wheel.position.x < 0 ? angles.left : angles.right);
  for (const lamp of player.userData.lights)
    lamp.material.emissiveIntensity = braking ? 2.3 : 0.35;
  for (const lamp of player.userData.reverseLights)
    lamp.material.emissiveIntensity = car.gear === 'R' ? 2.1 : 0;
  for (const lamp of player.userData.indicators)
    lamp.material.emissiveIntensity = hazards ? 3 : 0;
}

// Beyond the course the cars never move. Keep the actual body and glazing,
// with a single shared mesh for wheels, plates and unlit lenses.
export function backdropTemplate(model) {
  const positions = [], normals = [], colors = [];
  const template = new THREE.Group();
  function append(geometry, matrix, color) {
    const pos = geometry.attributes.position, normal = geometry.attributes.normal;
    const axis = new THREE.Matrix3().getNormalMatrix(matrix);
    const v = new THREE.Vector3();
    const index = geometry.index;
    for (let i = 0; i < (index?.count ?? pos.count); i++) {
      const j = index ? index.getX(i) : i;
      v.fromBufferAttribute(pos, j).applyMatrix4(matrix);
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, j).applyNormalMatrix(axis);
      normals.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  model.updateMatrixWorld(true);
  const tire = new THREE.CylinderGeometry(.317, .317, .2, 16).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(.206, .206, .21, 16).rotateZ(Math.PI / 2);
  model.traverse(item => {
    if (/^(front|rear)-wheel-/.test(item.name)) {
      append(tire, item.matrixWorld, new THREE.Color('#16191c'));
      append(rim, item.matrixWorld, new THREE.Color('#8d989e'));
    }
    if (!item.isMesh) return;
    const {name, color} = item.material;
    if (name === 'body-paint' || name === 'solar-glass') {
      const mesh = item.clone();
      mesh.applyMatrix4(item.parent.matrixWorld);
      mesh.castShadow = mesh.receiveShadow = true;
      template.add(mesh);
    } else if (['daylight', 'tail-lens', 'headlining'].includes(name)) {
      append(item.geometry, item.matrixWorld, color);
    }
  });
  tire.dispose();
  rim.dispose();
  const details = new THREE.BufferGeometry();
  details.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  details.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  details.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  template.add(new THREE.Mesh(details, new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide,
  })));
  return template;
}
