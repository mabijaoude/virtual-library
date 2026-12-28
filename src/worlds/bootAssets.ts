import { roomImage } from "./loading";
import { portraitPreview, WORLDS } from "./registry";
import type { WorldId } from "./types";

// Build-time only. Match the maps actually sampled on entry, including the
// satin shelf finishes and space exteriors that replace their backplates.
const colorNormal = (name: string) => [name + "-color", name + "-normal"];
const surface = (name: string) => [...colorNormal(name), name + "-roughness"];
const wood = "shelf-wood";
const metal = "shelf-metal";
const fittings = ["shelf-metal-normal", "shelf-metal-roughness"];
const materials: Record<WorldId, string[]> = {
  heritage: [...colorNormal(wood), "dome-plaster-normal"],
  gothic: [...surface(wood), ...surface("boundary-stone")],
  modern: [...colorNormal(wood), ...colorNormal(metal), ...surface("shelf-concrete"), ...surface("marble"), ...fittings],
  renaissance: [...surface(wood), ...surface("dome-plaster"), ...colorNormal("marble")],
  deco: [...surface(wood), ...surface("marble"), fittings[0]],
  foundry: colorNormal(metal),
  lunar: [...colorNormal(metal), ...colorNormal("shelf-concrete"), fittings[0]],
  arkship: [...colorNormal(metal), fittings[0]],
  alexandria: [...surface(wood), ...surface("alexandria-papyrus"), ...surface("dome-plaster"),
    ...colorNormal("marble"), ...fittings]
};

export function bootAssets() {
  return Object.fromEntries(WORLDS.map(({ id, label, preview, assets, displayArtifact }) => {
    const textures = [...new Set(materials[id])];
    if (displayArtifact !== "scroll") textures.push("book-leather-normal", "book-leather-roughness");
    const views = [assets.backplate, assets.art].filter((url): url is string => Boolean(url));
    const lite = views.map(url => roomImage(url, "lite"));
    if (id === "lunar") views.push("/worlds/assets/exteriors/earth-blue-marble.webp", "/worlds/assets/exteriors/lunar-surface-color.webp");
    if (id === "arkship") views.push("/worlds/assets/exteriors/arkship-nebula.webp", "/worlds/assets/exteriors/arkship-planet.webp");
    return [id, {
      label, preview, portrait: portraitPreview(id), model: assets.fallbackModel, views, lite: lite.length ? lite : undefined, textures,
      environment: id === "gothic" ? undefined : assets.environment
    }];
  }));
}
