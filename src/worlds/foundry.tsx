import { AssetWorld } from "./AssetWorld";
import { FoundryIndex } from "./FoundryIndex";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("foundry");

export default function FoundryWorld(props: WorldEnvironmentProps) {
  return <AssetWorld world={world} {...props}>
    <FoundryIndex reducedMotion={props.reducedMotion} />
  </AssetWorld>;
}
