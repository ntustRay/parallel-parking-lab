import * as THREE from './vendor/three.module.min.js';
import { STATIONS } from './grounds.js';
import { plantTrees, skyline, groundCover } from './streetscape.js';

// All coordinates are in the common campus, beyond the five driving polygons.
export function buildScenery(
  venue,
  props,
  group,
  batch,
  cylinder,
  sphere,
  sign,
) {
  const sites = [];
  const transforms = new Map();
  function place(name, x, z, angle = 0, scale = 1) {
    const matrix = new THREE.Matrix4().makeRotationY(angle);
    matrix.scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, 0, z);
    if (!transforms.has(name)) transforms.set(name, []);
    transforms.get(name).push(matrix);
  }
  groundCover(group, venue);
  // Landscaped islands between stations never enter a mirrored driving area.
  for (const x of [-51.5, -31.7, -9.75, 14.4, 27.8, 47]) {
    for (let i = 0; i < 5; i++) {
      const z = i * 7 - 14;
      if (venue === 'city') {
        batch.add('#c5c1b2', x, 0.21, z, 1.68, 0.42, 5.8);
        batch.add('#69784e', x, 0.54, z, 1.43, 0.46, 5.44);
        if (i % 2 === 0) sites.push([x, z]);
      } else if (venue === 'country') {
        for (const dz of [-1.75, 1.75])
          place('fence', x, z + dz, Math.PI / 2, 0.87);
        if (i !== 2) sites.push([x + 0.34, z]);
        for (let j = -4; j <= 4; j++)
          batch.add(
            j % 2 ? '#638045' : '#7b963a',
            x - 0.35,
            0.25,
            z + j * 0.62,
            0.54,
            0.38 + Math.sin(j * 3.8) * 0.17,
            0.54,
            sphere,
          );
      } else {
        batch.add('#c6c8bc', x, 0.05, z, 1.15, 0.11, 6.98);
        if (i === 1 || i === 3) place('cone', x, 0.4 + z);
      }
    }
  }
  for (const [i, station] of STATIONS.entries()) {
    const { x, front, back } = station;
    const end = -front - 1.2;
    const side = i === 2 ? 6.5 : 0;
    if (venue === 'exam') {
      place('pavilion', x + side, end - 9);
      for (const dir of [-1, 1]) {
        const z = dir < 0 ? end : back + 1.2;
        for (let j = -3; j <= 3; j++)
          place('cone', x + j * 1.85 + (i === 2 && dir < 0 ? side : 0), z);
        for (let j = -8; j <= 8; j++)
          batch.add(
            j % 2 ? '#efb142' : '#384351',
            x + j,
            0.135,
            z + dir * 0.8,
            0.99,
            0.27,
            0.31,
          );
      }
      for (let z = -27; z < 26; z += 13) {
        batch.add('#78888f', x - 9.5, 3.36, z, 0.071, 6.72, 0.071, cylinder);
        batch.add('#213e4a', x - 9.5, 6.7, z, 1.3, 0.5, 0.25);
        batch.add('#f9f9dd', x - 9.5, 6.7, z + 0.14, 1.24, 0.39, 0.035);
      }
      sites.push([x - 7, end - 5], [x + 8, back + 4], [x - 5, back + 5]);
    }
    if (venue === 'city') {
      for (const direction of [-1, 1]) {
        const z = direction < 0 ? end - 3 : back + 4;
        batch.add('#d5d1c3', x, 0.02, z, 17, 0.14, 3);
        for (let n = -6; n <= 6; n += 2)
          batch.add(
            '#faf3dd',
            x + n,
            0.008,
            z - direction * 2.9,
            0.84,
            0.01,
            2.6,
          );
        batch.add('#485059', x, -0.02, z - direction * 2.9, 17, 0.042, 3);
        sites.push([x - 6, z], [x + 6, z]);
        const pole = x + 4.8;
        batch.add('#435867', pole, 2.65, z, 0.072, 5.3, 0.072, cylinder);
        batch.add('#435867', pole - 1.7, 5.21, z, 3.46, 0.1, 0.105);
        batch.add('#152328', pole - 3, 4.81, z, 1.38, 0.57, 0.25);
        for (let j = -1; j <= 1; j++)
          batch.add(
            ['#883f36', '#826741', '#45d594'][j + 1],
            pole - 3 + j * 0.41,
            4.8,
            z - direction * 0.14,
            0.161,
            0.161,
            0.055,
            sphere,
          );
      }
    }
    if (venue === 'country') {
      place('cottage', x - 5, end - 10, (i - 2) * 0.15, 0.85 + i * 0.055);
      place('cottage', x + 5, back + 12, Math.PI);
      for (let j = -2; j <= 2; j++) {
        place('fence', x + 4 * j, end - 3);
        place('fence', x + 4 * j, back + 3);
      }
      sites.push([x + 3, end - 7], [x + 7, end - 9], [x - 4, back + 8]);
      for (let j = 0; j < 9; j++) {
        batch.add(
          j % 2 ? '#cca750' : '#d7bb66',
          x,
          0.05,
          back + 5 + j * 0.52,
          16,
          0.25,
          0.28,
        );
        batch.add('#afc553', x, 0.07, end - 5 - j * 0.48, 15, 0.24, 0.28);
      }
    }
    // The distant signs face the driver, never the overhead camera.
    const cx = x + (i === 2 ? side : 0) + 3.8;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.4),
      sign(
        '0' + (i + 1) + '   ' + station.name,
        venue === 'country' ? '#77502c' : '#145363',
        '#ffffff',
      ),
    );
    board.position.set(cx, 2.02, end - 1.54);
    group.add(board);
    for (const dx of [-2.1, 2.1])
      batch.add('#506167', cx + dx, 1.12, end - 1.62, 0.09, 2.24, 0.09);
  }
  if (venue === 'city') {
    for (let i = -5; i <= 5; i++) {
      const x = 10.6 * i;
      place('arcade', x, -(x < -31 || Math.abs(x) < 12 ? 40 : 34), 0, 1);
      place('arcade', x, 39, Math.PI);
    }
    for (let i = -2; i <= 2; i++) {
      place('arcade', -58, i * 10.6, Math.PI / 2);
      place('arcade', 54, i * 10.6, -Math.PI / 2);
    }
    skyline(group, batch);
  } else {
    for (let i = 0; i < 34; i++) {
      const a = (i * Math.PI) / 17;
      const r = 109 + Math.sin(i * 3) * 14;
      const h = (venue === 'country' ? 21 : 9) + Math.cos(i * 5) * 6;
      batch.add(
        ['#6c917b', '#7c9688', '#668480'][i % 3],
        r * Math.sin(a),
        -2,
        r * Math.cos(a),
        24,
        h,
        22,
        sphere,
      );
    }
  }
  for (let i = 0; i < 56; i++) {
    const a = (i * Math.PI) / 28;
    sites.push([Math.cos(a) * 66, Math.sin(a) * 49 + Math.sin(7 * i) * 2]);
  }
  plantTrees(group, batch, cylinder, sites);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.81,
  });
  for (const [name, matrices] of transforms) {
    const mesh = new THREE.InstancedMesh(
      props.getObjectByName(name).geometry,
      material,
      matrices.length,
    );
    mesh.name = name;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.receiveShadow = mesh.castShadow = true;
    group.add(mesh);
  }
  batch.flush();
}
