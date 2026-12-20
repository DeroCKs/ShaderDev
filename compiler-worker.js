async function run(name, args, inputName, input, outputName) {
  const url = new URL(
    `compiler/${name}.mjs`,
    self.location.href.replace(/(?:src|assets)\/[^/]+$/, ""),
  );
  const { default: create } = await import(/* @vite-ignore */ url.href);
  let logs = [];
  const m = await create({
    noInitialRun: true,
    print: (s) => logs.push(s),
    printErr: (s) => logs.push(s),
    locateFile: (f) => new URL(f, url).href,
  });
  m.FS.writeFile(inputName, input);
  let rc;
  try {
    rc = m.callMain(args);
  } catch (e) {
    if (e.name !== "ExitStatus") throw e;
    rc = e.status;
  }
  if (rc) throw Error(logs.join("\n") || `${name} exited ${rc}`);
  return m.FS.readFile(outputName);
}
self.onmessage = async ({ data: { source, vertex, fragment } }) => {
  try {
    let stages = [];
    for (const [stage, entry] of [
      ["vert", vertex],
      ["frag", fragment],
    ].filter((x) => x[1])) {
      const spv = await run(
        "glslang",
        [
          "-D",
          "-V",
          "--auto-map-bindings",
          "--auto-map-locations",
          "-S",
          stage,
          "-e",
          entry,
          "-o",
          "/stage.spv",
          "/source.hlsl",
        ],
        "/source.hlsl",
        source,
        "/stage.spv",
      );
      const direction = stage === "vert" ? "out" : "in";
      const glsl = await run(
        "spirv-cross",
        [
          "/stage.spv",
          "--es",
          "--version",
          "300",
          "--glsl-emit-ubo-as-plain-uniforms",
          "--rename-interface-variable",
          direction,
          "0",
          "sp_uv",
          "--rename-interface-variable",
          direction,
          "1",
          "sp_color",
          "--output",
          "/stage.glsl",
        ],
        "/stage.spv",
        spv,
        "/stage.glsl",
      );
      stages.push(new TextDecoder().decode(glsl));
    }
    self.postMessage({ stages });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
