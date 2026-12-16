import * as THREE from './vendor/three.module.min.js';

// Stable detail in the main camera and all mirrors. No image downloads or
// per-frame randomness. The two crossing planes share one instanced draw.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canopy() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  const random = randomSource(816);
  const clusters = [];
  for (let i = 0; i < 95; i++) {
    const a = i * 2.4;
    const r = Math.sqrt(random()) * 177;
    const x = 256 + Math.cos(a) * r;
    const y = 250 + Math.sin(a) * r * .92;
    clusters.push({ x, y, size: 27 + random() * 36 });
    c.strokeStyle = '#544934';
    c.lineWidth = 1 + random() * 4;
    c.beginPath();
    c.moveTo(256, 424);
    c.quadraticCurveTo(256 + .28 * (x - 256), 310, x, y);
    c.stroke();
  }
  // Paint upper, sun-facing clusters last, with broken silhouettes.
  clusters.sort((a, b) => b.y - a.y);
  for (const {x, y, size} of clusters) {
    for (let j = 0; j < 150; j++) {
      const a = random() * Math.PI * 2, r = Math.sqrt(random()) * size;
      const dx = r * Math.cos(a), dy = r * Math.sin(a);
      const l = 22 + (400 - y) * .053 - dy * .2 + random() * 12;
      c.fillStyle = 'hsl(' + (83 + random() * 29) + ' 32% ' + l + '%)';
      c.beginPath();
      c.ellipse(x + dx, y + dy, 3 + random() * 7, 2 + random() * 3, a, 0, 2 * Math.PI);
      c.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: texture, alphaTest: .44, side: THREE.DoubleSide, roughness: .94,
  });
}

export function plantTrees(group, batch, cylinder, sites) {
  const foliage = new THREE.InstancedMesh(new THREE.PlaneGeometry(), canopy(), sites.length * 2);
  const m = new THREE.Matrix4();
  for (const [i, [x, z]] of sites.entries()) {
    const height = 3.6 + Math.sin(i * 7) * .43;
    const trunk = height - .95;
    batch.add('#665845', x, trunk / 2, z, .114, trunk, .114, cylinder);
    for (let k = 0; k < 2; k++) {
      m.makeRotationY(i * .7 + k * Math.PI / 2);
      m.scale(new THREE.Vector3(4.4 + Math.sin(i), 4.1, 1));
      m.setPosition(x, height + .12, z);
      foliage.setMatrixAt(i * 2 + k, m);
    }
  }
  foliage.castShadow = true;
  group.add(foliage);
}

// Distant windows come from a single instanced facade. Keep a low sight line
// down both directions of the practice road, with taller blocks off axis.
export function skyline(group, batch) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const c = canvas.getContext('2d'), random = randomSource(538);
  c.fillStyle = '#c9c8bd';
  c.fillRect(0, 0, 256, 512);
  for (let y = 10; y < 490; y += 40) {
    c.fillStyle = '#a7afaf';
    c.fillRect(0, y, 256, 30);
    for (let x = 4; x < 254; x += 25) {
      const light = 32 + (500 - y) * .052 + random() * 18;
      c.fillStyle = 'hsl(201 17% ' + light + '%)';
      c.fillRect(x, y, 21, 29);
      c.fillStyle = '#303d4840';
      c.fillRect(x, y, 21, 5);
      if (random() < .24) {
        c.fillStyle = '#f0e8d1a8';
        c.fillRect(x, y, 21, random() * 24);
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const towers = new THREE.InstancedMesh(
    new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map }), 52,
  );
  const transform = new THREE.Matrix4();
  for (let i = 0; i < towers.count; i++) {
    const angle = (i + .32) * Math.PI * 2 / towers.count;
    const radius = 96 + random() * 31;
    const x = radius * Math.sin(angle), z = radius * Math.cos(angle);
    const height = Math.abs(x) < 10 ? 5 : 11 + random() ** 2 * 28;
    const width = 8 + random() * 7;
    transform.makeScale(width, height + 1, 10).setPosition(x, (height - 1) / 2, z);
    towers.setMatrixAt(i, transform);
    towers.setColorAt(i, new THREE.Color(['#b4c5cf', '#f6eee1', '#dae3ea'][i % 3]));
    batch.add('#788993', x, height, z, width * .48, 1.8, 7);
  }
  group.add(towers);
}

// Suggest the opposite kerb in the glass without extra reflection passes.
export function shopGlass() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  const glass = c.createLinearGradient(0, 0, 0, 128);
  glass.addColorStop(0, '#304755');
  glass.addColorStop(.25, '#6a8790');
  glass.addColorStop(.55, '#465f6b');
  glass.addColorStop(.77, '#273c46');
  glass.addColorStop(1, '#53626c');
  c.fillStyle = glass;
  c.fillRect(0, 0, 256, 128);
  for (const x of [12, 68, 142, 198]) {
    c.fillStyle = '#ffd99c9c';
    c.fillRect(x, 19, 38, 2);
    c.fillStyle = '#10283b59';
    c.fillRect(x, 54, 36, 61);
    c.fillStyle = '#aecad733';
    for (let y = 56; y < 112; y += 13) c.fillRect(x, y, 36, 2);
  }
  c.fillStyle = '#cedcdc';
  for (const x of [1, 63, 191, 254]) c.fillRect(x, 0, 2, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Add several scales of aggregate. Texture coordinates are in metres, so the
// S bends and the 180 m street get the same size grain.
export function asphalt() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d'), random = randomSource(9211);
  const image = ctx.createImageData(512, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const base = 62 + (random() - .5) * 29 + (random() - .5) * 11
        + Math.sin(x * Math.PI / 128) * 2 + Math.cos(y * Math.PI / 64) * 2;
      image.data.set([base, base + 3, base + 6, 255], i);
    }
  }
  ctx.putImageData(image, 0, 0);
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = i % 2 ? '#191e2510' : '#a6a39c0c';
    ctx.beginPath();
    ctx.ellipse(random()*512, random()*512, random()*38, random()*13, random()*3, 0, Math.PI*2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.repeat.set(.25, .25);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function roadBlock(width, length) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * width, uv.getY(i) * length);
  return geometry;
}
