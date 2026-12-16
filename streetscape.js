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
    batch.add('#665845', x, height / 2, z, .123, height, .123, cylinder);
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

// Buildings are outside every course. Leave the centre of each road readable.
export function skyline(batch) {
  const random = randomSource(538);
  for (let i = 0; i < 62; i++) {
    const angle = i * Math.PI / 31;
    const radius = 95 + random() * 27;
    const x = radius * Math.sin(angle), z = radius * Math.cos(angle);
    const height = 7 + random() ** 2 * 27;
    const width = 9 + random() * 10;
    const finish = ['#778e9d', '#b4b5b2', '#95a5ab', '#98acac'][i % 4];
    batch.add(finish, x, height / 2 - 1, z, width, height + 2, 11);
    batch.add('#788993', x, height, z, width * .5, 2, 8);
    for (let y = 3; y < height - .6; y += 3)
      batch.add('#607b8d', x, y, z, width + .09, 1.18, 11.08);
  }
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
