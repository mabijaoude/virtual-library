import { AssetWorld } from "./AssetWorld";
import { MillSteam, millSurfaces } from "./MillYard";
import { FoundryIndex } from "./FoundryIndex";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("foundry");

export default function FoundryWorld(props: WorldEnvironmentProps) {
  return <AssetWorld world={world} {...props} surfaces={millSurfaces}>
    <MillSteam />
    <FoundryIndex reducedMotion={props.reducedMotion} />
  </AssetWorld>;
}
