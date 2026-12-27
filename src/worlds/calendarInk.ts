import * as THREE from "three";

// Just the ink. The vellum and engraved diagrams come from Blender. This
// small sheet follows the slope and bends with the folio at the binding.
export function calendarInk() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 896;
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.fillStyle = "#ffffff";
  c.fillRect(0,0,1280,896);
  c.textAlign = "center";
  const months = [
    ["Ianuarius", "Februarius", "Martius", "Aprilis", "Maius", "Iunius"],
    ["Iulius", "Augustus", "September", "October", "November", "December"]
  ];
  const numerals = [["I","II","III","IV","V","VI"],["VII","VIII","IX","X","XI","XII"]];
  for (let page=0; page<2; page++) {
    const x = 320 + page*640;
    c.font = "bold italic 46px Georgia, serif";
    c.fillStyle = "#862029";
    c.fillText(page ? "Autumnus   ·   Hiems" : "Ver   ·   Aestas",x,148,424);
    c.fillStyle = "#72441f";
    c.font = "small-caps 23px Georgia, serif";
    c.fillText(page ? "Pars secunda" : "Pars prima",x,625);
    for (let i=0; i<6; i++) {
      const left = x + (i%2 ? 9 : -216);
      const y = 682+Math.floor(i/2)*58;
      c.font = "bold 24px Georgia, serif";
      c.fillStyle = "#932c36";
      c.fillText(numerals[page][i],left+24,y);
      c.fillStyle = "#251c1c";
      c.font = "italic 30px Georgia, serif";
      c.fillText(months[page][i],left+129,y,149);
      c.fillStyle = "#9b7744";
      c.fillRect(left+8,y+11,198,1.55);
    }
  }
  const ink = new THREE.CanvasTexture(canvas);
  ink.colorSpace = THREE.SRGBColorSpace;
  ink.anisotropy = 4;
  return ink;
}
