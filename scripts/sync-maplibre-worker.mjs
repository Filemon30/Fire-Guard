// MapLibre resolves its worker bundle from import.meta.url. Turbopack rewrites
// that URL in a way the browser cannot load, so the dashboard pins MapLibre to a
// same-origin copy served from public/. This script keeps that copy in sync with
// the installed maplibre-gl version.
import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "node_modules", "maplibre-gl", "dist");
const target = join(root, "public");

const files = ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"];

await mkdir(target, { recursive: true });

for (const file of files) {
  try {
    await copyFile(join(source, file), join(target, file));
    console.log(`Synced maplibre-gl/dist/${file} -> public/${file}`);
  } catch (error) {
    if (error?.code === "ENOENT") {
      console.warn(`Skipped ${file}: not present in maplibre-gl/dist`);
    } else {
      throw error;
    }
  }
}
