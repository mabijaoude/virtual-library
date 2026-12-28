import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { worldBootManifest } from "../../vite.config";
import { roomImage } from "./loading";
import { WORLDS } from "./registry";

describe("initial room preloads", () => {
  const plugin = worldBootManifest();
  const transform = plugin.transformIndexHtml as { handler: (html: string) => string };
  const html = transform.handler(readFileSync(new URL("../../index.html", import.meta.url), "utf8"));
  const script = html.match(/<script>([\s\S]*?)<\/script>/)![1];

  function preloads(search: string, stored?: string, settings: { quality?: string; coarse?: boolean; preview?: boolean; save?: boolean } = {}) {
    const values: Record<string, string | undefined> = {
      "virtual-library:world": stored,
      "virtual-library:quality": settings.quality,
      "virtual-library:scene-mode": settings.preview ? "preview" : "3d"
    };
    const links: Array<Record<string, string>> = [];
    runInNewContext(script, {
      URLSearchParams,
      window: {
        location: { search }, addEventListener() {},
        navigator: { deviceMemory: 8, hardwareConcurrency: 8, connection: { saveData: settings.save } },
        matchMedia: () => ({ matches: settings.coarse })
      },
      localStorage: { getItem: (name: string) => values[name] },
      document: {
        documentElement: { dataset: {} },
        createElement: () => ({ setAttribute() {} }),
        head: { appendChild: ({ setAttribute: _, ...link }: Record<string, string>) => links.push(link) }
      }
    });
    return links;
  }

  it("preloads exactly the model and preview URLs used by every runtime world", () => {
    for (const world of WORLDS) {
      const links = preloads(`?world=${world.id}`);
      expect(links.filter((link) => link.as === "fetch").map((link) => link.href)).toEqual([world.assets.fallbackModel]);
      expect(links.map((link) => link.href)).toContain(world.preview);
      if (world.assets.backplate) expect(links.map((link) => link.href)).toContain(world.assets.backplate);
    }
  });

  it("matches mobile, data-saving and explicit quality requests to the rendering tier", () => {
    for (const world of WORLDS) {
      const query = "?world=" + world.id;
      const automatic = preloads(query, undefined, { coarse: true });
      expect(automatic).toEqual(preloads(query, undefined, { save: true }));
      expect(automatic).toEqual(preloads(query, undefined, { quality: "lite" }));
      const rich = preloads(query, undefined, { coarse: true, quality: "cinematic" });
      for (const url of [world.assets.art, world.assets.backplate]) {
        if (!url) continue;
        const smaller = roomImage(url, "lite");
        expect(smaller).not.toEqual(url);
        expect(automatic.map(link => link.href)).toContain(smaller);
        expect(automatic.map(link => link.href)).not.toContain(url);
        expect(rich.map(link => link.href)).toContain(url);
      }
      for (const group of [automatic, rich]) {
        expect(new Set(group.map(link => link.href)).size).toBe(group.length);
        expect(group.every(link => existsSync("public" + link.href.split("?")[0]))).toBe(true);
        expect(group.every(link => link.href === world.preview ? !link.crossOrigin : link.crossOrigin === "anonymous")).toBe(true);
        expect(group.map(link => link.href)).not.toContain(world.assets.completeModel);
      }
      expect(rich.map(link => link.href).includes(world.assets.environment)).toBe(world.id !== "gothic");
      expect(preloads(query, undefined, { preview: true }).map(link => link.href)).toEqual([world.preview]);
    }
  });

  it("loads shared plaster and metal maps once, including on the scroll cases", () => {
    for (const [alias, shared] of [
      ["paper-normal", "dome-plaster-normal"],
      ["hardware-metal-normal", "shelf-metal-normal"],
      ["hardware-metal-roughness", "shelf-metal-roughness"]
    ]) {
      const map = (name: string) => readFileSync("public/worlds/assets/materials/" + name + ".webp");
      expect(map(alias).equals(map(shared))).toBe(true);
    }
    const urls = preloads("?world=alexandria").map(link => link.href);
    expect(urls.filter(url => url.endsWith("dome-plaster-normal.webp"))).toHaveLength(1);
    expect(urls.some(url => /hardware-metal|paper-normal/.test(url))).toBe(false);
  });

  it("fetches only the active space sky", () => {
    for (const id of ["arkship", "lunar"]) {
      const urls = preloads("?world=" + id).map(link => link.href);
      expect(urls.some(url => url.includes("backplates/"))).toBe(false);
      expect(urls.filter(url => url.includes("exteriors/"))).toHaveLength(2);
    }
  });

  it("does not preload hidden city panels or unused artwork in Deco", () => {
    const deco = WORLDS.find((world) => world.id === "deco")!;
    expect(deco.assets.backplate).toBeUndefined();
    expect(deco.assets.art).toBeUndefined();
    expect(preloads("?world=deco").some((link) => /assets\/(art|backplates)\//.test(link.href))).toBe(false);
  });

  it("respects a saved room and falls back safely for unknown IDs", () => {
    const foundry = WORLDS.find((world) => world.id === "foundry")!;
    expect(preloads("", "foundry").map((link) => link.href)).toContain(foundry.assets.fallbackModel);
    expect(preloads("?world=unknown", "unknown")[0].href).toBe(WORLDS[0].preview);
    expect(html).not.toContain("__WORLD_ASSET_REVISIONS__");
  });
});
