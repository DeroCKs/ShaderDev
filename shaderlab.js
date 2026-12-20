import { gpuDraw } from "./studio.js";
import { showUnity, setupUnity } from "./unity-validation.js";
import { resolveIncludes } from "./libraries.js";
import { previewCamera } from "./navigation.js";
import reference from "./reference.webp";
const $ = (id) => document.getElementById(id);
let canvas, gl;
let previousSource = null;
let program = null,
  props = [],
  values = {},
  texture = null,
  width = 1,
  height = 1,
  ticket = 0,
  editor,
  time = 0,
  last = 0;
const compatibility = `
#define TEXTURE2D(name) Texture2D name
#define SAMPLER(name) SamplerState name
#define SAMPLE_TEXTURE2D(tex,samp,uv) tex.Sample(samp,uv)
#define SAMPLE_TEXTURE2D_LOD(tex,samp,uv,lod) tex.SampleLevel(samp,uv,lod)
float4 _Time;
float2 _SPPreviewScale;
float4 TransformObjectToHClip(float3 p) { return float4(p.xy * _SPPreviewScale,p.z,1.0); }
`;
export function parseProperties(source) {
  const start = /\bProperties\s*\{/.exec(source);
  if (!start) return [];
  let pos = start.index + start[0].length,
    depth = 1,
    end = pos;
  for (; end < source.length && depth; end++) {
    if (source[end] === "{") depth++;
    if (source[end] === "}") depth--;
  }
  const body = source.slice(pos, end - 1);
  let group = "General",
    result = [];
  const re =
    /\[Header\(([^\]]*)\)\]|(?:\[[^\]]+\]\s*)*(\w+)\s*\(\s*"([^"]*)"\s*,\s*(Range\s*\([^)]*\)|\w+)\s*\)\s*=\s*(\([^)]*\)|"[^"]*"\s*\{[^}]*\}|[-+\d.eE]+)/g;
  for (const m of body.matchAll(re)) {
    if (m[1]) {
      group = m[1];
      continue;
    }
    let type = m[4],
      raw = m[5],
      range = type.match(/Range\s*\(([^,]+),([^)]*)\)/);
    let value = raw.startsWith("(")
      ? raw.slice(1, -1).split(",").map(Number)
      : type === "2D"
        ? raw
        : Number(raw);
    result.push({
      name: m[2],
      label: m[3],
      type,
      group,
      value,
      range: range ? [Number(range[1]), Number(range[2])] : null,
    });
  }
  return result;
}
function inspector() {
  const root = $("properties");
  root.replaceChildren();
  let group = "",
    target = root;
  for (const p of props) {
    if (p.group !== group) {
      group = p.group;
      target = document.createElement("details");
      target.open = true;
      const title = document.createElement("summary");
      title.textContent = group;
      target.append(title);
      root.append(target);
    }
    if (p.type === "2D") {
      const label = document.createElement("small");
      label.textContent = p.label + " → Sprite texture above";
      target.append(label);
      continue;
    }
    const row = document.createElement("div");
    row.className = "materialRow";
    const label = document.createElement("label");
    label.textContent = p.label;
    row.append(label);
    const create = (v, i) => {
      const n = document.createElement("input");
      n.type = "number";
      n.step = "any";
      n.value = v;
      n.oninput = () => {
        if (!Number.isFinite(n.valueAsNumber)) return;
        if (i === undefined) values[p.name] = n.valueAsNumber;
        else values[p.name][i] = n.valueAsNumber;
        if (slider) slider.value = n.value;
      };
      let slider = null;
      if (p.range) {
        slider = document.createElement("input");
        slider.type = "range";
        slider.min = p.range[0];
        slider.max = p.range[1];
        slider.step = (p.range[1] - p.range[0]) / 1000;
        slider.value = v;
        slider.oninput = () => {
          values[p.name] = Number(slider.value);
          n.value = slider.value;
        };
        row.append(slider);
      }
      row.append(n);
    };
    if (p.type === "Color") {
      const c = document.createElement("input");
      c.type = "color";
      c.value =
        "#" +
        values[p.name]
          .slice(0, 3)
          .map((v) =>
            Math.round(Math.max(0, Math.min(1, v)) * 255)
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
      c.oninput = () => {
        for (let i = 0; i < 3; i++)
          values[p.name][i] =
            parseInt(c.value.slice(1 + i * 2, 3 + i * 2), 16) / 255;
      };
      c.onchange = inspector;
      row.append(c);
    }
    if (Array.isArray(values[p.name])) values[p.name].forEach(create);
    else create(values[p.name]);
    target.append(row);
  }
}
function reset() {
  values = Object.fromEntries(
    props.map((p) => [p.name, structuredClone(p.value)]),
  );
  inspector();
}
function sourceStages(source) {
  let match = source.match(/\bHLSLPROGRAM\b([\s\S]*?)\bENDHLSL\b/);
  if (!match) {
    if (!/\bfloat4\s+shade\s*\(/.test(source))
      throw Error(
        "Expected ShaderLab HLSLPROGRAM or float4 shade(float2 uv, float time)",
      );
    return {
      source:
        compatibility +
        resolveIncludes(source) +
        `\nstruct A {float4 p:POSITION;float2 uv:TEXCOORD0;float4 color:COLOR;}; struct V {float4 p:SV_POSITION;float2 uv:TEXCOORD0;float4 color:COLOR;}; V vert(A a){V o;o.p=TransformObjectToHClip(a.p.xyz);o.uv=a.uv;o.color=a.color;return o;} float4 frag(V i):SV_Target{return shade(i.uv,_Time.y);}`,
      vertex: "vert",
      fragment: "frag",
    };
  }
  let body = match[1],
    vertex = body.match(/#pragma\s+vertex\s+(\w+)/)?.[1],
    fragment = body.match(/#pragma\s+fragment\s+(\w+)/)?.[1];
  if (!vertex || !fragment) throw Error("Missing vertex/fragment pragma");
  body = resolveIncludes(body).replace(/^\s*#pragma[^\n]*$/gm, "");
  return { source: compatibility + body, vertex, fragment };
}
function compileStage(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const msg = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw Error(msg);
  }
  return s;
}
export async function runShaderLab(source) {
  showUnity(source);
  const id = ++ticket;
  if (program) {
    gl.deleteProgram(program);
    program = null;
  }
  if (gl) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  $("status").textContent = "Compiling ShaderLab…";
  $("code").textContent = "";
  try {
    if (!gl) throw Error("WebGL 2 unavailable");
    const next = parseProperties(source);
    const previous = source === previousSource ? values : {};
    previousSource = source;
    props = next;
    values = Object.fromEntries(
      props.map((p) => [p.name, previous[p.name] ?? structuredClone(p.value)]),
    );
    inspector();
    const args = sourceStages(source);
    const [vs, fs] = await new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL("./compiler-worker.js", import.meta.url),
        { type: "module" },
      );
      const timer = setTimeout(() => {
        worker.terminate();
        reject(Error("Compiler timed out"));
      }, 120000);
      const finish = () => {
        clearTimeout(timer);
        worker.terminate();
      };
      worker.onmessage = (e) => {
        finish();
        e.data.error ? reject(Error(e.data.error)) : resolve(e.data.stages);
      };
      worker.onerror = (e) => {
        finish();
        reject(Error(e.message || "WASM compiler unavailable"));
      };
      worker.postMessage(args);
    });
    if (id !== ticket) return;
    $("code").textContent = vs + "\n\n" + fs;
    const v = compileStage(gl.VERTEX_SHADER, vs),
      f = compileStage(gl.FRAGMENT_SHADER, fs),
      p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    gl.deleteShader(v);
    gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const msg = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw Error(msg);
    }
    program = p;
    $("status").textContent =
      "Compiled · Unity compatibility preview (not verified)";
  } catch (e) {
    if (id === ticket) $("status").textContent = String(e);
  }
}
function upload(img) {
  width = img.width;
  height = img.height;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
async function loadFile(file) {
  if (!file) return;
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      upload(img);
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (e) {
    $("status").textContent = "Texture error: " + e;
  }
}
export function initShaderLab(ed) {
  canvas = $("shaderPreview");
  gl = canvas.getContext("webgl2", {
    alpha: true,
    preserveDrawingBuffer: true,
    premultipliedAlpha: false,
  });
  editor = ed;
  setupUnity(ed, runShaderLab);
  $("shaderFile").onchange = async (e) => {
    if (e.target.files[0]) {
      editor.value = await e.target.files[0].text();
      values = {};
      runShaderLab(editor.value);
    }
  };
  $("resetMaterial").onclick = reset;
  $("spriteFile").onchange = (e) => loadFile(e.target.files[0]);
  $("referenceSprite").onclick = async () => {
    const img = new Image();
    img.src = reference;
    await img.decode();
    upload(img);
  };
  canvas.ondragover = (e) => e.preventDefault();
  canvas.ondrop = (e) => {
    e.preventDefault();
    loadFile(e.dataTransfer.files[0]);
  };
  if (!gl) return;
  texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([255, 255, 255, 255]),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      -1, -1, 0, 1, 0, 0, 1, 1, 1, 1, 1, -1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 0,
      1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1,
    ]),
    gl.STATIC_DRAW,
  );
  function frame(ms) {
    const dt = Math.min(0.1, (ms - last) / 1000);
    last = ms;
    if (!canvas.hidden && program) {
      if (!$("pauseTime").checked) {
        time += dt;
        $("timeValue").value = time.toFixed(2);
      } else time = Number($("timeValue").value) || 0;
      const z = previewCamera.z;
      gl.viewport(
        Math.round(
          ((1 - z) * canvas.width) / 2 +
            (previewCamera.x * canvas.width) / canvas.clientWidth,
        ),
        Math.round(
          ((1 - z) * canvas.height) / 2 -
            (previewCamera.y * canvas.height) / canvas.clientHeight,
        ),
        Math.round(canvas.width * z),
        Math.round(canvas.height * z),
      );
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (
        let i = 0;
        i < gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
        i++
      ) {
        const a = gl.getActiveAttrib(program, i),
          loc = gl.getAttribLocation(program, a.name);
        const name = a.name.toLowerCase();
        const offset = name.includes("uv")
          ? 4
          : name.includes("color")
            ? 6
            : loc === 1
              ? 4
              : loc === 2
                ? 6
                : 0;
        const size = offset === 4 ? 2 : 4;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 40, offset * 4);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const filter = $("filterMode").value === "Point" ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      const scale = 0.62 / Math.max(1, 1 + 2 * (Number(values._Bleed) || 0));
      const uniforms = {
        ...values,
        _UnscaledShaderTime: time,
        _Time: [time / 20, time, time * 2, time * 3],
        _MainTex_TexelSize: [1 / width, 1 / height, width, height],
        _SPPreviewScale: [
          scale * Math.min(1, width / height),
          scale * Math.min(1, height / width),
        ],
      };
      for (
        let i = 0;
        i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        i++
      ) {
        const u = gl.getActiveUniform(program, i),
          loc = gl.getUniformLocation(program, u.name),
          name = u.name.split(".").pop();
        const val = uniforms[name];
        if (u.type === gl.SAMPLER_2D) gl.uniform1i(loc, 0);
        else if (u.type === gl.FLOAT && typeof val === "number")
          gl.uniform1f(loc, val);
        else if (u.type === gl.FLOAT_VEC2 && Array.isArray(val))
          gl.uniform2fv(loc, val);
        else if (u.type === gl.FLOAT_VEC3 && Array.isArray(val))
          gl.uniform3fv(loc, val);
        else if (u.type === gl.FLOAT_VEC4 && Array.isArray(val))
          gl.uniform4fv(loc, val);
      }
      gpuDraw(gl, () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function cancelShaderLab() {
  ticket++;
}
