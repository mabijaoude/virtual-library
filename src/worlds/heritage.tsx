import { AssetWorld } from "./AssetWorld";
import { Hearth, heritageSurfaces } from "./Hearth";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("heritage");

export default function HeritageWorld(props: WorldEnvironmentProps) {
  return (
    <AssetWorld world={world} {...props} surfaces={heritageSurfaces}>
      <Hearth quality={props.quality} />
    </AssetWorld>
  );
}
