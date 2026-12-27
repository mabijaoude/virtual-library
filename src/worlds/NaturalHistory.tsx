import { useEffect, useMemo } from "react";
import * as THREE from "three";

// A small study sheet under the real spectacles. Draw the engraving once
// when the room opens. Mips keep its cross-hatching quiet across the desk.
function botanicalPlate() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 528;
  const c = canvas.getContext("2d");
  if (!c) return null;
  const paper = c.createLinearGradient(76, 0, 685, 500);
  paper.addColorStop(0, "#e7cf9e");
  paper.addColorStop(.39, "#fff1cb");
  paper.addColorStop(1, "#edddba");
  c.fillStyle = paper;
  c.fillRect(0,0,768,528);
  c.strokeStyle = "#916542";
  c.lineWidth = 2;
  c.strokeRect(26,26,716,476);
  c.lineWidth = 1;
  c.strokeRect(31,31,706,466);
  c.beginPath();
  c.moveTo(384,31);
  c.lineTo(384,497);
  c.stroke();
  c.fillStyle = "#533329";
  c.textAlign = "center";
  c.font = "italic 37px Georgia, serif";
  c.fillText("Quercus",204,113);
  c.font = "17px Georgia, serif";
  c.fillText("S T U D I E S    O F    T H E    O A K",204,153);
  c.fillText("I",204,441);
  c.fillText("II",563,441);
  c.strokeStyle = "#55422e";
  for (const [x,y,angle,size] of [[566,364,-.68,.84],[594,355,.51,.74],[577,366,-.07,1.06],[201,362,.03,.68]]) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(size,size);
    c.beginPath();
    c.moveTo(0,-29);
    for (const side of [-1,1]) {
      if (side === 1) c.moveTo(0,-29);
      for (let k=0; k<5; k++) {
        const width = Math.sin((k+1)*.52)*52+16;
        c.bezierCurveTo(side*(width+24),-33-k*46,side*(width+4),-100-k*46,side*(k===4 ? 0 : width*.52),-75-k*46);
      }
    }
    c.lineWidth = 2;
    c.fillStyle = size > 1 ? "#919366" : "#b5ab76";
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(0,26);
    c.lineTo(0,-254);
    for (const side of [-1,1]) {
      for (let k=0;k<5;k++) {
        const width = Math.sin((k+1)*.52)*52+16;
        c.moveTo(0,-36-k*46);
        c.quadraticCurveTo(side*.48*width,-46-k*46,side*.8*width,-67-k*46);
      }
    }
    c.stroke();
    c.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function NaturalHistory() {
  const plate = useMemo(botanicalPlate, []);
  useEffect(() => () => plate?.dispose(), [plate]);
  return <group name="Botanical plates and reading lenses" raycast={() => null}>
    {plate && <group position={[.55,.9805,1.18]} rotation-y={.04}>
      <mesh rotation-x={-Math.PI/2} receiveShadow>
        <planeGeometry args={[.774,.534]} />
        <meshStandardMaterial map={plate} roughness={.92} />
      </mesh>
    </group>}
    {[-1,1].map(sign => <mesh key={sign} position={[.561+sign*.077,1.001,1.213]} rotation-x={-Math.PI/2}>
      <circleGeometry args={[.061,32]} />
      <meshPhysicalMaterial color="#b3cdcb" clearcoat={1} roughness={.09} transparent opacity={.23} depthWrite={false} />
    </mesh>)}
  </group>;
}
