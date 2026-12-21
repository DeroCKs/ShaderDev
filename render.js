import * as T from "three";
import { generate, expand, hlsl } from "./compiler.js";
import { gpuDraw } from "./studio.js";
const $ = (id) => document.getElementById(id);
let renderer,
  scene,
  camera,
  mesh,
  main,
  thumbs = [],
  revision = 0,
  stamp = 0,
  clock = 0,
  delta = 0,
  avg = 0.016;
const images = new Map();
export function monitor(r) {
  r.debug.onShaderError = (gl, p, v, f) => {
    throw Error(
      gl.getShaderInfoLog(v) ||
        gl.getShaderInfoLog(f) ||
        gl.getProgramInfoLog(p),
    );
  };
}
function layered(kind, layers, linear) {
  const cube = kind === "cube",
    volume = kind === "volume";
  const canvases = Array.from({ length: 6 }, () => {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    c.getContext("2d").fillStyle = "white";
    c.getContext("2d").fillRect(0, 0, 1, 1);
    return c;
  });
  const tex = cube
    ? new T.CubeTexture(canvases)
    : new (volume ? T.Data3DTexture : T.DataArrayTexture)(
        new Uint8Array([255, 255, 255, 255]),
        1,
        1,
        1,
      );
  tex.format = T.RGBAFormat;
  tex.type = T.UnsignedByteType;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = linear ? T.LinearFilter : T.NearestFilter;
  tex.needsUpdate = true;
  if (layers?.length)
    Promise.all(
      layers.map(async (src) => {
        let img = new Image();
        img.src = src;
        await img.decode();
        return img;
      }),
    )
      .then((list) => {
        const { width: w, height: h } = list[0];
        if (
          list.some((x) => x.width !== w || x.height !== h) ||
          (cube && (w !== h || list.length !== 6))
        )
          throw Error(
            "Use matching dimensions and six square faces for a cubemap",
          );
        if (cube) tex.image = list;
        else {
          const c = canvases[0];
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          ctx.translate(0, h);
          ctx.scale(1, -1);
          const data = new Uint8Array(w * h * 4 * list.length);
          list.forEach((img, i) => {
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0);
            data.set(ctx.getImageData(0, 0, w, h).data, i * w * h * 4);
          });
          tex.image = { width: w, height: h, depth: list.length, data };
        }
        tex.needsUpdate = true;
      })
      .catch((e) => ($("status").textContent = e.message));
  return tex;
}
function load({ src, mode, kind, layers }) {
  if (kind) {
    const key = kind + "|" + mode + "|" + JSON.stringify(layers);
    if (!images.has(key))
      images.set(key, layered(kind, layers, mode % 2 === 1));
    return images.get(key);
  }

  const key = mode + "|" + src;
  if (images.has(key)) return images.get(key);
  const t = src
    ? new T.TextureLoader().load(
        src,
        undefined,
        undefined,
        () => ($("status").textContent = "Texture failed to load"),
      )
    : new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.magFilter = [0, 2].includes(mode) ? T.NearestFilter : T.LinearFilter;
  t.minFilter = mode >= 4 ? T.LinearMipMapLinearFilter : t.magFilter;
  t.wrapS = t.wrapT = [2, 3, 4].includes(mode)
    ? T.RepeatWrapping
    : T.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  images.set(key, t);
  return t;
}
function material(src) {
  const uniforms = {
    spBackdrop:{value:null},spHasScene:{value:0},
    t: { value: 0 },
    dt: { value: 0 },
    sdt: { value: 0 },
    spSize: { value: new T.Vector2() },
    spPlanes: { value: new T.Vector2() },
  };
  for (const [name, desc] of Object.entries(src.images))
    uniforms[name] = { value: load(desc) };
  const m = new T.RawShaderMaterial({
    vertexShader: src.vertexShader,
    fragmentShader: src.fragmentShader,
    glslVersion: T.GLSL3,
    uniforms,
    side: T.DoubleSide,
  });
  m.defaultAttributeValues = {
    color: [1, 1, 1, 1],
    tangent: [1, 0, 0, 1],
    uv: [0, 0],
    uv1: [0, 0],
    uv2: [0, 0],
    uv3: [0, 0],
  };
  return m;
}
function tick(m, r, cam) {
  const u = m.uniforms;
  u.t.value = clock;
  u.dt.value = delta;
  u.sdt.value = avg;
  r.getDrawingBufferSize(u.spSize.value);
  u.spPlanes.value.set(cam.near, cam.far);
}
function release() {
  main?.dispose();
  main = null;
  for (const { mat } of thumbs) mat.dispose();
  thumbs = [];
}
export function compiled3D() {
  return main;
}
export function renderModel(r, scene, cam, mat) {
  if (mat) tick(mat, r, cam);
  r.render(scene, cam);
}
export function setupRender() {
  renderer = new T.WebGLRenderer({
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
    antialias: false,
  });
  monitor(renderer);
  renderer.setSize(400, 400, false);
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  camera.position.z = 3;
  mesh = new T.Mesh(new T.PlaneGeometry(2, 2, 80, 80));
  mesh.frustumCulled = false;
  scene.add(mesh);
  const small = new T.PlaneGeometry(2, 2),
    large = mesh.geometry;
  function render(mat, canvas, mini) {
    mesh.geometry = mini ? small : large;
    mesh.material = mat;
    tick(mat, renderer, camera);
    if (mini) renderer.render(scene, camera);
    else gpuDraw(renderer.getContext(), () => renderer.render(scene, camera));
    const c = canvas.getContext("2d");
    c.globalCompositeOperation = "copy";
    c.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
  }
  let lastThumb = -500;
  function frame(ms) {
    requestAnimationFrame(frame);
    delta = Math.min(0.1, (ms - stamp) / 1000);
    avg = avg * 0.9 + delta * 0.1;
    stamp = ms;
    if ($("preview").hidden) return;
    if (!$("freeze").checked) {
      clock += delta;
      if (document.activeElement !== $("graphTime") && ms - lastThumb > 125)
        $("graphTime").value = clock.toFixed(2);
    } else clock = +$("graphTime").value || 0;
    if (ms - lastThumb > 125 && thumbs.length) {
      lastThumb = ms;
      renderer.setSize(80, 80, false);
      for (const a of thumbs) {
        if (a.err || !a.canvas.isConnected) continue;
        const r = a.canvas.getBoundingClientRect();
        if (
          r.bottom < 0 ||
          r.right < 0 ||
          r.top > innerHeight ||
          r.left > innerWidth
        )
          continue;
        try {
          render(a.mat, a.canvas, true);
        } catch (e) {
          a.err = true;
          mark(a.canvas, e.message);
        }
      }
      renderer.setSize(400, 400, false);
    }
    if (main)
      try {
        render(main, $("preview"), false);
      } catch (e) {
        $("status").textContent = e.message;
        main.dispose();
        main = null;
      }
  }
  requestAnimationFrame(frame);
  $("freeze").onchange = () => {
    $("graphTime").value = clock.toFixed(2);
  };
  $("graphTime").oninput = () => ($("freeze").checked = true);
}
function mark(cv, error) {
  cv.parentElement.classList.add("bad");
  cv.title = error;
  cv.parentElement.querySelector(".warning").textContent = error;
}
export async function refresh(nodes) {
  const id = ++revision;
  if ($("preview").hidden || !renderer) return;
  const status = $("status");
  status.textContent = "Compiling…";
  const errors = new Map();
  for (const n of expand(nodes))
    if (n.type === "Custom Function")
      try {
        await hlsl(n.body);
      } catch (e) {
        errors.set(n.id, String(e));
      }
  if (id !== revision || $("preview").hidden) return;
  const old = main,
    oldThumbs = thumbs;
  main = null;
  thumbs = [];
  const valid = new Set(expand(nodes).map((n) => n.image));
  const currentLayers = new Set(
    expand(nodes)
      .filter((n) => n.layers)
      .map((n) => JSON.stringify(n.layers)),
  );
  for (const [k, v] of images)
    if (
      !valid.has(k.slice(k.indexOf("|") + 1)) &&
      !k.endsWith("|undefined") &&
      !currentLayers.has(k.slice(k.indexOf("|", k.indexOf("|") + 1) + 1))
    ) {
      v.dispose();
      images.delete(k);
    }
  for (const cv of document.querySelectorAll(".nodePreview")) {
    const n = nodes.find((a) => a.id === +cv.dataset.node);
    if (!n) continue;
    cv.parentElement.classList.remove("bad");
    cv.parentElement.querySelector(".warning").textContent = "";
    cv.title = "";
    try {
      if (errors.has(n.id)) throw Error(errors.get(n.id));
      thumbs.push({
        mat: material(generate(nodes, n, n.preview || 0)),
        canvas: cv,
      });
    } catch (e) {
      cv.getContext("2d").clearRect(0, 0, 80, 80);
      mark(cv, e.message);
      errors.set(n.id, e.message);
    }
  }
  try {
    const src = generate(
      nodes,
      nodes.find((n) => n.type === "Output"),
    );
    $("code").textContent =
      "// Vertex\n#version 300 es\n" +
      src.vertexShader +
      "\n\n// Fragment\n#version 300 es\n" +
      src.fragmentShader;
    main = material(src);
    status.textContent = errors.size
      ? "Check highlighted nodes · " + [...errors.values()][0]
      : "● Compiled";
  } catch (e) {
    $("code").textContent = "";
    status.textContent = [...errors.values()][0] || e.message;
    $("preview").getContext("2d").clearRect(0, 0, 400, 400);
  }
  old?.dispose();
  oldThumbs.forEach((a) => a.mat.dispose());
}
