import { setupStudio } from "./studio.js";
import {
  defs,
  groups,
  defaults,
  dims,
  aliases,
  options,
  textures,
  multi,
  ports,
  outs,
  stages,
  makeNode,
} from "./catalog.js";
import { setupRender, refresh } from "./render.js";
import { expand } from "./compiler.js";
import "./style.css";
import { setupLibraries } from "./libraries.js";
import { setupNavigation, graphCamera } from "./navigation.js";
import markup from "./graph.html?raw";
document.querySelector("#app").innerHTML = markup;
const menu = document.getElementById("menu"),
  items = document.getElementById("items"),
  preview = document.getElementById("preview"),
  wires = document.getElementById("wires"),
  code = document.getElementById("code");

const $ = (id) => document.getElementById(id),
  g = $("graph"),
  world = $("world"),
  statusEl = $("status");
let pendingFit = false;
let mode = "graph",
  nodes = [],
  seq = 0,
  selected = null,
  variables = [],
  variableSeq = 0,
  spawn = null;
const history = [],
  future = [],
  chosen = new Set();
const snapshot = () => JSON.stringify({ nodes, seq, variables, variableSeq });
function checkpoint() {
  const s = snapshot();
  if (history.at(-1) !== s) {
    history.push(s);
    if (history.length > 50) history.shift();
    future.length = 0;
  }
}
function restore(s) {
  const obj = JSON.parse(s),
    ids = new Set(),
    props = new Set();
  if (
    !Array.isArray(obj.nodes) ||
    obj.nodes.filter((a) => a.type === "Output").length !== 1
  )
    throw Error("Project needs one Output");
  for (const v of obj.variables || []) {
    if (!/^Property_\d+$/.test(v.key) || !Array.isArray(v.value))
      throw Error("Invalid property");
    props.add(v.key);
  }
  function migrate(n) {
    if (!Number.isSafeInteger(n.id) || n.id <= 0 || ids.has(n.id))
      throw Error("Invalid node ID");
    ids.add(n.id);
    if (n.type === "Sub Graph") {
      if (n.inner.some((a) => a.type === "Sub Graph"))
        throw Error("Nested sub graph");
      n.inner.forEach(migrate);
      return;
    }
    n.type = aliases[n.type] || n.type;
    if (props.has(n.type)) {
      n.channels ??= {};
      return;
    }
    if (!Object.hasOwn(defs, n.type) || n.type.startsWith("Property_"))
      throw Error("Unknown node " + n.type);
    n.channels ??= {};
    n.links ??= {};
    if (n.type === "Output" && n.vals.length === 1) {
      n.links = n.links[0] ? { 3: n.links[0] } : {};
      n.vals = [0, 0, 0, n.vals[0], 1];
    }
    const d = makeNode(n.type, n.id);
    n.vals = d.vals.map((v, i) => n.vals?.[i] ?? v);
    if (d.stops) n.stops ??= d.stops;
  }
  obj.nodes.forEach(migrate);
  nodes = obj.nodes;
  seq = Math.max(...ids);
  variables = obj.variables || [];
  variableSeq = Math.max(0, ...variables.map((v) => +v.key.slice(9)));
  syncVariables();
  selected = null;
  chosen.clear();
  render();
}
function undo() {
  if (history.length) {
    future.push(snapshot());
    restore(history.pop());
  }
}
function redo() {
  if (future.length) {
    history.push(snapshot());
    restore(future.pop());
  }
}
function save() {
  try {
    localStorage.setItem("shaderpocket", snapshot());
    localStorage.setItem("spHlsl", editor.value);
    statusEl.textContent = "Saved locally";
  } catch {
    statusEl.textContent =
      "Storage full · use Project export to include images";
  }
}
function load(s) {
  try {
    let data = s || localStorage.getItem("shaderpocket");
    if (!data) throw Error("No local save");
    checkpoint();
    restore(data);
    if (mode === "graph") fit();
    else pendingFit = true;
    if (!s && localStorage.getItem("spHlsl")) {
      editor.value = localStorage.getItem("spHlsl");
      if (mode === "hlsl") runHlsl();
    }
  } catch (e) {
    statusEl.textContent = e.message;
    if (s) throw e;
  }
}
function exportCode() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([code.textContent], { type: "text/plain" }),
  );
  a.download = "shader.glsl";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function element(tag, cls = "", text = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
}
function button(label, fn, cls = "") {
  let b = element("button", cls, label);
  b.onclick = fn;
  return b;
}
function select(arr, k, fn) {
  let e = element("select");
  arr.forEach((a) => e.append(element("option", "", a)));
  e.selectedIndex = k ?? 0;
  e.onchange = () => {
    checkpoint();
    fn(e.selectedIndex);
  };
  return e;
}
function input(v, fn, type = "number") {
  const e = element("input");
  e.type = type;
  e.step = "any";
  e.value = v;
  e.onfocus = checkpoint;
  e.oninput = () => {
    if (type === "number" && !Number.isFinite(e.valueAsNumber)) return;
    fn(type === "number" ? +e.value : e.value);
  };
  return e;
}
function title(n) {
  return variables.find((v) => v.key === n.type)?.name || n.name || n.type;
}
function compile() {
  refresh(nodes).catch((e) => (statusEl.textContent = e.message));
}
function add(type, x = 50, y = 40) {
  checkpoint();
  const n = makeNode(type, ++seq, x, y);
  nodes.push(n);
  render();
  return n;
}
function catalog(q = "") {
  items.replaceChildren();
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9а-я]/gi, "");
  const choices = Object.keys(defs).filter(
    (t) =>
      t !== "Output" &&
      clean(title({ type: t }) + " " + (groups[t] || "Property")).includes(
        clean(q),
      ),
  );
  for (const group of [
    "Property",
    "Texture",
    "Input",
    "UV",
    "Procedural",
    "Channel",
    "Artistic",
    "Math",
    "Matrix",
    "Logic",
    "Surface",
    "Utility",
  ]) {
    const keys = choices
      .filter((t) => (groups[t] || "Property") === group)
      .sort();
    if (!keys.length) continue;
    const cat = element("details");
    cat.open = !!q || group === "Texture";
    cat.append(element("summary", "", group + " · " + keys.length));
    if (group === "Surface")
      cat.append(
        element("small", "", "Preview approximations · no HDRP runtime"),
      );
    for (const k of keys)
      cat.append(
        button(title({ type: k }) + (stages.has(k) ? "  · F" : ""), () => {
          add(k, ...(spawn || []));
          menu.hidden = true;
          spawn = null;
        }),
      );
    items.append(cat);
  }
  if (clean("Sub Graph").includes(clean(q)) && q)
    items.append(
      button("Sub Graph · group selected", () => {
        group();
        menu.hidden = true;
      }),
    );
  if (clean("Property").includes(clean(q)) && q)
    items.append(
      button("Property · Blackboard", () => {
        board.open = true;
        menu.hidden = true;
      }),
    );
  if (!items.children.length) items.textContent = "No matching nodes";
}
function remove(n) {
  checkpoint();
  nodes = nodes.filter((a) => a !== n);
  nodes.forEach((a) => {
    for (let k in a.links) if (a.links[k] === n.id) delete a.links[k];
  });
  chosen.delete(n.id);
  selected = null;
  render();
}
function group() {
  const inner = nodes.filter((n) => chosen.has(n.id));
  if (inner.length < 2) {
    statusEl.textContent = "Check at least two node headers first";
    return;
  }
  checkpoint();
  const n = {
    id: ++seq,
    type: "Sub Graph",
    name: "Sub Graph " + seq,
    inner,
    ins: [],
    outs: [],
    links: {},
    channels: {},
    vals: [],
    x: Math.min(...inner.map((a) => a.x)),
    y: Math.min(...inner.map((a) => a.y)),
  };
  for (const a of inner) {
    ports(a).forEach((port, i) => {
      if (chosen.has(a.links[i])) return;
      let j = n.ins.length;
      n.ins.push({ id: a.id, i, name: title(a) + " · " + port });
      n.vals.push(a.vals[i]);
      if (a.links[i]) {
        n.links[j] = a.links[i];
        n.channels[j] = a.channels[i] || 0;
        delete a.links[i];
      }
    });
    const terminal = !inner.some((b) => Object.values(b.links).includes(a.id));
    outs(a).forEach((out, ch) => {
      const used = [];
      for (const b of nodes)
        if (!chosen.has(b.id))
          for (const i in b.links)
            if (b.links[i] === a.id && (b.channels[i] || 0) === ch)
              used.push([b, i]);
      if (!used.length && !terminal) return;
      for (const [b, i] of used) {
        b.links[i] = n.id;
        b.channels[i] = n.outs.length;
      }
      n.outs.push({ id: a.id, ch, name: title(a) + " · " + out });
    });
  }
  if (!n.outs.length) {
    undo();
    statusEl.textContent = "Cannot group a cycle";
    return;
  }
  nodes = nodes.filter((a) => !chosen.has(a.id)).concat(n);
  chosen.clear();
  selected = null;
  render();
}
function unpack(n) {
  checkpoint();
  const ids = new Set(n.inner.map((a) => a.id));
  const expanded = expand(nodes),
    dx = n.x - Math.min(...n.inner.map((a) => a.x)),
    dy = n.y - Math.min(...n.inner.map((a) => a.y));
  for (const a of nodes)
    for (const i in a.links)
      if (a.links[i] === n.id) {
        let o = n.outs[a.channels[i] || 0];
        a.links[i] = o.id;
        a.channels[i] = o.ch;
      }
  nodes = nodes
    .filter((a) => a !== n)
    .concat(
      expanded
        .filter((a) => ids.has(a.id))
        .map((a) => ({ ...a, x: a.x + dx, y: a.y + dy })),
    );
  render();
}
function duplicate(n) {
  checkpoint();
  const b = structuredClone(n),
    map = new Map();
  b.id = ++seq;
  b.x += 235;
  b.y += 35;
  for (const a of b.inner) {
    map.set(a.id, ++seq);
    a.id = seq;
  }
  for (const a of b.inner)
    for (const i in a.links) a.links[i] = map.get(a.links[i]);
  for (const p of [...b.ins, ...b.outs]) p.id = map.get(p.id);
  nodes.push(b);
  render();
}
function gradient(n, el) {
  const ramp = element("div", "ramp"),
    paint = () => {
      ramp.style.background =
        "linear-gradient(to right," +
        n.stops
          .slice()
          .sort((a, b) => a[0] - b[0])
          .map(
            ([x, col, a]) =>
              col +
              Math.round(a * 255)
                .toString(16)
                .padStart(2, "0") +
              " " +
              100 * x +
              "%",
          )
          .join(",") +
        ")";
    };
  paint();
  el.append(ramp);
  const addStop = (x) => {
    checkpoint();
    n.stops.push([x, "#ffb35a", 1]);
    n.stops.sort((a, b) => a[0] - b[0]);
    render();
  };
  ramp.onclick = (e) => addStop(e.offsetX / ramp.clientWidth);
  n.stops.forEach((s) => {
    const r = element("div", "stop"),
      change = (i, v) => {
        s[i] = v;
        paint();
        compile();
      };
    const x = input(s[0], (v) => change(0, +v), "range");
    x.min = 0;
    x.max = 1;
    x.step = 0.001;
    x.value = s[0];
    x.title = "Position";
    const alpha = input(s[2], (v) => change(2, Math.max(0, Math.min(1, v))));
    alpha.min = 0;
    alpha.max = 1;
    alpha.step = 0.05;
    alpha.title = "Alpha";
    r.append(
      input(s[1], (v) => change(1, v), "color"),
      x,
      alpha,
      button("−", () => {
        if (n.stops.length > 2) {
          checkpoint();
          n.stops = n.stops.filter((a) => a !== s);
          render();
        }
      }),
    );
    el.append(r);
  });
  el.append(button("+ Stop", () => addStop(0.5)));
}
function extras(n, el) {
  if (options[n.type])
    el.append(
      select(options[n.type], n.mode, (m) => {
        n.mode = m;
        compile();
      }),
    );
  if (n.type === "Sub Graph") {
    el.append(
      input(title(n), (v) => (n.name = v), "text"),
      button("Unpack", () => unpack(n)),
      button("Copy", () => duplicate(n)),
    );
  }
  if (groups[n.type] === "Surface")
    el.append(element("small", "", "Surface approximation"));
  if (n.type === "Custom Function") {
    let body = element("textarea");
    body.value = n.body;
    body.spellcheck = false;
    el.append(
      element("small", "", "float4 A, B · float2 UV · float Time"),
      body,
      button("Apply HLSL", () => {
        checkpoint();
        n.body = body.value;
        compile();
      }),
    );
    body.onchange = () => {
      checkpoint();
      n.body = body.value;
      compile();
    };
  }
  if (n.type === "Swizzle")
    el.append(
      input(
        n.swizzle || "bgra",
        (v) => {
          n.swizzle = v;
          compile();
        },
        "text",
      ),
    );
  if ((n.stops && !n.links[0]) || n.type === "Gradient") gradient(n, el);
  if (n.type === "Color") {
    const pick = input(
      "#" +
        n.vals
          .slice(0, 3)
          .map((v) =>
            Math.max(0, Math.min(255, Math.round(v * 255)))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
      (v) => {
        [1, 3, 5].forEach(
          (k, i) => (n.vals[i] = parseInt(v.slice(k, k + 2), 16) / 255),
        );
        compile();
      },
      "color",
    );
    pick.onchange = render;
    el.append(pick);
  }
  if (multi[n.type] && !n.links[ports(n).indexOf("Texture")]) {
    const f = element("input");
    f.type = "file";
    f.accept = "image/*";
    f.multiple = true;
    f.hidden = true;
    const cube = multi[n.type] === "cube";
    f.onchange = async () => {
      try {
        const list = Array.from(f.files).sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { numeric: true }),
        );
        if (!list.length) return;
        if (cube && list.length !== 6)
          throw Error("Select six square faces in name order");
        const images = await Promise.all(
          list.map(async (file) => {
            const url = await new Promise((ok, fail) => {
              const reader = new FileReader();
              reader.onload = () => ok(reader.result);
              reader.onerror = fail;
              reader.readAsDataURL(file);
            });
            const img = new Image();
            img.src = url;
            await img.decode();
            return img;
          }),
        );
        if (
          images.some(
            (a) =>
              a.width !== images[0].width ||
              a.height !== images[0].height ||
              (cube && a.width !== a.height),
          )
        )
          throw Error("All images must have matching dimensions");
        checkpoint();
        n.layers = images.map((a) => a.src);
        render();
      } catch (e) {
        statusEl.textContent = e.message;
      } finally {
        f.value = "";
      }
    };
    el.append(
      element(
        "small",
        "",
        cube ? "Name order  +X −X +Y −Y +Z −Z" : "Slices in filename order",
      ),
      f,
      button("Load images · " + (n.layers?.length || 0), () => f.click()),
    );
  } else if (textures.has(n.type) && !n.links[ports(n).indexOf("Texture")]) {
    const f = element("input");
    f.type = "file";
    f.accept = "image/*";
    f.hidden = true;
    f.onchange = () => {
      if (!f.files.length) return;
      let file = f.files[0],
        reader = new FileReader();
      reader.onload = async () => {
        try {
          let img = new Image();
          img.src = reader.result;
          await img.decode();
          checkpoint();
          n.image = img.src;
          n.file = file.name;
          render();
        } catch {
          statusEl.textContent = "Invalid image";
        }
      };
      reader.readAsDataURL(file);
    };
    el.append(
      f,
      button(n.file || "Load texture…", () => f.click()),
    );
    if (n.image)
      el.append(
        button("×", () => {
          checkpoint();
          delete n.image;
          delete n.file;
          render();
        }),
      );
  }
  if (textures.has(n.type) && !n.links[ports(n).indexOf("Sampler")])
    el.append(
      select(options["Sampler State"], n.filter, (i) => {
        n.filter = i;
        compile();
      }),
    );
}
function render() {
  g.querySelectorAll(".node").forEach((e) => e.remove());
  selected = null;
  for (const n of nodes) {
    const master = n.type === "Output",
      el = element("div", "node" + (master ? " masterStack" : "")),
      h = element("div", "head");
    el.id = "n" + n.id;
    const move = () => {
      el.style.left = n.x + "px";
      el.style.top = n.y + "px";
    };
    move();
    if (!master && n.type !== "Sub Graph") {
      const check = element("input");
      check.type = "checkbox";
      check.checked = chosen.has(n.id);
      check.title = "Select for Sub Graph";
      check.onchange = () =>
        check.checked ? chosen.add(n.id) : chosen.delete(n.id);
      h.append(check);
    }
    h.append(element("b", "", master ? "Vertex" : title(n)));
    if (!master) h.append(button("×", () => remove(n)));
    el.append(h);
    h.onpointerdown = (e) => {
      if (e.button !== 0 || e.target.closest("button,input")) return;
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      let x = e.clientX,
        y = e.clientY,
        ox = n.x,
        oy = n.y,
        start = true;
      h.onpointermove = (e) => {
        if (start) checkpoint();
        start = false;
        n.x = ox + (e.clientX - x) / graphCamera.z;
        n.y = oy + (e.clientY - y) / graphCamera.z;
        move();
        draw();
      };
      h.onpointerup =
        h.onpointercancel =
        h.onlostpointercapture =
          () => (h.onpointermove = null);
    };
    extras(n, el);
    ports(n).forEach((p, i) => {
      if (master && i === 3)
        el.append(element("div", "fragmentHead", "Fragment"));
      const r = element("div", "port"),
        b = button(
          "",
          () => {
            if (selected && selected.id !== n.id) {
              checkpoint();
              n.links[i] = selected.id;
              n.channels[i] = selected.ch;
              render();
            } else if (n.links[i]) {
              checkpoint();
              delete n.links[i];
              delete n.channels[i];
              render();
            }
          },
          "dot" + (n.links[i] ? " connected" : ""),
        );
      b.id = "i" + n.id + "_" + i;
      r.append(b, element("span", "", p));
      const name = p.split(" · ").at(-1);
      if (
        !n.links[i] &&
        ![
          "UV",
          "Normal",
          "Time",
          "Position",
          "Tangent",
          "View Dir",
          "Screen Position",
          "Texture",
          "Gradient",
          "Sampler",
          "Matrix",
        ].includes(name)
      ) {
        const val = n.vals[i],
          list = Array.isArray(val) ? val : [val];
        const fields = element("div", "fields");
        list.forEach((v, j) => {
          const a = input(v, (x) => {
            if (Array.isArray(val)) val[j] = x;
            else n.vals[i] = x;
            compile();
          });
          if (n.type === "Boolean") {
            a.type = "checkbox";
            a.checked = !!v;
            a.oninput = () => {
              n.vals[i] = +a.checked;
              compile();
            };
          }
          fields.append(a);
        });
        r.append(fields);
      }
      el.append(r);
    });
    if (n.type === "Slider" && !Object.keys(n.links).length) {
      let slide = input(
        n.vals[0],
        (v) => {
          n.vals[0] = +v;
          el.querySelector(".fields input").value = v;
          compile();
        },
        "range",
      );
      slide.min = n.vals[1];
      slide.max = n.vals[2];
      slide.step = 0.001;
      slide.value = n.vals[0];
      el.append(slide);
    }
    if (!master) {
      outs(n).forEach((out, ch) => {
        const r = element("div", "port out"),
          b = button(
            "",
            () => {
              g.querySelectorAll(".selected").forEach((e) =>
                e.classList.remove("selected"),
              );
              selected = { id: n.id, ch };
              b.classList.add("selected");
            },
            "dot",
          );
        b.id = "o" + n.id + "_" + ch;
        r.append(
          button(
            out,
            () => {
              n.preview = ch;
              compile();
            },
            "choose",
          ),
          b,
        );
        el.append(r);
      });
      const cv = element("canvas", "nodePreview");
      cv.width = cv.height = 80;
      cv.dataset.node = n.id;
      el.append(cv, element("div", "warning"));
    }
    world.append(el);
  }
  draw();
  compile();
}
function fit() {
  const l = Math.min(...nodes.map((n) => n.x)),
    t = Math.min(...nodes.map((n) => n.y));
  const w = Math.max(...nodes.map((n) => n.x + $("n" + n.id).offsetWidth)) - l,
    h = Math.max(...nodes.map((n) => n.y + $("n" + n.id).offsetHeight)) - t;
  let z = Math.max(
    0.2,
    Math.min(1.05, (g.clientWidth - 34) / w, (g.clientHeight - 85) / h),
  );
  Object.assign(graphCamera, {
    x: (g.clientWidth - w * z) / 2 - l * z,
    y: (g.clientHeight - h * z) / 2 - t * z - 5,
    z,
  });
  world.style.transform =
    "translate(" +
    graphCamera.x +
    "px," +
    graphCamera.y +
    "px) scale(" +
    z +
    ")";
  $("graphReset").textContent = Math.round(z * 100) + "%";
  draw();
}
$("fit").onclick = fit;
$("group").onclick = group;
function draw() {
  wires.innerHTML = "";
  let rect = world.getBoundingClientRect();
  for (let n of nodes)
    for (let i in n.links) {
      let a = document.getElementById(
          "o" + n.links[i] + "_" + (n.channels[i] || 0),
        ),
        b = document.getElementById(`i${n.id}_${i}`);
      if (!a || !b) continue;
      let r = a.getBoundingClientRect(),
        s = b.getBoundingClientRect(),
        x = (r.x + r.width / 2 - rect.x) / graphCamera.z,
        y = (r.y + r.height / 2 - rect.y) / graphCamera.z,
        X = (s.x + s.width / 2 - rect.x) / graphCamera.z,
        Y = (s.y + s.height / 2 - rect.y) / graphCamera.z;
      let p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute(
        "d",
        `M${x} ${y} C${x + 65} ${y},${X - 65} ${Y},${X} ${Y}`,
      );
      p.setAttribute("stroke", "#b7a5ff");
      p.setAttribute("stroke-width", "2");
      p.setAttribute("fill", "none");
      wires.append(p);
    }
}
Object.assign(window, {
  snapshot,
  save,
  load,
  exportCode,
  catalog,
  menu,
  undo,
  redo,
});
window.addEventListener("keydown", (e) => {
  if (e.target.closest("input,textarea") || mode !== "graph") return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
  }
});

