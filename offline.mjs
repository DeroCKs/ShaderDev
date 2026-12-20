import { readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
for (const f of ["glslang.mjs", "spirv-cross.mjs"])
  if (!existsSync("dist/compiler/" + f))
    throw Error("Missing WASM compiler: run scripts/build-wasm.sh first");
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}
const files = walk("dist")
  .filter((f) => !f.endsWith("/sw.js"))
  .map((f) => "./" + f.slice(5).replaceAll("\\", "/"));
const hash = createHash("sha256")
  .update(JSON.stringify(files) + Date.now())
  .digest("hex")
  .slice(0, 12);
writeFileSync(
  "dist/sw.js",
  `const CACHE='shaderpocket-${hash}',FILES=${JSON.stringify(files)};self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('shaderpocket-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>e.request.mode==='navigate'?await fetch(e.request).catch(()=>c.match('./index.html')):await c.match(e.request)||fetch(e.request)));});`,
);
