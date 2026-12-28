import { readdir, readFile, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

// Vite has already copied the binary assets into dist. Keep those originals
// for static hosts, and let nginx gzip_static negotiate the matching .gz file.
// Limit this pass to immutable application assets, independent of catalogue size.
const root = path.resolve("dist");
let count = 0;
let original = 0;
let compressed = 0;

for (const directory of ["assets", "basis", "worlds/assets/models", "worlds/assets/environments"]) {
  const folder = path.join(root, directory);
  for (const name of await readdir(folder)) {
    if (!/\.(?:js|css|wasm|glb|hdr)$/.test(name)) continue;
    const file = path.join(folder, name);
    const info = await stat(file);
    if (info.size < 1024) continue;
    const payload = gzipSync(await readFile(file), { level: 9 });
    if (payload.length >= info.size) continue;
    await writeFile(file + ".gz", payload);
    await utimes(file + ".gz", info.atime, info.mtime);
    count++;
    original += info.size;
    compressed += payload.length;
  }
}

const mib = bytes => (bytes / (1024 * 1024)).toFixed(1);
console.log(`Prepared ${count} static gzip variants (${mib(compressed)} MiB for ${mib(original)} MiB across all rooms and tiers).`);
