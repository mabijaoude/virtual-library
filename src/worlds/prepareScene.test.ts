import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { modelTextures, prepareScene, submitPrograms, usesComposer } from "./prepareScene";
import { WORLDS } from "./registry";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera();

afterEach(() => { vi.unstubAllGlobals(); });

describe("room shader preparation", () => {
  it("uses the same target for opening and completing a room", () => {
    for (const room of WORLDS) {
      expect(usesComposer("lite", room.id)).toBe(false);
      expect(usesComposer("balanced", room.id)).toBe(false);
      expect(usesComposer("cinematic", room.id)).toBe(!["arkship", "lunar", "alexandria"].includes(room.id));
    }
  });

  it("restores the previous target, face and mip level even if compilation throws", () => {
    const original = new THREE.WebGLRenderTarget();
    const setRenderTarget = vi.fn();
    const compile = vi.fn(() => { throw new Error("interrupted"); });
    const gl = {
      getRenderTarget: () => original, getActiveCubeFace: () => 3, getActiveMipmapLevel: () => 2,
      setRenderTarget, compile
    } as unknown as THREE.WebGLRenderer;
    const detail = new THREE.Group();
    expect(() => submitPrograms(gl, camera, scene, detail, true)).toThrow("interrupted");
    expect(compile).toHaveBeenCalledWith(detail, camera, scene);
    expect(setRenderTarget.mock.calls[0][0]).not.toBe(original);
    expect(setRenderTarget).toHaveBeenLastCalledWith(original, 3, 2);
    original.dispose();
  });

  it("stops polling without touching a program released during a switch", async () => {
    const abort = new AbortController();
    const getProgramParameter = vi.fn(() => false);
    const gl = {
      compile: vi.fn(), info: { programs: [{ usedTimes: 1, program: {} }, { usedTimes: 0 }] },
      getContext: () => ({ getExtension: () => ({ COMPLETION_STATUS_KHR: 0x91b1 }), getProgramParameter, isContextLost: () => false })
    } as unknown as THREE.WebGLRenderer;
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => { abort.abort(); callback(); });
    await prepareScene(gl, camera, scene, scene, false, abort.signal);
    expect(getProgramParameter).toHaveBeenCalledTimes(1);
  });

  it("uses shader wait time for first-entry maps only and never uploads a render target", async () => {
    const texture = new THREE.Texture({} as HTMLImageElement);
    const output = new THREE.WebGLRenderTarget(4, 4);
    const material = new THREE.MeshStandardMaterial({ map: texture, roughnessMap: output.texture });
    const root = new THREE.Scene().add(new THREE.Mesh(new THREE.BoxGeometry(), material));
    const initTexture = vi.fn();
    const getProgramParameter = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const gl = {
      initTexture, compile: vi.fn(), info: { programs: [{ usedTimes: 1, program: {} }] },
      getContext: () => ({ getExtension: () => ({ COMPLETION_STATUS_KHR: 0x91b1 }), getProgramParameter, isContextLost: () => false })
    } as unknown as THREE.WebGLRenderer;
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    const { signal } = new AbortController();
    await prepareScene(gl, camera, root, root, false, signal);
    expect(initTexture.mock.calls).toEqual([[texture]]);
    getProgramParameter.mockReturnValueOnce(false);
    await prepareScene(gl, camera, scene, root, false, signal);
    expect(initTexture).toHaveBeenCalledTimes(1);
    (root.children[0] as THREE.Mesh).geometry.dispose();
    material.dispose();
    output.dispose();
    texture.dispose();
  });

  it("stages a shared map once and skips hidden parts of the upgrade", () => {
    const map = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ roughnessMap: map, metalnessMap: map });
    const part = new THREE.Mesh(new THREE.BoxGeometry(), [material, material]);
    const hidden = new THREE.Mesh(part.geometry, new THREE.MeshBasicMaterial({ map: new THREE.Texture() }));
    hidden.visible = false;
    expect(modelTextures(new THREE.Group().add(part, hidden))).toEqual([map]);
    part.geometry.dispose();
    material.dispose();
    hidden.material.map?.dispose();
    hidden.material.dispose();
    map.dispose();
  });
});
