import { AssetWorld } from "./AssetWorld";
import { gothicSurfaces } from "./Nocturne";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("gothic");

export default function GothicWorld(props: WorldEnvironmentProps) {
  return <AssetWorld world={world} {...props} surfaces={gothicSurfaces} />;
}
