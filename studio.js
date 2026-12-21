import {objects} from "./objects.js";
import { litGraph } from "./lit.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { compiled3D, renderModel, monitor } from "./render.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { EditorView, basicSetup } from "codemirror";
import { StreamLanguage } from "@codemirror/language";
import { cpp } from "@codemirror/legacy-modes/mode/clike";
export function setupStudio() {
  const $ = (id) => document.getElementById(id),
    editor = $("hlslEditor");
  const bar = document.createElement("div");
  bar.className = "studioBar";
  bar.innerHTML =
    '<button id="open3d">3D Studio</button><button id="openProfiler">Profiler</button><button id="capturePNG">PNG</button><button id="captureVideo">Record</button><button id="projectExport">Project export</button><input id="projectImport" type="file" accept=".json" hidden><button id="projectLoad">Project import</button>';
  $("topBar").append(bar);
  for(const [id,buttons] of Object.entries({files:["projectExport","projectImport","projectLoad"],tools:["open3d","openProfiler"],exports:["capturePNG","captureVideo"]})){
    for(const key of buttons)$(id).querySelector("div").append($(key));
  }
  bar.remove();
  const host = document.createElement("div");
  host.id = "codeMirrorHost";
  editor.after(host);
  editor.style.display = "none";
  let syncing = false;
  const view = new EditorView({
    doc: editor.value,
    extensions: [
      basicSetup,
      StreamLanguage.define(cpp),
      EditorView.theme(
        {
          "&": { height: "100%", backgroundColor: "#171920", color: "#ddd" },
          ".cm-scroller": { overflow: "auto" },
          ".cm-gutters": { backgroundColor: "#22252e", color: "#aaa" },
        },
        { dark: true },
      ),
      EditorView.updateListener.of((u) => {
        if (u.docChanged && !syncing) {
          editor.value = u.state.doc.toString();
          editor.dispatchEvent(new Event("input"));
        }
      }),
    ],
    parent: host,
  });
  let old = editor.value;
  setInterval(() => {
    if (editor.value !== old) {
      old = editor.value;
      if (view.state.doc.toString() !== old) {
        syncing = true;
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: old },
        });
        syncing = false;
      }
    }
  }, 200);
  const dialog = document.createElement("section");
  dialog.id = "studioDialog";
  dialog.hidden = true;
  dialog.innerHTML =
    '<div class="studioBar"><b>3D Studio</b><button id="enlarge">⛶</button><select id="meshType"><option>Sphere</option><option>Cube</option><option>Torus</option><option>Cylinder</option><option>Plane</option></select><button id="modelButton">Main…</button><input id="modelFile" type="file" accept=".fbx,.glb,.gltf,.obj" hidden><button id="studioPNG">PNG</button><button id="close3d" aria-label="Close">×</button></div><div id="threeHost"></div><small id="studioStatus"></small><details><summary>Surface</summary><select id="shading"><option>Graph · unlit</option><option>Graph · Lit</option></select><div class="studioBar"><label>Roughness <input id="roughness" type="range" min="0" max="1" step=".01" value=".45"></label><label>Metalness <input id="metalness" type="range" min="0" max="1" step=".01" value="0"></label><label>Light <input id="lightPower" type="range" min="0" max="8" step=".1" value="3"></label></div></details>';
  document.body.append(dialog);
  let stage, renderer, scene, camera, controls, mesh, mat, tex, light, appliedMaterial;
  function active() {
    return $("shaderPreview").hidden ? $("preview") : $("shaderPreview");
  }
  function geometry(name) {
    return {
      Sphere: () => new THREE.SphereGeometry(1, 64, 32),
      Cube: () => new THREE.BoxGeometry(1.6, 1.6, 1.6, 32, 32, 32),
      Torus: () => new THREE.TorusGeometry(0.8, 0.32, 32, 64),
      Cylinder: () => new THREE.CylinderGeometry(0.8, 0.8, 1.7, 48, 32),
      Plane: () => new THREE.PlaneGeometry(2, 2, 80, 80),
    }[name]();
  }
  function replace(obj) {
    mesh=obj;
    appliedMaterial=null;
  }
  function init() {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    monitor(renderer);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    $("threeHost").append(renderer.domElement);
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x151720);
    camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
    camera.position.set(1.9, 1.1, 3.35);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444466, 2));
    light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 4, 5);
    scene.add(light);
    tex = new THREE.CanvasTexture(active());
    tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.45,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.001,
    });
    const unlit = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide,
      transparent: true,
      alphaTest: 0.001,
    });
    stage=objects(scene,camera,renderer,controls,replace,loadModel,geometry);stage.primitive("Sphere",false);
    let w0, h0, previousPanel, previousGraph, lit;
    renderer.setAnimationLoop(() => {
      if (dialog.hidden) return;
      const h = $("threeHost"),
        w = h.clientWidth,
        ht = h.clientHeight;
      if (!w || !ht) return;
      if (w !== w0 || ht !== h0) {
        w0 = w;
        h0 = ht;
        renderer.setSize(w, ht, false);
        camera.aspect = w / ht;
        camera.updateProjectionMatrix();
      }
      const standard = $("shading").selectedIndex === 1;
      const base = $("shaderPreview").hidden ? compiled3D() : null;
      if (base !== previousGraph) {
        previousGraph = base;
        lit = null;
      }
      if (previousPanel !== $("shaderPreview").hidden) {
        previousPanel = $("shaderPreview").hidden;
        $("shading").options[1].label = $("shaderPreview").hidden ? "Graph · Lit" : "Standard · UV preview";
        $("shading").options[0].label = $("shaderPreview").hidden ? "Graph · unlit" : "Unlit · UV preview";
      }
      const graph = $("effect").selectedIndex ? null : standard && base ? (lit ??= litGraph(base)) : base;
      if (graph && standard)
        graph.uniforms.spSurface.value.set(mat.roughness, mat.metalness, light.intensity);
      const next = $("effect").selectedIndex ? stage.bh : graph || (standard ? mat : unlit);
      if (next !== appliedMaterial) {
        mesh.traverse((o) => {
          if (o.isMesh) o.material = next;
        });
        appliedMaterial = next;
      }
      if (graph) {
        graph.transparent = true;
        graph.blending = THREE.NormalBlending;
      } else if(next!==stage.bh) {
        tex.image = active();
        tex.needsUpdate = true;
      }
      controls.update();
      try {
        stage.prepare(graph);
        renderModel(renderer, scene, camera, graph);
      } catch (e) {
        $("studioStatus").textContent = e.message;
      } finally {
        if(graph){graph.transparent=false;graph.uniforms.spBackdrop.value=null;graph.uniforms.spHasScene.value=0;}
      }
    });
  }
  $("open3d").onclick = () => {
    dialog.hidden = !dialog.hidden;
    try {
      if (!renderer) init();
    } catch (e) {
      $("studioStatus").textContent = e.message;
    }
  };
  $("enlarge").onclick = () => dialog.classList.toggle("big");
  $("close3d").onclick = () => (dialog.hidden = true);
  $("meshType").onchange = () => {
    if (renderer) {
      stage.primitive($("meshType").value,false);
      $("studioStatus").textContent = "";
    }
  };
  $("roughness").oninput = (e) => {
    if (mat) mat.roughness = +e.target.value;
  };
  $("metalness").oninput = (e) => {
    if (mat) mat.metalness = +e.target.value;
  };
  $("lightPower").oninput = (e) => {
    if (light) light.intensity = +e.target.value;
  };
  $("modelButton").onclick = () => $("modelFile").click();
  $("modelFile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f || !renderer) return;
    e.target.value = "";
    await loadModel(f,false);
  };
  async function loadModel(f,back){
    try {
      let obj;
      const lower = f.name.toLowerCase(),
        manager = new THREE.LoadingManager();
      manager.setURLModifier((u) => {
        if (!/^(blob:|data:)/.test(u))
          throw Error("Embed model resources or use GLB");
        return u;
      });
      if (lower.endsWith(".obj"))
        obj = new OBJLoader(manager).parse(await f.text());
      else if (lower.endsWith(".fbx"))
        obj = new FBXLoader(manager).parse(await f.arrayBuffer(), "");
      else
        obj = (
          await new GLTFLoader(manager).parseAsync(await f.arrayBuffer(), "")
        ).scene;
      let count = 0,
        missing = false;
      const box = new THREE.Box3();
      obj.updateMatrixWorld(true);
      obj.traverse((o) => {
        if (!o.isMesh) return;
        const g = o.geometry;
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) missing = true;
        g.computeBoundingBox();
        box.union(g.boundingBox.clone().applyMatrix4(o.matrixWorld));
        count += Math.floor(
          (g.index?.count || g.attributes.position.count) / 3,
        );
      });
      const size = box.getSize(new THREE.Vector3()),
        center = box.getCenter(new THREE.Vector3()),
        scale = 2 / Math.max(size.x, size.y, size.z);
      if (!count || !Number.isFinite(scale)) throw Error("No visible mesh");
      const root = new THREE.Group();
      root.add(obj);
      root.scale.setScalar(scale);
      root.position.copy(center).multiplyScalar(-scale);
      stage.add(root,f.name,back);
      $("studioStatus").textContent =
        f.name +
        " · " +
        count +
        " triangles" +
        (missing ? " · UV missing" : "");
    } catch (err) {
      $("studioStatus").textContent = String(err);
    }
  };
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function png(c) {
    c.toBlob((b) => b && download(b, "shader.png"));
  }
  $("studioPNG").onclick = () => renderer && png(renderer.domElement);
  $("capturePNG").onclick = () => png(active());
  let rec;
  $("captureVideo").onclick = () => {
    if (rec?.state === "recording") {
      $("captureVideo").classList.remove("running");
      rec.stop();
      return;
    }
    try {
      rec = new MediaRecorder(active().captureStream(30));
      let chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        download(new Blob(chunks, { type: rec.mimeType }), "shader.webm");
        $("captureVideo").textContent = "Record";
      };
      rec.start();
      $("captureVideo").classList.add("running");
      $("captureVideo").textContent = "Stop recording";
    } catch (e) {
      $("status").textContent = String(e);
    }
  };
  const prof = document.createElement("dialog");
  prof.innerHTML =
    '<div class="studioBar"><b>Shader Profiler</b><button id="refreshProfiler">Refresh</button><button id="closeProfiler" aria-label="Close">×</button></div><pre id="profilerText"></pre>';
  document.body.append(prof);
  function profile() {
    const s = $("code").textContent.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    const count = (r) => (s.match(r) || []).length;
    $("profilerText").textContent = [
      "Static source estimates (not GPU instruction counts)",
      "Arithmetic operators: " + count(/[+*\/-]/g),
      "Texture call sites: " + count(/\b(?:texture\w*|texelFetch)\s*\(/g),
      "Loop sites: " + count(/\b(?:for|while)\s*\(/g),
      "Branch sites: " + count(/\bif\s*\(/g),
      "Transcendental calls: " + count(/\b(?:sin|cos|pow|exp|log|sqrt)\s*\(/g),
      "GPU timing: see live measurement below",
    ].join("\n");
  }
  $("openProfiler").onclick = () => {
    profile();
    prof.showModal();
  };
  $("closeProfiler").onclick = () => prof.close();
  $("refreshProfiler").onclick = profile;
  const gpu = document.createElement("div");
  gpu.id = "gpuReadout";
  prof.append(gpu);
  setInterval(() => {
    gpu.textContent =
      window.spGPUTime == null
        ? "GPU timer unavailable or awaiting samples"
        : `GPU draw: ${window.spGPUTime.toFixed(3)} ms (latest sample)`;
  }, 300);

  const check = document.createElement("button"),
    report = document.createElement("pre"),
    getReport = document.createElement("button");
  check.id = "checkNodes";
  check.textContent = "Check nodes";
  report.id = "testReport";
  getReport.textContent = "Save JSON";
  getReport.hidden = true;
  prof.append(check, getReport, report);
  check.onclick = async () => {
    check.disabled = true;
    getReport.hidden = true;
    report.textContent = "Preparing WebGL tests…";
    try {
      const { audit } = await import("./audit.js");
      const result = await audit((i, count) => {
        if (!prof.open) throw Error("Cancelled");
        report.textContent = "Checking " + i + " / " + count + " node types…";
      });
      const { checks, failures } = result;
      report.textContent =
        checks.length +
        " passed · " +
        failures.length +
        " failed\nWebGL compile, draw and selected pixel tests\n" +
        failures.map((a) => a.join("  ")).join("\n");
      getReport.hidden = false;
      getReport.onclick = () =>
        download(
          new Blob([JSON.stringify(result, null, 2)], {
            type: "application/json",
          }),
          "shaderpocket-audit.json",
        );
    } catch (e) {
      report.textContent = String(e);
    } finally {
      check.disabled = false;
    }
  };
  $("projectExport").onclick = () => {
    download(
      new Blob(
        [JSON.stringify({ graph: window.snapshot(), hlsl: editor.value })],
        { type: "application/json" },
      ),
      "shaderpocket.json",
    );
  };
  $("projectLoad").onclick = () => $("projectImport").click();
  $("projectImport").onchange = async (e) => {
    try {
      const p = JSON.parse(await e.target.files[0].text());
      if (typeof p.graph !== "string" || typeof p.hlsl !== "string")
        throw Error("Invalid project");
      window.load(p.graph);
      editor.value = p.hlsl;
      editor.dispatchEvent(new Event("input"));
      if (!$("shaderPreview").hidden) window.runHlsl();
    } catch (err) {
      $("status").textContent = String(err);
    }
  };
}
export function gpuDraw(gl, draw) {
  let s = timers.get(gl);
  if (!s) {
    const ext =
      gl.getExtension("EXT_disjoint_timer_query_webgl2") ||
      gl.getExtension("EXT_disjoint_timer_query");
    s = { ext, web2: typeof gl.createQuery === "function", q: null, n: 0 };
    timers.set(gl, s);
  }
  const e = s.ext;
  if (!e) {
    draw();
    return;
  }
  if (s.q) {
    const ready = s.web2
      ? gl.getQueryParameter(s.q, gl.QUERY_RESULT_AVAILABLE)
      : e.getQueryObjectEXT(s.q, e.QUERY_RESULT_AVAILABLE_EXT);
    if (ready) {
      if (!gl.getParameter(e.GPU_DISJOINT_EXT))
        window.spGPUTime =
          (s.web2
            ? gl.getQueryParameter(s.q, gl.QUERY_RESULT)
            : e.getQueryObjectEXT(s.q, e.QUERY_RESULT_EXT)) / 1e6;
      s.web2 ? gl.deleteQuery(s.q) : e.deleteQueryEXT(s.q);
      s.q = null;
    }
  }
  if (!s.q && ++s.n % 30 === 0) {
    s.q = s.web2 ? gl.createQuery() : e.createQueryEXT();
    s.web2
      ? gl.beginQuery(e.TIME_ELAPSED_EXT, s.q)
      : e.beginQueryEXT(e.TIME_ELAPSED_EXT, s.q);
    draw();
    s.web2
      ? gl.endQuery(e.TIME_ELAPSED_EXT)
      : e.endQueryEXT(e.TIME_ELAPSED_EXT);
  } else draw();
}
const timers = new WeakMap();
