import { useEffect, useMemo } from "react";
import { calendarInk } from "./calendarInk";
import { AssetWorld } from "./AssetWorld";
import { gothicSurfaces } from "./Nocturne";
import { getWorld } from "./registry";
import type { WorldEnvironmentProps } from "./types";

const world = getWorld("gothic");

export default function GothicWorld(props: WorldEnvironmentProps) {
  const ink = useMemo(calendarInk, []);
  useEffect(() => () => ink?.dispose(), [ink]);
  const surfaces = useMemo(() => gothicSurfaces(ink), [ink]);
  return <AssetWorld world={world} {...props} surfaces={surfaces} />;
}
