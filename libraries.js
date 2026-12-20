import core from "./ActivatorCore.hlsl?raw";
const key = "shaderpocket-libraries-v1";
let files = new Map([["ActivatorCore.hlsl", core]]);
try {
  const saved = localStorage.getItem(key);
  if (saved) files = new Map(JSON.parse(saved));
} catch (e) {
  console.warn(e);
}
const builtin =
  "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl";
export function resolveIncludes(source, stack = []) {
  return source.replace(
    /^\s*#\s*include\s*["<]([^">\n]+)[">][^\S\n]*(?:\/\/[^\n]*)?$/gm,
    (_, path) => {
      if (path === builtin) return "";
      const name = path.split("/").pop();
      if (!files.has(name))
        throw Error("Missing library: " + path + " — upload it in Libraries");
      if (stack.includes(name))
        throw Error("Circular include: " + [...stack, name].join(" → "));
      return "\n" + resolveIncludes(files.get(name), [...stack, name]) + "\n";
    },
  );
}
export function setupLibraries() {
  const $ = (id) => document.getElementById(id),
    dialog = $("libraryDialog"),
    list = $("libraryList"),
    status = $("libraryStatus");
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify([...files]));
      status.textContent = "Saved locally";
    } catch (e) {
      status.textContent =
        "Storage unavailable or full; changes last only this session.";
    }
  }
  function render() {
    list.replaceChildren();
    for (const [name, source] of files) {
      const row = document.createElement("div"),
        label = document.createElement("span"),
        del = document.createElement("button");
      label.textContent =
        name + " · " + Math.ceil(source.length / 1024) + " KB";
      del.textContent = "Remove";
      del.onclick = () => {
        files.delete(name);
        persist();
        render();
      };
      row.append(label, del);
      list.append(row);
    }
  }
  $("librariesButton").onclick = () => {
    render();
    dialog.showModal();
  };
  $("closeLibraries").onclick = () => dialog.close();
  $("libraryFiles").onchange = async (e) => {
    try {
      for (const file of e.target.files)
        files.set(file.name, await file.text());
      persist();
      render();
    } catch (err) {
      status.textContent = String(err);
    }
    e.target.value = "";
  };
}
