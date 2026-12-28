import { AssetWorld } from "./AssetWorld";
import { ModernMuseumExterior } from "./ModernExterior";
import { campusSurfaces } from "./campus";
import { roomImage } from "./loading";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("modern");

export default function ModernWorld(props: WorldEnvironmentProps) {
  return (
    <AssetWorld
      world={world}
      surfaces={campusSurfaces}
      {...props}
      exterior={(
        <ModernMuseumExterior
          quality={props.quality}
          reducedMotion={props.reducedMotion}
          backplateUrl={roomImage(world.assets.backplate!, props.quality)}
        />
      )}
    />
  );
}