const editor = document.getElementById("hlslEditor");
editor.value = `float4 shade(float2 uv, float time) {
    float v = 0.5 + 0.5 * sin(time + uv.x * 12.0);
    return float4(uv.x, uv.y, v, 1.0);
}`;
import { runShaderLab, initShaderLab, cancelShaderLab } from "./shaderlab.js";
function runHlsl() {
  runShaderLab(editor.value);
}
function setMode(m) {
  mode = m;
  $("playback").hidden = m === "hlsl";
  document.getElementById("graphFooter").hidden = m === "hlsl";
  document.getElementById("addNodeButton").hidden = m === "hlsl";
  document.getElementById("historyTools").hidden = m === "hlsl";
  g.hidden = m === "hlsl";
  document.getElementById("blackboard").hidden = m === "hlsl";
  document.getElementById("hlslPanel").hidden = m !== "hlsl";
  menu.hidden = true;
  preview.hidden = m === "hlsl";
  document.getElementById("shaderPreview").hidden = m !== "hlsl";
  document.getElementById("material").hidden = m !== "hlsl";
  if (m === "hlsl") runHlsl();
  else {
    cancelShaderLab();
    render();
    if (pendingFit) {
      fit();
      pendingFit = false;
    }
  }
}
initShaderLab(editor);
function downloadHlsl() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([editor.value], { type: "text/plain" }),
  );
  a.download = "shader.hlsl";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
