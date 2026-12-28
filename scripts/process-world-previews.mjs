import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const sourceDir = path.join(root, "art-source", "previews");
const outputDir = path.join(root, "public", "worlds", "previews");
const worlds = ["heritage", "gothic", "modern", "renaissance", "deco", "foundry", "lunar", "arkship", "alexandria"];

await mkdir(path.join(outputDir, "portrait"), { recursive: true });

async function preview(file, width, height) {
  const source = path.join(sourceDir, `${file}.jpg`);
  const output = path.join(outputDir, `${file}.webp`);
  const image = sharp(source);
  const meta = await image.metadata();
  if (meta.width !== width || meta.height !== height) throw new Error(`Incorrect framing for ${file}`);
  await image.webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(output);
  const bytes = (await stat(output)).size;
  const sha256 = createHash("sha256").update(await readFile(output)).digest("hex");
  return { file: `previews/${file}.webp`, bytes, sha256 };
}

const assets = [];
for (const world of worlds) {
  const wide = await preview(world, 960, 540);
  const portrait = await preview(`portrait/${world}`, 390, 844);
  assets.push({ world, ...wide, portrait });
}

await writeFile(
  path.join(root, "public", "worlds", "asset-manifest.json"),
  `${JSON.stringify({ version: 1, generator: "Virtual Library Three.js scene capture", license: "Project-generated", assets }, null, 2)}\n`
);

console.log(`Processed ${assets.length} Atlas and portrait preview pairs.`);
