import * as THREE from "three";

// The low sun is fixed. Bake the projected triangles of the actual rock
// instances onto a 96 x 72 m patch once per terrain build. Height above
// the projection plane is encoded so a hill in front cannot be shaded by
// a rock behind it. No depth pass or per-frame rock iteration is needed.
export function createRockShade(compact: boolean) {
  const width = compact ? 768 : 1152, height = width * .75;
  const pixels = new Uint8Array(width * height);
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.name = "Low-sun occlusion";
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  function project(p: THREE.Vector3) {
    const h = p.y + 1.02;
    p.x = (p.x + h * (82/12) + 36) * width / 96 - .5;
    p.z = (p.z + h * (42/12) + 82) * height / 72 - .5;
    p.y = (p.y + 8) * 16;
  }

  function triangle() {
    const x0 = Math.max(1, Math.ceil(Math.min(a.x,b.x,c.x)));
    const x1 = Math.min(width-2, Math.floor(Math.max(a.x,b.x,c.x)));
    const z0 = Math.max(1, Math.ceil(Math.min(a.z,b.z,c.z)));
    const z1 = Math.min(height-2, Math.floor(Math.max(a.z,b.z,c.z)));
    if (x0 > x1 || z0 > z1) return;
    const bx = b.x-a.x, bz = b.z-a.z, cx = c.x-a.x, cz = c.z-a.z;
    const det = bx*cz - cx*bz;
    if (Math.abs(det) < 1e-6) return;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const u = ((x-a.x)*cz - (z-a.z)*cx) / det;
      const v = ((z-a.z)*bx - (x-a.x)*bz) / det;
      if (u < 0 || v < 0 || u+v > 1) continue;
      const offset = x+z*width;
      const y = Math.min(255, Math.ceil(a.y + u*(b.y-a.y) + v*(c.y-a.y)));
      pixels[offset] = Math.max(pixels[offset], y);
    }
  }
  function draw(geometry: THREE.BufferGeometry, world: THREE.Matrix4) {
    const coords = geometry.getAttribute("position"), index = geometry.getIndex();
    for (let i=0; i<(index?.count ?? coords.count); i+=3) {
      a.fromBufferAttribute(coords,index ? index.getX(i) : i).applyMatrix4(world);
      b.fromBufferAttribute(coords,index ? index.getX(i+1) : i+1).applyMatrix4(world);
      c.fromBufferAttribute(coords,index ? index.getX(i+2) : i+2).applyMatrix4(world);
      project(a); project(b); project(c);
      triangle();
    }
  }
  return { texture, draw, clear: () => pixels.fill(0) };
}
