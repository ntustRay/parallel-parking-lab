import { FLEET } from './fleet.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { CAR, MODEL_ANCHORS } from './vehicle-spec.js';

export function validateCabinModel(model) {
  for (const name of Object.values(MODEL_ANCHORS)) {
    if (!model.getObjectByName(name))
      throw new Error(`Car model is missing anchor: ${name}`);
  }
  const metadata = model.getObjectByName('sedan-cabin')?.userData;
  if (metadata?.units !== 'metres' || metadata?.forward !== '-Z')
    throw new Error('Car model must use metres and face -Z');
  for (const key of ['length', 'width', 'height', 'wheelbase']) {
    if (
      Math.abs((metadata.car?.[key] ?? NaN) - CAR[key]) > 0.001 ||
      !Number.isFinite(metadata.car?.[key])
    ) {
      throw new Error(`Car model does not match simulation: ${key}`);
    }
  }
  return model;
}

function assetUrl(name) {
  return new URL('./assets/' + name, import.meta.url).href;
}

export function photoUrl(name) {
  const embedded = globalThis.parkingAssets?.[name];
  return embedded ? 'data:image/webp;base64,' + embedded : assetUrl(name);
}

async function loadModel(name) {
  const embedded = globalThis.parkingAssets?.[name];
  let data;
  if (embedded) {
    data = Uint8Array.from(atob(embedded), (char) => char.charCodeAt(0)).buffer;
  } else {
    const response = await fetch(assetUrl(name));
    if (!response.ok)
      throw new Error(`Cannot load car model: ${response.status}`);
    data = await response.arrayBuffer();
  }
  const gltf = await new GLTFLoader().parseAsync(data, '');
  return gltf.scene;
}

export async function loadVehicleAssets() {
  const [cabin, grounds, ...models] = await Promise.all([
    loadModel('sedan-cabin.glb'),
    loadModel('grounds.glb'),
    ...FLEET.map((spec) => loadModel(spec.id + '-exterior.glb')),
  ]);
  validateCabinModel(cabin);
  const exteriors = new Map();
  for (const [i, model] of models.entries()) {
    const spec = FLEET[i];
    const metadata = model.getObjectByName(spec.id + '-exterior')?.userData.car;
    for (const key of ['length', 'width', 'height', 'wheelbase'])
      if (
        Math.abs(metadata?.[key] - spec[key]) > 0.001 ||
        !Number.isFinite(metadata?.[key])
      )
        throw Error(spec.id + ' model mismatch: ' + key);
    for (const name of [
      'front-wheel-left',
      'front-wheel-right',
      'rear-wheel-left',
      'rear-wheel-right',
    ])
      if (!model.getObjectByName(name))
        throw Error(spec.id + ' missing ' + name);
    exteriors.set(spec.id, model);
  }
  return { cabin, exteriors, grounds };
}
