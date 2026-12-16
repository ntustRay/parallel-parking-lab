import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CAR, CABIN, CABIN_BOUNDS } from '../vehicle-spec.js';
import { bodyHalfWidth } from '../physics.js';

const root = fileURLToPath(new URL('../', import.meta.url));
// Pass the simulation's geometry to Blender. No Python copy of the CAR spec.
const profile = Array.from({ length: 441 }, (_, i) => bodyHalfWidth(2.2 - i / 100));
const spec = { car: CAR, cabin: CABIN, bounds: CABIN_BOUNDS, profile };
execFileSync(process.env.BLENDER || 'blender', [
  '--background', '--factory-startup', '--python-exit-code', '1',
  '--python', 'models/sedan.py', '--', JSON.stringify(spec), ...process.argv.slice(2),
], { cwd: root, stdio: 'inherit' });

async function budget(name) {
  const bytes = await fs.readFile(new URL('../assets/sedan-' + name + '.glb', import.meta.url));
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const primitives = gltf.nodes.flatMap(node =>
    node.mesh == null ? [] : gltf.meshes[node.mesh].primitives);
  const triangles = primitives.reduce((n, p) => n + gltf.accessors[p.indices].count / 3, 0);
  return { bytes: bytes.length, meshes: primitives.length, materials: gltf.materials.length, triangles };
}
const models = { cabin: await budget('cabin'), exterior: await budget('exterior') };
await fs.writeFile(new URL('../assets/model-budget.json', import.meta.url), JSON.stringify(models, null, 2) + '\n');
console.log(models);
