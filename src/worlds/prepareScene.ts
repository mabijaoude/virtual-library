import * as THREE from "three";
import type { ResolvedQuality, WorldId } from "./types";

export function usesComposer(quality: ResolvedQuality, room: WorldId) {
  return quality === "cinematic" && room !== "lunar" && room !== "arkship" && room !== "alexandria";
}

// The composer's scene pass renders into a linear target. Preparing the canvas
// variants here would force every material to compile again during first paint.
export function submitPrograms(
  renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene,
  root: THREE.Object3D, composed: boolean
) {
  if (!composed) {
    renderer.compile(root, camera, scene);
    return;
  }
  const previous = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const mip = renderer.getActiveMipmapLevel();
  const linear = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  try {
    renderer.setRenderTarget(linear);
    renderer.compile(root, camera, scene);
  } finally {
    renderer.setRenderTarget(previous, face, mip);
    linear.dispose();
  }
}

// A visitor may switch rooms or lose the context while the driver links.
// Poll only live programs. Checking a disposed material's current program
// after an asynchronous room change is unsafe.
export async function prepareScene(
  renderer: THREE.WebGLRenderer, camera: THREE.Camera, scene: THREE.Scene,
  root: THREE.Object3D, composed: boolean, signal: AbortSignal
) {
  if (signal.aborted) return;
  // The museum pool uses a separate camera layer with fewer lights. Warm
  // its much smaller exterior set too, keeping every real parent intact.
  scene.traverseVisible(object => {
    if (!("isReflector" in object) || !("camera" in object) || !(object.camera instanceof THREE.Camera)) return;
    const mirror = object.camera;
    const reflected = new THREE.Group();
    root.traverseVisible(part => {
      if (part instanceof THREE.Mesh && mirror.layers.test(part.layers)) reflected.children.push(part);
    });
    if (reflected.children.length) submitPrograms(renderer, mirror, scene, reflected, true);
  });
  submitPrograms(renderer, camera, scene, root, composed);
  const context = renderer.getContext();
  const parallel = context.getExtension("KHR_parallel_shader_compile");
  if (!parallel) return;
  const pending = new Set(renderer.info.programs);
  // On first entry, use time spent waiting for shader links to upload the
  // decoded material maps. Stop as soon as linking finishes. The first real
  // draw can upload the remainder and needn't wait for another idle slice.
  const maps = root === scene ? modelTextures(root) : [];
  let index = 0;
  while (pending.size && !signal.aborted && !context.isContextLost()) {
    for (const entry of pending) {
      if (!entry.usedTimes || !entry.program ||
          context.getProgramParameter(entry.program as WebGLProgram, parallel.COMPLETION_STATUS_KHR)) {
        pending.delete(entry);
      }
    }
    if (pending.size) {
      const budget = performance.now() + 4;
      while (index < maps.length && performance.now() < budget) {
        const map = maps[index++];
        if (!map.isRenderTargetTexture && map.image) renderer.initTexture(map);
      }
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }
  }
}

// Budget the complete model's texture uploads while the compact room is
// still available. Shared map channels only need a single upload.
export function modelTextures(root: THREE.Object3D) {
  const textures = new Set<THREE.Texture>();
  const seen = new Set<THREE.Material>();
  root.traverseVisible(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (seen.has(material)) continue;
      seen.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });
  return [...textures];
}
