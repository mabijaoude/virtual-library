import { AssetWorld } from "./AssetWorld";
import { NaturalHistory } from "./NaturalHistory";
import { Hearth, heritageSurfaces } from "./Hearth";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("heritage");

export default function HeritageWorld(props: WorldEnvironmentProps) {
  return (
    <AssetWorld world={world} {...props} surfaces={heritageSurfaces}>
      <NaturalHistory />
      <Hearth quality={props.quality} />
    </AssetWorld>
  );
}