Object.assign(window, { setMode, runHlsl, downloadHlsl });

let installEvent;
const installButton = document.getElementById("installApp");
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
  installButton.hidden = false;
});
installButton.onclick = async () => {
  if (installEvent) {
    await installEvent.prompt();
    installEvent = null;
    installButton.hidden = true;
  }
};
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker
    .register(new URL("sw.js", document.baseURI))
    .catch(console.error);

setupLibraries();
setupNavigation();

setupStudio();
try {
  setupRender();
} catch (e) {
  statusEl.textContent = "WebGL 2 unavailable · " + e.message;
}
const board = document.getElementById("blackboard"),
  list = document.getElementById("variableList");
function point(x, y) {
  const r = g.getBoundingClientRect();
  return [
    (x - r.left - graphCamera.x) / graphCamera.z,
    (y - r.top - graphCamera.y) / graphCamera.z,
  ];
}
function openNodes(x, y) {
  spawn = point(x, y);
  catalog();
  menu.hidden = false;
  menu.style.position = "fixed";
  menu.style.left =
    Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px";
  menu.style.top =
    Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 8)) + "px";
  const input = menu.querySelector("input");
  input.value = "";
  catalog();
  if (innerWidth > 700) input.focus();
}
g.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".node,.graphTools,.blackboard")) return;
  e.preventDefault();
  openNodes(e.clientX, e.clientY);
});
document.getElementById("addNodeButton").onclick = () => {
  if (!menu.hidden) {
    menu.hidden = true;
    return;
  }
  const r = g.getBoundingClientRect();
  openNodes(r.left + r.width / 2, r.top + 30);
  spawn = point(r.left + r.width / 2 - 109 * graphCamera.z, r.top + 45);
};
document.addEventListener("pointerdown", (e) => {
  if (!menu.contains(e.target) && !e.target.closest("#addNodeButton"))
    menu.hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu.hidden = true;
});
function syncVariables() {
  for (const k of Object.keys(defs))
    if (k.startsWith("Property_")) delete defs[k];
  for (const v of variables) {
    dims[v.key] = {
      Float: 1,
      Boolean: 1,
      Vector2: 2,
      Vector3: 3,
      Vector4: 4,
      Color: 4,
    }[v.type];
    const a = v.value.map((x) =>
      Number.isFinite(+x) ? (+x).toFixed(6) : "0.0",
    );
    defs[v.key] = [[], `vec4(${a.join(",")})`];
  }
  if (document.getElementById("variableList")) renderVariables();
}
function renderVariables() {
  const root = document.getElementById("variableList");
  root.replaceChildren();
  for (const v of variables) {
    const row = document.createElement("div");
    row.className = "variableRow";
    const name = document.createElement("input");
    name.value = v.name;
    name.onchange = () => {
      checkpoint();
      v.name = name.value || v.key;
      render();
    };
    const label = document.createElement("button");
    label.textContent = v.type + " ↗";
    label.draggable = true;
    label.ondragstart = (e) =>
      e.dataTransfer.setData("application/x-sp-property", v.key);
    label.onclick = () =>
      add(
        v.key,
        ...point(
          g.getBoundingClientRect().left + g.clientWidth / 2,
          g.getBoundingClientRect().top + 100,
        ),
      );
    const del = document.createElement("button");
    del.textContent = "×";
    del.onclick = () => {
      if (nodes.some((n) => n.inner?.some((a) => a.type === v.key))) {
        statusEl.textContent = "Unpack Sub Graph before deleting that property";
        return;
      }
      checkpoint();
      const ids = nodes.filter((n) => n.type === v.key).map((n) => n.id);
      nodes = nodes.filter((n) => n.type !== v.key);
      for (const n of nodes)
        for (const k in n.links)
          if (ids.includes(n.links[k])) delete n.links[k];
      variables = variables.filter((x) => x !== v);
      syncVariables();
      render();
    };
    row.append(name, label, del);
    const fields = document.createElement("div");
    fields.className = "variableFields";
    const count = {
      Float: 1,
      Boolean: 1,
      Vector2: 2,
      Vector3: 3,
      Vector4: 4,
      Color: 4,
    }[v.type];
    for (let i = 0; i < count; i++) {
      const input = document.createElement("input");
      input.type = v.type === "Boolean" ? "checkbox" : "number";
      input.step = "any";
      input.value = v.value[i];
      input.checked = !!v.value[i];
      input.onfocus = checkpoint;
      input.oninput = () => {
        const val = v.type === "Boolean" ? +input.checked : Number(input.value);
        v.value[i] = Number.isFinite(val) ? val : 0;
        if (count === 1) v.value.fill(v.value[0]);
        defs[v.key][1] =
          `vec4(${v.value.map((x) => Number(x).toFixed(6)).join(",")})`;
        compile();
      };
      fields.append(input);
    }
    row.append(fields);
    root.append(row);
  }
}
document.getElementById("newVariable").onclick = () => {
  checkpoint();
  const type = document.getElementById("variableType").value;
  variables.push({
    key: "Property_" + ++variableSeq,
    name: "Property " + variableSeq,
    type,
    value: type === "Color" ? [1, 1, 1, 1] : [0, 0, 0, 0],
  });
  syncVariables();
};
g.addEventListener("dragover", (e) => e.preventDefault());
g.addEventListener("drop", (e) => {
  const key = e.dataTransfer.getData("application/x-sp-property");
  if (variables.some((v) => v.key === key)) {
    e.preventDefault();
    add(key, ...point(e.clientX, e.clientY));
  }
});
syncVariables();

const noise = makeNode("Voronoi", ++seq, 0, 0),
  ramp = makeNode("Sample Gradient", ++seq, 280, 10),
  end = makeNode("Output", ++seq, 560, 85);
ramp.links[1] = noise.id;
end.links[3] = ramp.id;
end.links[4] = ramp.id;
end.channels[4] = 4;
nodes = [noise, ramp, end];
render();
fit();
window.addEventListener("resize", draw);
