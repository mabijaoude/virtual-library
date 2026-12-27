import { AssetWorld } from "./AssetWorld";
import { RenaissanceGarden } from "./RenaissanceGarden";
import { gardenSurfaces } from "./gardenBreeze";
import { RenaissanceGallery } from "./RenaissanceGallery";
import { RenaissanceFountain } from "./RenaissanceFountain";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("renaissance");

export default function RenaissanceWorld(props: WorldEnvironmentProps) {
  const exterior = <>
    <RenaissanceGarden quality={props.quality} backplateUrl={world.assets.backplate!} />
    <RenaissanceGallery />
  </>;
  return <AssetWorld world={world} surfaces={gardenSurfaces} {...props} exterior={exterior}>
    <RenaissanceFountain reducedMotion={props.reducedMotion} />
  </AssetWorld>;
}
