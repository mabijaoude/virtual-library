import * as THREE from "three";
import { lunarHeight, LUNAR_ROVER } from "./lunarTerrain";

/** Instrument traces are cross-sections through the same relief seen outside. */
export function createSurveyDisplay(west: boolean) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 224;
  const ctx = canvas.getContext("2d")!;
  const cyan = "#85e3ff", gold = "#ffbd72";
  const ink = west ? cyan : gold;
  const start = west ? LUNAR_ROVER.x : 15.1;
  const z = west ? LUNAR_ROVER.z : -47;
  ctx.fillStyle = "#0b1b26";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = ink;
  ctx.font = "bold 32px monospace";
  ctx.fillText(west ? "01   ROVER" : "02   UPLINK", 32, 55);
  ctx.fillStyle = "#dae3dc";
  ctx.font = "24px monospace";
  ctx.fillText("ELEVATION", 32, 109);
  ctx.fillText("TRANSECT", 32, 140);
  ctx.font = "21px monospace";
  ctx.fillStyle = ink;
  ctx.fillText(west ? "WEST   /   31 M" : "EAST   /   47 M", 32, 192);
  ctx.fillStyle = "#29404b";
  for (let i = 0; i < 16; i++) ctx.fillRect(254 + i * 48, 22, 1.5, 177);
  for (let i = 0; i < 5; i++) ctx.fillRect(254, 22 + i * 44, 720, 1.5);
  for (let i = 3; i >= 0; i--) {
    ctx.lineWidth = i === 0 ? 3 : 1.75;
    ctx.strokeStyle = i === 0 ? ink : "#51879a";
    ctx.beginPath();
    for (let j = -180; j <= 180; j++) {
      const height = lunarHeight(start + j / 4, z - 4 * i);
      ctx.lineTo(614 + j * 2, 89 - height * 24 - i * 9);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "#fff6d4";
  ctx.fillRect(613, 24, 2, 175);
  ctx.beginPath();
  ctx.arc(614, 89 - lunarHeight(start, z) * 24, 7, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
