const clean = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, "");
export function validateUnity(source) {
  const s = clean(source),
    errors = [];
  const add = (code, message, index = 0) =>
    errors.push({ code, message, line: s.slice(0, index).split("\n").length });
  if (!/^\s*Shader\s+"[^"\n]+"\s*\{/.test(s)) {
    add(
      "SL001",
      'Expected Shader "Name" { at file root (Unity TOK_SHADER).',
      s.search(/\S|$/),
    );
    return errors;
  }
  const masked = s.replace(/"(?:\\.|[^"\\])*"/g, (m) => " ".repeat(m.length));
  let stack = [];
  for (let i = 0; i < masked.length; i++) {
    if (masked[i] === "{") stack.push(i);
    if (masked[i] === "}") {
      if (!stack.length) {
        add("SL002", "Unexpected closing brace.", i);
        break;
      }
      stack.pop();
    }
  }
  if (stack.length) add("SL003", "Unclosed brace.", stack.at(-1));
  if (!/\bSubShader\s*\{/.test(masked))
    add("SL004", "Missing SubShader block.");
  if (!/\bPass\s*\{/.test(masked))
    add(
      "SL005",
      "Missing explicit Pass (UsePass and surface shaders are not supported by this check).",
    );
  const starts = [...masked.matchAll(/\b(HLSLPROGRAM|CGPROGRAM)\b/g)],
    ends = [...masked.matchAll(/\b(ENDHLSL|ENDCG)\b/g)];
  if (starts.length !== ends.length)
    add("SL006", "Unmatched shader program delimiters.");
  for (const m of s.matchAll(/\bHLSLPROGRAM\b([\s\S]*?)\bENDHLSL\b/g)) {
    for (const stage of ["vertex", "fragment"])
      if (!new RegExp("#pragma\\s+" + stage + "\\s+\\w+").test(m[1]))
        add("SL007", "Missing #pragma " + stage, m.index);
  }
  return errors;
}
export function wrapUnity(source) {
  if (/^\s*Shader\b/.test(clean(source))) return source;
  if (!/\bfloat4\s+shade\s*\(/.test(clean(source)))
    throw Error(
      "Automatic wrapping requires float4 shade(float2 uv, float time).",
    );
  return `Shader "ShaderPocket/Custom" {
Properties { [MainTexture] _MainTex ("Sprite Texture", 2D) = "white" {} }
SubShader {
Tags { "RenderPipeline"="UniversalPipeline" "Queue"="Transparent" "RenderType"="Transparent" }
Pass {
Tags { "LightMode"="Universal2D" }
Blend SrcAlpha OneMinusSrcAlpha
Cull Off ZWrite Off
HLSLPROGRAM
#pragma vertex SPVert
#pragma fragment SPFrag
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
${source}
struct SPAttributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };
struct SPVaryings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; float4 color : COLOR; };
SPVaryings SPVert(SPAttributes i) { SPVaryings o; o.positionCS=TransformObjectToHClip(i.positionOS.xyz); o.uv=i.uv; o.color=i.color; return o; }
float4 SPFrag(SPVaryings i) : SV_Target { return shade(i.uv,_Time.y)*i.color; }
ENDHLSL
}
}
}`;
}
export function showUnity(source) {
  const root = document.getElementById("unityProblems");
  if (!root) return;
  const errors = validateUnity(source);
  root.textContent = errors.length
    ? errors.map((e) => `${e.code} · Line ${e.line}: ${e.message}`).join("\n")
    : "ShaderLab structure: passed basic checks. Unity compilation not verified.";
  root.dataset.failed = String(!!errors.length);
}
export function setupUnity(editor, compile) {
  const refresh = () => showUnity(editor.value);
  editor.addEventListener("input", refresh);
  document.getElementById("unityFix").onclick = () => {
    try {
      editor.value = wrapUnity(editor.value);
      refresh();
      compile(editor.value);
    } catch (e) {
      document.getElementById("unityProblems").textContent = e.message;
    }
  };
  document.getElementById("unityExport").onclick = () => {
    try {
      const source = wrapUnity(editor.value);
      const errors = validateUnity(source);
      if (errors.length) throw Error(errors.map((e) => e.message).join("\n"));
      const url = URL.createObjectURL(
        new Blob([source], { type: "text/plain" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "ShaderPocket.shader";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      document.getElementById("unityProblems").textContent = e.message;
    }
  };
  refresh();
}
