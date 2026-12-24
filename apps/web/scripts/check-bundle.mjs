/**
 * Fails when a page sends more JavaScript than its budget. Run it after a build.
 * It counts what the browser loads to open the page: the scripts of the route
 * and its layouts, with everything they import. Code that loads later, such as
 * the video editor, does not count.
 */
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET_KB = 215;

const output = new URL("../.output/", import.meta.url);
const manifestFile = readdirSync(new URL("server/", output)).find((name) => name.startsWith("_tanstack-start-manifest"));
if (!manifestFile) throw new Error("No build found. Run `npm run build` first.");
const { tsrStartManifest } = await import(new URL(`server/${manifestFile}`, output).href);
const { routes } = tsrStartManifest();

const parentOf = new Map(Object.entries(routes).flatMap(([id, route]) => (route.children ?? []).map((child) => [child, id])));
const files = new Map();

function readScript(path) {
  if (!files.has(path)) {
    const code = readFileSync(new URL(`public${path}`, output));
    // Static imports only. import("...") loads later.
    const imports = [...code.toString().matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].map((match) => `/assets/${match[1]}`);
    files.set(path, { bytes: gzipSync(code).length, imports });
  }
  return files.get(path);
}

function pageBytes(id) {
  const pending = [];
  for (let route = id; route; route = parentOf.get(route)) pending.push(...(routes[route].preloads ?? []));

  const loaded = new Set();
  while (pending.length > 0) {
    const path = pending.pop();
    if (loaded.has(path)) continue;
    loaded.add(path);
    pending.push(...readScript(path).imports);
  }
  return [...loaded].reduce((sum, path) => sum + readScript(path).bytes, 0);
}

const pages = Object.keys(routes)
  .filter((id) => !routes[id].children && routes[id].preloads?.length)
  .map((id) => ({ id, kb: Math.round(pageBytes(id) / 1000) }))
  .sort((a, b) => b.kb - a.kb);
if (pages.length === 0) throw new Error("No pages found in the build.");

for (const { id, kb } of pages) console.log(`${kb > BUDGET_KB ? "OVER" : "ok  "} ${String(kb).padStart(4)} kB  ${id}`);
if (pages[0].kb > BUDGET_KB) {
  console.error(`\nThe budget is ${BUDGET_KB} kB of compressed JavaScript per page.`);
  process.exit(1);
}
