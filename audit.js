import { defs, makeNode, outs, stages, matrices, options } from "./catalog.js";
import { generate, hlsl } from "./compiler.js";
export async function audit(progress = () => {}) {
  const gl = document
    .createElement("canvas")
    .getContext("webgl2", { premultipliedAlpha: false });
  if (!gl) throw Error("WebGL 2 unavailable");
  gl.canvas.width = gl.canvas.height = 8;
  gl.viewport(0, 0, 8, 8);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([33, 72, 165, 128]),
  );
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const target of [
    gl.TEXTURE_3D,
    gl.TEXTURE_2D_ARRAY,
    gl.TEXTURE_CUBE_MAP,
  ]) {
    gl.bindTexture(target, gl.createTexture());
    const rgba = new Uint8Array([33, 72, 165, 128]);
    if (target === gl.TEXTURE_CUBE_MAP) {
      for (let i = 0; i < 6; i++)
        gl.texImage2D(
          gl.TEXTURE_CUBE_MAP_POSITIVE_X + i,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          rgba,
        );
    } else
      gl.texImage3D(
        target,
        0,
        gl.RGBA,
        1,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        rgba,
      );
    gl.generateMipmap(target);
  }
  function draw({ vertexShader, fragmentShader }) {
    const p = gl.createProgram();
    try {
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vertexShader],
        [gl.FRAGMENT_SHADER, fragmentShader],
      ]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, "#version 300 es\n" + src);
        gl.compileShader(sh);
        gl.attachShader(p, sh);
        gl.deleteShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(sh).slice(0, 300));
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p));
      gl.useProgram(p);
      const id = gl.getAttribLocation(p, "position");
      if (id >= 0) {
        gl.enableVertexAttribArray(id);
        gl.vertexAttribPointer(id, 2, gl.FLOAT, false, 0, 0);
      }
      for (const k of [
        "modelMatrix",
        "modelViewMatrix",
        "viewMatrix",
        "projectionMatrix",
      ])
        gl.uniformMatrix4fv(
          gl.getUniformLocation(p, k),
          false,
          [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        );
      gl.uniform2f(gl.getUniformLocation(p, "spSize"), 8, 8);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (id >= 0) gl.disableVertexAttribArray(id);
      const err = gl.getError();
      if (err) throw Error("WebGL " + err);
    } finally {
      gl.deleteProgram(p);
    }
  }
  let checks = [],
    failures = [];
  const test = (label, nodes, end, ch = 0, expected) => {
    try {
      draw(generate(nodes, end, ch));
      if (expected) {
        const px = new Uint8Array(4);
        gl.readPixels(4, 4, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (expected.some((x, i) => Math.abs(x - px[i]) > 1))
          throw Error("Expected " + expected + " got " + px);
      }
      checks.push(label);
    } catch (e) {
      failures.push([label, e.message]);
    }
  };
  await hlsl(makeNode("Custom Function", 1).body);
  const types = Object.keys(defs).filter((t) => !t.startsWith("Property_"));
  for (const [index, type] of types.entries()) {
    if (index % 6 === 0) {
      progress(index, types.length);
      await new Promise((r) => setTimeout(r, 0));
    }

    const n = makeNode(type, 1);
    outs(n).forEach((port, ch) => test(type + " / " + port, [n], n, ch));
    for (let m = 1; m < (options[type]?.length || 0); m++) {
      n.mode = m;
      test(type + " / mode " + options[type][m], [n], n);
    }
    n.mode = 0;
    if (type !== "Output" && !stages.has(type) && !matrices.has(type)) {
      const end = makeNode("Output", 2);
      end.links[0] = 1;
      test(type + " / vertex", [n, end], end);
    }
  }
  const pixel = (name, type, vals, expected, ch = 0) => {
    const n = makeNode(type, 1);
    if (vals) n.vals = vals;
    test("Pixel " + name, [n], n, ch, expected);
  };
  // Independent expected colors, specified in linear 0–1 units.
  const cases = [
    ["Float", [0.33], 0.33],
    ["Add", [0.24, 0.31], 0.55],
    ["Subtract", [0.86, 0.16], 0.7],
    ["Multiply", [0.25, 2], 0.5],
    ["Divide", [0.3, 0.5], 0.6],
    ["Sine", [Math.PI / 6], 0.5],
    ["Cosine", [Math.PI / 3], 0.5],
    ["Absolute", [-0.3], 0.3],
    ["One Minus", [0.27], 0.73],
    ["Saturate", [1.6], 1],
    ["Power", [0.5, 3], 0.125],
    ["Minimum", [0.12, 0.66], 0.12],
    ["Maximum", [0.12, 0.66], 0.66],
    ["Smoothstep", [0, 1, 0.25], 0.15625],
    ["Floor", [0.78], 0],
    ["Ceiling", [0.12], 1],
    ["Tangent", [Math.PI / 4], 1],
    ["Arcsine", [0.5], Math.PI / 6],
    ["Arccosine", [Math.cos(0.5)], 0.5],
    ["Arctangent", [1], Math.PI / 4],
    ["Arctangent 2", [0.3, 0.4], Math.atan2(0.3, 0.4)],
    ["Square Root", [0.36], 0.6],
    ["Reciprocal Square Root", [4], 0.5],
    ["Exponential", [-1], 1 / Math.E],
    ["Log", [Math.E ** 0.6], 0.6],
    ["Sign", [0.1], 1],
    ["Negate", [-0.4], 0.4],
    ["Reciprocal", [4], 0.25],
    ["Clamp", [0.9, 0.2, 0.6], 0.6],
    ["Posterize", [0.62, 4], 0.5],
    ["Degrees To Radians", [45], Math.PI / 4],
    ["Radians To Degrees", [Math.PI / 360], 0.5],
    ["Vector 2", [0.32, 0.56], [0.32, 0.56, 0]],
    ["Vector 4", [0.16, 0.27, 0.39, 0.45], [0.16, 0.27, 0.39, 0.45]],
    ["Invert Colors", [[0.2, 0.3, 0.4, 0.7]], [0.8, 0.7, 0.6, 0.7]],
    ["Grayscale", [[1, 0, 0, 1]], [0.2126, 0.2126, 0.2126, 1]],
    ["Saturation", [[1, 0, 0, 1], 0], [0.2126, 0.2126, 0.2126, 1]],
    ["Contrast", [[0.2, 0.35, 0.64, 1], 1], [0.2, 0.35, 0.64, 1]],
    ["Hypotenuse", [0.3, 0.4], 0.5],
    ["Remainder", [0.87, 0.5], 0.37],
    ["Ping Pong", [1.3, 1], 0.7],
    ["Difference", [0.1, 0.8], 0.7],
    ["Average", [0.42, 0.78], 0.6],
    ["Screen Blend", [0.2, 0.5], 0.6],
    ["Overlay Blend", [0.2, 0.7], 0.28],
    ["Hard Light", [0.2, 0.7], 0.52],
    ["Greater Than", [0.55, 0.55], 0],
    ["Less Than", [0.12, 0.15], 1],
    ["Equal", [0.45, 0.45], 1],
    ["And", [1, 0], 0],
    ["Or", [1, 0], 1],
    ["Xor", [1, 1], 0],
    ["Not", [0], 1],
    ["Exp2", [-2], 0.25],
    ["Log2", [Math.sqrt(2)], 0.5],
    ["Truncate", [0.72], 0],
    ["Length Squared", [[0.3, 0.4]], 0.25],
    ["Flip X", [[0.12, 0.67]], [0.88, 0.67, 0]],
    ["Flip Y", [[0.12, 0.67]], [0.12, 0.33, 0]],
    ["RGB To HSV", [[0, 1, 0, 1]], [1 / 3, 1, 1, 1]],
    ["HSV To RGB", [[2 / 3, 1, 1, 1]], [0, 0, 1, 1]],
    ["Combine RGBA", [0.25, 0.5, 0.75, 1], [0.25, 0.5, 0.75, 1]],
    ["Replace Alpha", [[0.3, 0.4, 0.5, 0.7], 0.1], [0.3, 0.4, 0.5, 0.1]],
    ["Zero", [], 0],
    ["One", [], 1],
    ["Gradient Noise", [0, 4], 0.5],
    ["Simple Noise", [0, 4], 0],
    ["Voronoi", [0, 0, 1], 0.5],
    ["Voronoi", [0, 0, 1], 0.5, 1],
    ["Tiling And Offset", [0, 2, [0.24, 0.51]], [0.24, 0.51, 0]],
    ["Twirl", [0, 0.5, 0, [0.1, 0.2]], [0.1, 0.2, 0]],
    ["Combine", [0.2, 0.4, 0.6, 0.8], [0.2, 0.4, 0.6, 1], 1],
    ["Combine", [0.2, 0.4, 0.6, 0.8], [0.2, 0.4, 0, 1], 2],
    ["Sample Gradient", null, 21 / 255, 1],
    ["Sample Gradient", null, 19 / 255, 2],
    ["Sample Gradient", null, 67 / 255, 3],
    ["Sample Gradient", null, 1, 4],
    ["Sawtooth Wave", [0.22], 0.44],
    ["Square Wave", [0.1], 1],
    ["Triangle Wave", [0.4], 0.6],
    ["Boolean", [1], 1],
    ["Integer", [0.71], 0],
    ["Slider", [1.25, 0, 0.8], 0.8],
    ["Refract", [[0.3, 0, -0.953939], [0, 0, 1], 0.5], [0.15, 0, 0]],
    ["Any", [[0, 0, 0.5]], 1],
    ["All", [[0.1, 0.8]], 1],
    ["Nand", [1, 1], 0],
    ["Comparison", [0.1, 0.3], 0],
    ["Sample Texture 2D LOD", null, [33 / 255, 72 / 255, 165 / 255, 128 / 255]],
    ["Normal Reconstruct Z", [[0.6, 0]], [0.6, 0, 0.8]],
    [
      "Channel Mixer",
      [
        [0.3, 0.5, 0.8, 1],
        [0, 0, 1],
        [0, 1, 0],
        [1, 0, 0],
      ],
      [0.8, 0.5, 0.3, 1],
    ],
    ["Hue", [[1, 0, 0, 1], 1 / 3], [0, 1, 0, 1]],
    ["Color Mask", [[0, 1, 0], [1, 0, 0], 0.1, 0.1], 0],
    [
      "Replace Color",
      [[0.4, 0.5, 0.2, 1], [0.4, 0.5, 0.2], [0, 1, 0], 0.1, 0.1],
      [0, 1, 0, 1],
    ],
  ];
  for (const [channel, value] of [0.16, 0.27, 0.39, 0.45].entries()) {
    cases.push([
      ["Red", "Green", "Blue", "Alpha"][channel],
      [[0.16, 0.27, 0.39, 0.45]],
      value,
    ]);
    cases.push(["Split", [[0.16, 0.27, 0.39, 0.45]], value, channel]);
    cases.push(["Color", [0.16, 0.27, 0.39, 0.45], value, channel + 1]);
  }
  for (const [name, vals, expected, ch = 0] of cases) {
    pixel(
      name + " out " + ch,
      name,
      vals,
      [expected].flat().map((x) => Math.round(x * 255)),
      ch,
    );
  }
  for (const op of ["DDX", "DDY", "DDXY", "Fwidth"]) {
    const screen = makeNode("Screen Position", 1),
      f = makeNode(op, 2);
    f.links[0] = 1;
    test("Pixel " + op, [screen, f], f, 0, [
      op === "DDY" ? 0 : 32,
      op === "DDX" ? 0 : 32,
      0,
    ]);
  }
  pixel("Dot float", "Dot Product", [0.5, 0.5], [64]);
  pixel("Length 2", "Length", [[0.3, 0.4]], [128]);
  pixel(
    "Dot 4",
    "Dot Product",
    [
      [0, 0, 0, 0.7],
      [0, 0, 0, 0.9],
    ],
    [161],
  );
  pixel(
    "Distance",
    "Distance",
    [
      [0.3, 0.4],
      [0, 0],
    ],
    [128],
  );
  pixel("Normalize", "Normalize", [[0.3, 0.4]], [153, 204, 0]);
  pixel(
    "Cross",
    "Cross Product",
    [
      [1, 0, 0],
      [0, 1, 0],
    ],
    [0, 0, 255],
  );
  pixel("Modulo negative", "Modulo", [-0.7, 0.5], [0]);
  pixel("Fraction negative", "Fraction", [-0.7], [77]);
  pixel("Round even", "Round", [0.5], [0]);
  pixel("Time sine", "Time", [], [0], 1);
  pixel("Time cosine", "Time", [], [255], 2);
  pixel("Combine", "Combine", [0.2, 0.4, 0.6, 0.8], [51, 102, 153, 204]);
  pixel("Split alpha", "Split", [[0.1, 0.2, 0.3, 0.7]], [179], 3);
  pixel(
    "Append",
    "Append",
    [
      [0.1, 0.2],
      [0.3, 0.4],
    ],
    [26, 51, 77, 102],
  );
  for (const t of [
    "Sample Texture 3D",
    "Sample Texture 2D Array",
    "Sample Cubemap",
  ])
    pixel(t, t, null, [33, 72, 165, 128]);
  pixel("Texture", "Sample Texture 2D", null, [33, 72, 165, 128]);
  [33, 72, 165, 128].forEach((x, i) =>
    pixel("Texture " + i, "Sample Texture 2D", null, [x, x, x, 255], i + 1),
  );
  pixel("Gradient", "Sample Gradient", null, [21, 19, 67, 255]);
  pixel("Flipbook Y", "Flipbook", null, [0, 191, 0, 255]);
  pixel("Flipbook wrap", "Flipbook", [0, 4, 4, 19], [191, 191, 0, 255]);
  pixel("Custom", "Custom Function", null, [26, 26, 26, 26]);
  pixel("Lerp", "Lerp", [0.1, 0.7, 0.5], [102]);
  pixel("Inverse lerp", "Inverse Lerp", [0.1, 0.7, 0.4], [128]);
  pixel("Remap", "Remap", [0.5, 0, 1, 0.4, 0.8], [153]);
  pixel("Vector property", "Vector 3", [0.25, 0.5, 0.75], [64, 128, 191]);
  pixel("Step edge", "Step", [0.5, 0.5], [255]);
  pixel(
    "Projection",
    "Projection",
    [
      [0.3, 0.7],
      [1, 0],
    ],
    [77, 0],
  );
  pixel(
    "Rejection",
    "Rejection",
    [
      [0.3, 0.7],
      [1, 0],
    ],
    [0, 179],
  );
  pixel("Branch", "Branch", [0, 0.2, 0.6], [153]);
  pixel("Matrix identity", "Matrix Determinant", null, [255]);
  const mat = makeNode("Matrix 2x2", 1),
    det = makeNode("Matrix Determinant", 2);
  mat.vals = [
    [0.5, 0],
    [0, 0.5],
  ];
  det.links[0] = 1;
  test("Pixel Matrix 2x2", [mat, det], det, 0, [64]);
  const pos = makeNode("Position", 1),
    mul = makeNode("Multiply", 2),
    out = makeNode("Output", 3);
  mul.links[0] = 1;
  mul.vals[1] = 0.05;
  out.links[0] = 2;
  test("Pixel vertex shrink", [pos, mul, out], out, 0, [0, 0, 0, 0]);
  mul.vals[1] = 1;
  test("Pixel vertex restore", [pos, mul, out], out, 0, [128, 128, 128, 255]);
  const sample = makeNode("Sample Texture 2D", 1);
  out.links = { 3: 1, 4: 1 };
  out.channels[4] = 4;
  test("Pixel alpha wire", [sample, out], out, 0, [33, 72, 165, 128]);
  const color = makeNode("Color", 3);
  color.vals = [0.5, 0.4, 0.3, 1];
  const split = makeNode("Split", 4);
  split.links[0] = 3;
  test("Pixel color split", [color, split], split, 2, [77]);
  const gradient = makeNode("Gradient", 5),
    ramp = makeNode("Sample Gradient", 6);
  ramp.links = { 0: 5, 1: 3 };
  gradient.stops = [
    [0, "#000000", 0.2],
    [1, "#ffffff", 0.8],
  ];
  test(
    "Pixel gradient interpolate",
    [color, gradient, ramp],
    ramp,
    0,
    [128, 128, 128, 128],
  );
  const asset = makeNode("Texture 2D Asset", 7),
    size = makeNode("Texture Size", 8),
    sampler = makeNode("Sampler State", 9);
  size.links[0] = 7;
  sample.links = { 1: 7, 2: 9 };
  test(
    "Pixel asset sample",
    [asset, sampler, sample],
    sample,
    0,
    [33, 72, 165, 128],
  );
  test("Pixel asset size", [asset, size], size, 0, [255]);
  const uv = makeNode("UV", 10),
    sub = {
      id: 11,
      type: "Sub Graph",
      vals: [],
      links: {},
      channels: {},
      inner: [uv],
      ins: [],
      outs: [{ name: "UV", id: 10, ch: 0 }],
    };
  test("Pixel group", [sub], sub, 0, [0, 0, 0, 255]);
  const vec = makeNode("Vector 2", 12);
  vec.vals = [0.2, 0.7];
  const len = makeNode("Length", 13);
  len.links[0] = 12;
  test("Pixel typed link", [len, vec], len, 0, [186]);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { types, checks, failures };
}
