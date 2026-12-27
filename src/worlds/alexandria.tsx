import { AssetWorld } from "./AssetWorld";
import { AlexandriaHarborExterior } from "./AlexandriaExterior";
import { palmBreeze, quayLight } from "./breeze";
import type { SurfaceMotion } from "./roomTime";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const surfaces: SurfaceMotion = (material, clock) => {
  if (material.name === "Quayside fronds") palmBreeze(material, clock);
  if (material.name === "Quay ashlar") quayLight(material, clock);
};

export default function AlexandriaWorld(props: WorldEnvironmentProps) {
  const world = getWorld("alexandria");
  return (
    <AssetWorld
      {...props}
      world={world}
      surfaces={surfaces}
      exterior={(
        <AlexandriaHarborExterior
          quality={props.quality}
          backplateUrl={world.assets.backplate!}
        />
      )}
    />
  );
}
