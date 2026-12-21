import {
  defs,
  dims,
  options,
  stages,
  helpers,
  matrices,
  textures,
  multi,
  ports,
  outs,
} from "./catalog.js";
const operators = [
  "B",
  "A*B",
  "1.-(1.-A)*(1.-B)",
  "mix(2.*A*B,1.-2.*(1.-A)*(1.-B),step(.5,A))",
  "mix(2.*A*B,1.-2.*(1.-A)*(1.-B),step(.5,B))",
  "min(A,B)",
  "max(A,B)",
  "A+B",
  "A-B",
  "abs(A-B)",
  "A+B-2.*A*B",
  "A/max(B,1.e-6)",
  "1.-(1.-A)/max(B,1.e-6)",
  "A/max(1.-B,1.e-6)",
  "A+B-1.",
  "A+2.*B-1.",
  "1.-abs(1.-A-B)",
  "mix(min(A,2.*B),max(A,2.*B-1.),step(.5,B))",
  "step(1.,A+B)",
];
operators.splice(
  17,
  0,
  "mix(A-(1.-2.*B)*A*(1.-A),A+(2.*B-1.)*(sqrt(max(A,0.))-A),step(.5,B))",
);
const custom = new Map();
export async function hlsl(body) {
  if (custom.has(body)) return;
  const src =
    "float4 func(float4 A:TEXCOORD0,float4 B:TEXCOORD1,float2 UV:TEXCOORD2,float Time:TEXCOORD3):SV_Target {\n" +
    body +
    "\n}";
  const result = await new Promise((ok, fail) => {
    const w = new Worker(new URL("./compiler-worker.js", import.meta.url), {
      type: "module",
    });
    const timer = setTimeout(() => end(fail, "Compiler timed out"), 30000);
    function end(cb, m) {
      clearTimeout(timer);
      w.terminate();
      cb(m);
    }
    w.onmessage = (e) =>
      e.data.error ? end(fail, Error(e.data.error)) : end(ok, e.data.stages[0]);
    w.onerror = (e) => end(fail, Error(e.message));
    w.postMessage({ source: src, fragment: "func" });
  });
  const head = result
    .split("void main()")[0]
    .replace(/^#version.*|^precision .*|^in .*|^layout.*$/gm, "")
    .trim();
  if (!head.includes("_func(") || /\buniform\b/.test(head))
    throw Error("Use a float4 return value and the parameters A, B, UV, Time");
  custom.set(body, head);
}
export function expand(nodes) {
  const flat = nodes.map((n) => ({
    ...n,
    links: { ...n.links },
    channels: { ...n.channels },
    vals: [...n.vals],
  }));
  for (const n of flat.filter((a) => a.type === "Sub Graph")) {
    const inside = n.inner.map((a) => ({
      ...a,
      links: { ...a.links },
      channels: { ...a.channels },
      vals: [...a.vals],
    }));
    n.ins.forEach(({ id, i }, j) => {
      const a = inside.find((b) => b.id === id);
      a.links[i] = n.links[j];
      a.channels[i] = n.channels[j];
      a.vals[i] = n.vals[j];
    });
    flat.push(...inside);
  }
  for (const a of flat)
    for (const i in a.links) {
      const sub = flat.find(
        (n) => n.type === "Sub Graph" && n.id === a.links[i],
      );
      if (sub) {
        const o = sub.outs[a.channels[i] || 0];
        a.links[i] = o.id;
        a.channels[i] = o.ch;
      }
    }
  return flat;
}
const num = (x) => {
  if (!Number.isFinite(+x)) throw Error("Invalid number");
  return Math.abs(+x) > 1e8 || (Math.abs(+x) < 1e-6 && +x !== 0)
    ? Number(x).toExponential(8)
    : Number(x).toFixed(8);
};
const xyzw = "xyzw";
function pack(s, d) {
  return d === 1
    ? "vec4(" + s + ")"
    : d === 4
      ? s
      : "vec4(" + s + ",".concat(d === 2 ? "0.,0.)" : "0.)");
}
function literal(v) {
  let a = Array.isArray(v) ? v : [v];
  return {
    s: pack(
      "vec" +
        (a.length === 1 ? 4 : a.length) +
        "(" +
        a.map(num).join(",") +
        ")",
      a.length === 1 ? 4 : a.length,
    ),
    d: a.length,
  };
}
function ramp(n, t) {
  const stops = n.stops.slice().sort((a, b) => a[0] - b[0]);
  let expr;
  stops.forEach(([x, col, a], i) => {
    const v = literal(
      [1, 3, 5].map((j) => parseInt(col.slice(j, j + 2), 16) / 255).concat(a),
    ).s;
    if (i === 0) expr = v;
    else {
      let prev = stops[i - 1][0];
      const w =
        n.mode === 1 || x === prev
          ? "step(" + num(x) + "," + t + ")"
          : "clamp((" + t + "-" + num(prev) + ")/" + num(x - prev) + ",0.,1.)";
      expr = "mix(" + expr + "," + v + "," + w + ")";
    }
  });
  return expr;
}
const common = `precision highp float;
precision highp int;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix,modelViewMatrix;
uniform vec3 cameraPosition;
uniform vec2 spSize,spPlanes;
uniform float t,dt,sdt;
uniform highp sampler2D spBackdrop;
uniform float spHasScene;
vec4 spRead(vec2 q){q=clamp(q,0.,1.);if(spHasScene>.5){vec3 x=textureLod(spBackdrop,q,0.).rgb;return vec4(mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x)),1.);}return vec4(mix(vec3(.09,.12,.19),vec3(.36,.58,.74),mod(dot(floor(q*12.),vec2(1.)),2.)),1.);}
vec3 spP,spN,spT,spEye,spCamera;
vec4 spColor,spScreen;
vec2 spUV,spUV1,spUV2,spUV3;
float spID,spInstance,spHand;
`;
const shared = ` vec3 vP,vN,vT; @ vec4 vColor; @ vec2 vUV,vUV1,vUV2,vUV3; flat @ float vID,vInstance,vHand;`;
const vs = `in vec3 position,normal;
in vec4 color,tangent;
in vec2 uv,uv1,uv2,uv3;
void main(){
 spP=position;spN=normal;spT=tangent.xyz;spHand=tangent.w;spUV=uv;spUV1=uv1;spUV2=uv2;spUV3=uv3;spColor=color;spID=float(gl_VertexID);spInstance=float(gl_InstanceID);
 spCamera=cameraPosition;spEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 vec4 clip=modelViewMatrix*vec4(position,1.);clip=projectionMatrix*clip;spScreen=vec4(clip.xy/clip.w*.5+.5,0.,1.);
`;
const fs = `out vec4 outColor;
void main(){
 spP=vP;spN=safeN(vN);spT=safeN(vT);spHand=vHand;spUV=vUV;spUV1=vUV1;spUV2=vUV2;spUV3=vUV3;spColor=vColor;spID=vID;spInstance=vInstance;
 spCamera=cameraPosition;spEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 spScreen=vec4(gl_FragCoord.xy/spSize,gl_FragCoord.z,1.);
`;
function sample(type, tex, ch) {
  const src = "texture(" + tex + ",A.xy)";
  const fetch = (u) => "textureLod(" + tex + "," + u + ",0.)";
  const dx = "vec2(1.,0.)/vec2(textureSize(" + tex + ",0))",
    dy = "vec2(0.,1.)/vec2(textureSize(" + tex + ",0))";
  const view = "(C.xy/max(abs(C.z),.05))";
  switch (type) {
    case "Texture 2D Asset":
      return "texture(" + tex + ",spUV)";
    case "Texture Size":
      return (
        "vec4(" +
        (ch > 1 ? "1./" : "") +
        "float(textureSize(" +
        tex +
        ",0)." +
        (ch % 2 ? "y" : "x") +
        "))"
      );
    case "Sample Texture 2D LOD":
      return "textureLod(" + tex + ",A.xy,B.x)";
    case "Calculate Level Of Detail Texture 2D":
      return (
        "vec4(max(0.,log2(max(length(dFdx(A.xy)*vec2(textureSize(" +
        tex +
        ",0))),length(dFdy(A.xy)*vec2(textureSize(" +
        tex +
        ",0)))))))"
      );
    case "Gather Texture 2D":
      return (
        "vec4(" +
        ["0,1", "1,1", "1,0", "0,0"]
          .map(
            (x) =>
              "texelFetch(" +
              tex +
              ",clamp(ivec2(floor(A.xy*vec2(textureSize(" +
              tex +
              ",0))-.5))+ivec2(" +
              x +
              "),ivec2(0),textureSize(" +
              tex +
              ",0)-1),0)." +
              xyzw[ch],
          )
          .join(",") +
        ")"
      );
    case "Triplanar":
      return "tri(" + tex + ",A.xyz,B.xyz,C.x,D.x)";
    case "Normal From Texture":
      return (
        "vec4(safeN(vec3((" +
        src +
        ".r-" +
        fetch("A.xy+B.x*" + dx) +
        ".r)*C.x,(" +
        src +
        ".r-" +
        fetch("A.xy+B.x*" + dy) +
        ".r)*C.x,1.)),0.)"
      );
    case "Parallax Mapping":
      return "vec4(A.xy+(" + src + ".g-.5)*B.x*" + view + ",0.,0.)";
    case "Parallax Occlusion Mapping":
      return ch
        ? "vec4(pom(" + tex + ",A.xy,B.x,C.xyz,D.x).z)"
        : "vec4(pom(" + tex + ",A.xy,B.x,C.xyz,D.x).xy,0.,0.)";
    default:
      return src;
  }
}
const texFns = `
vec4 tri(highp sampler2D tex,vec3 p,vec3 n,float tile,float blend){
 vec3 w=pow(abs(n),vec3(max(.001,blend)));w/=max(dot(w,vec3(1)),1.e-7);
 return texture(tex,p.zy*tile)*w.x+texture(tex,p.xz*tile)*w.y+texture(tex,p.xy*tile)*w.z;
}
vec3 pom(highp sampler2D tex,vec2 uv,float amp,vec3 v,float steps){
 float z=0.,dz=1./clamp(floor(steps),1.,64.);vec2 offset=amp*v.xy/max(abs(v.z),.05);
 for(int i=0;i<64;i++){if(z>=1.-textureLod(tex,uv,0.).g)break;uv-=offset*dz;z+=dz;}
 return vec3(uv,z);
}`;
function prune(src, main) {
  const map = new Map();
  for (const m of src.matchAll(
    /(?:float|vec[234]) (\w+)\([^{}]*?\)\s*\{[^]*?\n?\}(?=\s*(?:(?:vec[234]|float) \w+\(|$))/g,
  ))
    map.set(m[1], m[0]);
  let kept = "";
  function use(code) {
    for (const [name, fn] of map)
      if (code.includes(name + "(")) {
        map.delete(name);
        use(fn);
        kept += fn + "\n";
      }
  }
  use(main);
  return kept;
}
export function generate(graph, target, channel = 0) {
  const nodes = expand(graph),
    by = new Map(nodes.map((n) => [n.id, n])),
    root = by.get(target.id),
    master = root.type === "Output",
    images = {};
  function stage(vertex) {
    let lines = [],
      funcs = new Map(),
      stack = new Set(),
      cache = new Map(),
      samplers = new Set();
    function visit(n, ch = 0) {
      if (!n) throw Error("Broken connection");
      if (n.type === "Sub Graph") {
        const o = n.outs[ch];
        return visit(by.get(o.id), o.ch);
      }
      const key = "n" + n.id + "c" + ch;
      if (cache.has(key)) return cache.get(key);
      if (stack.has(key)) throw Error("Cycle at " + n.type);
      stack.add(key);
      const type = n.type,
        m = n.mode || 0,
        choice = options[type]?.[m];
      if (vertex && stages.has(type))
        throw Error(type + " requires the Fragment stage");
      let expr = defs[type][1];
      const get = (i) => by.get(n.links[i]);
      const args = ports(n).map((name, i) => {
        if (get(i)) {
          const result = visit(get(i), n.channels?.[i] || 0);
          if (name === "Texture" || name === "Sampler" || name === "Gradient")
            return literal(0);
          return result;
        }
        const builtin = {
          UV: ["vec4(spUV,0.,0.)", 2],
          Position: ["vec4(spP,0.)", 3],
          Normal: ["vec4(spN,0.)", 3],
          "View Dir": ["vec4(safeN(spEye-spP),0.)", 3],
          Time: [type === "Custom Function" ? "vec4(t)" : "vec4(spUV.x)", 1],
          "Screen Position": ["spScreen", 4],
        }[name];
        if (builtin) return { s: builtin[0], d: builtin[1] };
        return literal(n.vals[i] ?? 0.5);
      });
      let d =
        dims[type] || Math.min(...args.map((a) => a.d).filter((x) => x > 1), 4);
      if (!dims[type] && !args.some((a) => a.d > 1)) d = 1;
      let mat = false;
      const dim =
        Math.min(...args.map((a) => a.d).filter((x) => x > 1), 5) % 5 || 1;
      const mask = xyzw.slice(0, dim),
        v = args.map((a) => a.s);
      if (type.startsWith("Property_")) d = dims[type] || 1;
      if (type === "UV" || type === "UVCombine")
        expr = expr.replace("spUV", m ? "spUV" + m : "spUV");
      if (type === "Dielectric Specular" && m)
        expr =
          m === 5
            ? "vec4(((B.x-1.)/(B.x+1.))*((B.x-1.)/(B.x+1.)))"
            : literal([0, 0.03, 0.02, 0.018, 0.04][m]).s;
      if (type === "Metal Reflectance")
        expr = literal(
          [
            [0.56, 0.57, 0.58],
            [0.972, 0.96, 0.915],
            [0.913, 0.921, 0.925],
            [1, 0.766, 0.336],
            [0.955, 0.637, 0.538],
            [0.55, 0.556, 0.554],
            [0.66, 0.609, 0.526],
            [0.542, 0.497, 0.449],
            [0.662, 0.655, 0.634],
            [0.672, 0.637, 0.585],
          ][m],
        ).s;
      if (type === "Keyword") expr = m ? "A" : "B";
      if (type === "Normal Blend" && m)
        expr =
          "vec4(safeN((A.xyz+vec3(0.,0.,1.))*dot(A.xyz+vec3(0.,0.,1.),B.xyz*vec3(-1.,-1.,1.))/max(A.z+1.,.00001)-B.xyz*vec3(-1.,-1.,1.)),0.)";
      if (type === "Invert Colors" && m)
        expr =
          "mix(A,1.-A,vec4(" +
          [..."RGBA"].map((k) => (choice.includes(k) ? "1." : "0.")).join(",") +
          "))";
      if (type === "Log" && m) expr = m === 1 ? "log2(A)" : "log(A)/log(10.)";
      if (type === "Exponential" && m) expr = "exp2(A)";
      if (type === "Fresnel Equation" && m) {
        const c = "abs(dot(safeN(A.xyz),safeN(B.xyz)))",
          k = "(C.x*C.x+E.x*E.x)",
          b = "2.*C.x*" + c;
        expr =
          m === 1
            ? "vec4(D.x+(1.-D.x)*pow(max(1.-" + c + ",0.),5.))"
            : "vec4(.5*((" +
              k +
              "-" +
              b +
              "+" +
              c +
              "*" +
              c +
              ")/(" +
              k +
              "+" +
              b +
              "+" +
              c +
              "*" +
              c +
              ")+(" +
              k +
              "*" +
              c +
              "*" +
              c +
              "-" +
              b +
              "+1.)/(" +
              k +
              "*" +
              c +
              "*" +
              c +
              "+" +
              b +
              "+1.)))";
      }
      if (type === "Constant")
        expr = literal(
          [Math.PI, 2 * Math.PI, (1 + Math.sqrt(5)) / 2, Math.E, Math.SQRT2][m],
        ).s;
      if (type === "Time")
        expr = [
          "vec4(t)",
          "vec4(sin(t))",
          "vec4(cos(t))",
          "vec4(dt)",
          "vec4(sdt)",
        ][ch];
      if (type === "Screen" && ch) expr = "vec4(spSize.y)";
      if (type === "Object" && ch)
        expr =
          "vec4(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz),0.)";
      if (type === "Camera" && ch) {
        expr = [
          "",
          "vec4(-transpose(mat3(viewMatrix))[2],0.)",
          "vec4(spPlanes.x)",
          "vec4(spPlanes.y)",
        ][ch];
        d = ch === 1 ? 3 : 1;
      }
      if (type === "Voronoi" && ch) expr = expr.replace(").x", ").y");
      if (type === "Split") {
        expr = "vec4(A." + xyzw[ch] + ")";
        if (ch >= args[0].d) expr = "vec4(0.)";
      }
      if (type === "Combine") d = 4 - ch;
      if (type === "Append") {
        d = Math.min(4, args[0].d + args[1].d);
        expr =
          args[0].d === 4
            ? "A"
            : pack(
                "vec" +
                  d +
                  "(A." +
                  xyzw.slice(0, args[0].d) +
                  ",B." +
                  xyzw.slice(0, d - args[0].d) +
                  ")",
                d,
              );
      }
      if (type === "Swizzle") {
        const pat = n.swizzle || "bgra";
        if (!/^(?:[rgba]{1,4}|[xyzw]{1,4})$/.test(pat))
          throw Error("Swizzle expects 1–4 channels");
        d = pat.length;
        expr = pack("A." + pat, d);
      }
      if (["Flip", "Channel Mask"].includes(type))
        expr =
          "A*vec4(" +
          [..."RGBA"]
            .map((c) =>
              choice.includes(c)
                ? type === "Flip"
                  ? "-1."
                  : "1."
                : type === "Flip"
                  ? "1."
                  : "0.",
            )
            .join(",") +
          ")";
      if (type === "Flipbook")
        expr = expr.replace(
          "INV",
          ["vec2(0.,1.)", "vec2(0.)", "vec2(1.,0.)", "vec2(1.)"][m],
        );
      if (choice === "Degrees")
        expr =
          type === "Hue"
            ? expr.replace("B.x", "B.x/360.")
            : expr.replaceAll("C.x", "radians(C.x)");
      if (type === "Colorspace Conversion")
        expr =
          "vec4(" +
          [
            "srgb(A.rgb)",
            "linearRGB(A.rgb)",
            "rgb2hsv(A.rgb)",
            "hsv2rgb(A.rgb)",
            "rgb2hsv(srgb(A.rgb))",
            "linearRGB(hsv2rgb(A.rgb))",
          ][m] +
          ",A.a)";
      if (type === "Blend") expr = expr.replace("BLEND", operators[m]);
      if (type === "Comparison") expr = expr.replace("OP", choice);
      if (type === "Branch On Input Connection") expr = get(0) ? "B" : "C";
      if (type === "Dropdown") expr = m ? "B" : "A";
      if (
        [
          "Length",
          "Length Squared",
          "Dot Product",
          "Distance",
          "Normalize",
          "Reflect",
          "Reflection",
          "Refract",
          "Projection",
          "Rejection",
          "Sphere Mask",
          "All",
          "Any",
        ].includes(type)
      ) {
        expr =
          {
            Length: "vec4(length(A))",
            "Length Squared": "vec4(dot(A,A))",
            "Dot Product": "vec4(dot(A,B))",
            Distance: "vec4(distance(A,B))",
            Normalize: "A/max(length(A),1.e-12)",
            Reflect: "reflect(A,B)",
          }[type] || expr;
        for (let i = 0; i < Math.min(2, v.length); i++)
          v[i] =
            "(" +
            v[i] +
            "*vec4(" +
            [0, 1, 2, 3].map((k) => (k < dim ? "1." : "0.")).join(",") +
            "))";
        if (type === "All")
          expr =
            "vec4(float(" +
            [...mask].map((k) => "A." + k + "!=0.").join("&&") +
            "))";
      }
      if (type === "Transform")
        expr =
          "vec4((" +
          [
            "modelMatrix",
            "inverse(modelMatrix)",
            "modelViewMatrix",
            "inverse(modelViewMatrix)",
            "viewMatrix",
            "inverse(viewMatrix)",
          ][m] +
          "*vec4(A.xyz,1.)).xyz,0.)";
      if (
        matrices.has(type) ||
        type === "Matrix Split" ||
        type === "Matrix Determinant"
      ) {
        mat = matrices.has(type);
        let size = args[0]?.mat ? args[0].d : 4;
        const base = args[0]?.mat ? "A" : "mat4(1.)";
        if (type === "Transformation Matrix")
          expr = [
            "modelMatrix",
            "viewMatrix",
            "projectionMatrix",
            "modelViewMatrix",
            "projectionMatrix*viewMatrix",
            "inverse(modelMatrix)",
            "inverse(viewMatrix)",
          ][m];
        else if (type === "Matrix Split") {
          expr =
            ch >= size
              ? "vec4(0.)"
              : pack(
                  (m ? base : "transpose(" + base + ")") + "[" + ch + "]",
                  size,
                );
          d = size;
        } else if (type === "Matrix Determinant")
          expr = "vec4(determinant(" + base + "))";
        else if (type === "Matrix Transpose") {
          expr = "transpose(" + base + ")";
          d = size;
        } else {
          if (type === "Matrix Construction") d = 4 - ch;
          expr =
            "mat" +
            d +
            "(" +
            args
              .slice(0, d)
              .map((_, i) => "ABCDE"[i] + "." + xyzw.slice(0, d))
              .join(",") +
            ")";
          if (!m) expr = "transpose(" + expr + ")";
        }
      } else if (args.some((a) => a.mat)) {
        if (type !== "Multiply")
          throw Error("Connect matrices to Multiply or Matrix nodes");
        d = args.find((a) => a.mat).d;
        mat = args.every((a) => a.mat || a.d === 1);
        expr = args
          .map(
            (a, i) =>
              "AB"[i] + (a.mat ? "" : "." + xyzw.slice(0, Math.min(d, a.d))),
          )
          .join("*");
        if (!mat) expr = pack(expr, d);
      }
      if (type === "Gradient" || type === "Sample Gradient") {
        const g = type === "Gradient" ? n : (get(0) ?? n);
        if (!g.stops) throw Error("Connect a Gradient node");
        expr = ramp(
          g,
          type === "Gradient" && !get(0)
            ? "spUV.x"
            : type === "Gradient"
              ? "A.x"
              : "B.x",
        );
      }
      if (textures.has(type)) {
        let asset = get(ports(n).indexOf("Texture")) || n;
        const sampler = get(ports(n).indexOf("Sampler")),
          split = asset.type === "Split Texture Transform";
        if (split && asset.links[0]) asset = by.get(asset.links[0]);
        if (
          !textures.has(asset.type) ||
          (sampler && sampler.type !== "Sampler State") ||
          multi[type] !== multi[asset.type]
        )
          throw Error("Incompatible Texture or Sampler State");
        const tex = "img" + n.id,
          kind = multi[type];
        images[tex] = {
          src: asset.image,
          mode: sampler ? (sampler.mode ?? 0) : (n.filter ?? asset.filter ?? 0),
          kind,
          layers: asset.layers,
        };
        samplers.add(tex);
        const isAsset = type.endsWith(" Asset");
        if (kind === "cube")
          expr =
            "texture(" +
            tex +
            "," +
            (isAsset
              ? "vec3(spUV*2.-1.,1.)"
              : type === "Sample Cubemap"
                ? "A.xyz"
                : "reflect(-safeN(B.xyz),safeN(A.xyz))") +
            ")";
        else if (kind === "array")
          expr =
            "texture(" +
            tex +
            "," +
            (isAsset ? "vec3(spUV,0.)" : "vec3(A.xy,B.x)") +
            ")";
        else if (kind === "volume")
          expr =
            "texture(" +
            tex +
            "," +
            (isAsset ? "vec3(spUV,.5)" : "A.xyz") +
            ")";
        else if (type === "Split Texture Transform") {
          if (!ch) expr = "texture(" + tex + ",spUV)";
          else {
            d = 2;
            const i = ch - 1;
            expr =
              asset.type === "Texture 2D Asset"
                ? asset.links[i]
                  ? visit(by.get(asset.links[i]), asset.channels[i] || 0).s
                  : literal(asset.vals[i]).s
                : literal(ch === 1 ? 1 : 0).s;
          }
        } else {
          expr = sample(type, tex, ch);
          if (type === "Parallax Occlusion Mapping" && ch === 1) d = 1;
          if (
            asset.type === "Texture 2D Asset" &&
            asset !== n &&
            !split &&
            ports(n)[0] === "UV"
          ) {
            const st = [0, 1].map((i) =>
              asset.links[i]
                ? visit(by.get(asset.links[i]), asset.channels[i] || 0).s
                : literal(asset.vals[i]).s,
            );
            v[0] =
              "vec4(" + v[0] + ".xy*" + st[0] + ".xy+" + st[1] + ".xy,0.,0.)";
          }
          if (m && type.startsWith("Sample Texture 2D"))
            expr = "vec4((" + expr + ").xyz*2.-1.,1.)";
        }
      }
      if (type === "Sclera Iris Blend") {
        const k = "(1.-smoothstep(G.x-.001,G.x+.001,length(H.xy)))";
        expr = [
          "mix(A,D," + k + ")",
          "vec4(safeN(mix(B.xyz,E.xyz," + k + ")),0.)",
          "vec4(mix(C.x,F.x," + k + "))",
          "vec4(" + k + ")",
        ][ch];
        d = [4, 3, 1, 1][ch];
      }
      if (type === "ThreadMapDetail") {
        const t = "texture(img" + n.id + ",A.xy)",
          on = "clamp(C.x,0.,1.)";
        expr = [
          "vec4(safeN(D.xyz+vec3((" + t + ".ag*2.-1.)*I.x*" + on + ",0.)),0.)",
          "vec4(clamp(E.x+(" + t + ".b*2.-1.)*J.x*" + on + ",0.,1.))",
          "vec4(G.x*mix(1.," + t + ".r,H.x*" + on + "))",
          "vec4(F.x*mix(1.," + t + ".r," + on + "))",
        ][ch];
        d = ch ? 1 : 3;
      }
      if (type === "Custom Function") {
        if (!custom.has(n.body))
          throw Error("Custom Function · press Apply HLSL");
        let fn = "spFunc" + n.id;
        funcs.set(fn, custom.get(n.body).replace(/\b_func\b/g, fn));
        expr = fn + "(A,B,C.xy,D.x)";
      }
      if (ch > 0 && outs(n)[0] === "RGBA" && outs(n)[ch]?.length === 1) {
        expr = "vec4((" + expr + ")." + xyzw[ch - 1] + ")";
        d = 1;
      }
      expr = expr.replace(/\b[A-J]\b/g, (x) => v[x.charCodeAt(0) - 65]);
      if (!mat && d < 4) expr = pack("(" + expr + ")." + xyzw.slice(0, d), d);
      lines.push((mat ? "mat" + d : "vec4") + " " + key + " = " + expr + ";");
      const val = { s: key, d, mat };
      stack.delete(key);
      cache.set(key, val);
      return val;
    }
    function output(i, base) {
      if (!root.links[i]) return base;
      const val = visit(by.get(root.links[i]), root.channels?.[i] || 0);
      if (val.mat) throw Error("Split matrix before connecting to Output");
      return val.s;
    }
    let end;
    if (vertex) {
      const [p, n, tan] = ["vec4(spP,0.)", "vec4(spN,0.)", "vec4(spT,0.)"].map(
        (s, i) => (master ? output(i, s) : s),
      );
      end = `vP=${p}.xyz;vN=${n}.xyz;vT=${tan}.xyz;vUV=spUV;vUV1=spUV1;vUV2=spUV2;vUV3=spUV3;vColor=spColor;vID=spID;vInstance=spInstance;vHand=spHand;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);`;
    } else if (master) {
      const rgb = output(3, literal(root.vals[3]).s),
        alpha = output(4, literal(root.vals[4]).s);
      end = "outColor=vec4(" + rgb + ".rgb," + alpha + ".x);";
    } else {
      const val = visit(root, channel);
      let x = val.mat ? pack(val.s + "[0]", val.d) : val.s;
      end =
        "outColor=vec4(" +
        x +
        ".rgb," +
        (val.d === 4 && !val.mat ? x + ".a" : "1.") +
        ");";
    }
    const body = [...funcs.values(), vertex ? vs : fs, ...lines, end, "}"].join(
      "\n",
    );
    const aa = vertex
      ? "float maskAA(float x){return 1.-step(0.,x);}"
      : "float maskAA(float x){return clamp(.5-x/max(fwidth(x),.00001),0.,1.);}";
    return (
      common +
      [...samplers]
        .map(
          (s) =>
            "uniform highp " +
            ({
              cube: "samplerCube",
              array: "sampler2DArray",
              volume: "sampler3D",
            }[images[s].kind] || "sampler2D") +
            " " +
            s +
            ";",
        )
        .join("\n") +
      "\n" +
      (vertex ? "out" : "in") +
      shared.replaceAll("@", vertex ? "out" : "in") +
      "\n" +
      prune(helpers + "\n" + texFns + "\n" + aa, body) +
      body
    );
  }
  const vertexShader = stage(true),
    fragmentShader = stage(false);
  return { vertexShader, fragmentShader, images };
}
