export const graphCamera = { x: 0, y: 0, z: 1 },
  previewCamera = { x: 0, y: 0, z: 1 };
function gestures(el, c, update, allow = () => true, allowWheel = allow) {
  const points = new Map();
  const clamp = (z) => Math.max(0.25, Math.min(5, z));
  function zoom(z, x, y) {
    const r = el.getBoundingClientRect();
    x -= r.left;
    y -= r.top;
    const next = clamp(z),
      ratio = next / c.z;
    c.x = x - (x - c.x) * ratio;
    c.y = y - (y - c.y) * ratio;
    c.z = next;
    update();
  }
  el.addEventListener("contextmenu", (e) => {
    if (allow(e)) e.preventDefault();
  });
  el.addEventListener(
    "wheel",
    (e) => {
      if (!allowWheel(e)) return;
      e.preventDefault();
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      zoom(c.z * Math.exp(-dy * 0.0015), e.clientX, e.clientY);
    },
    { passive: false },
  );
  el.addEventListener("pointerdown", (e) => {
    if (!allow(e) || e.button !== 0) return;
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    points.set(e.pointerId, [e.clientX, e.clientY]);
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (!points.has(e.pointerId)) return;
    if (e.cancelable) e.preventDefault();
    const old = points.get(e.pointerId),
      other = [...points].find(([id]) => id !== e.pointerId)?.[1],
      next = [e.clientX, e.clientY];
    if (other) {
      const d = Math.hypot(old[0] - other[0], old[1] - other[1]);
      if (d > 1)
        zoom(
          (c.z * Math.hypot(next[0] - other[0], next[1] - other[1])) / d,
          other[0],
          other[1],
        );
    } else {
      c.x += next[0] - old[0];
      c.y += next[1] - old[1];
      update();
    }
    points.set(e.pointerId, next);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    el.addEventListener(event, (e) => points.delete(e.pointerId));
  return (factor) => {
    const r = el.getBoundingClientRect();
    zoom(c.z * factor, r.left + r.width / 2, r.top + r.height / 2);
  };
}
export function setupNavigation() {
  const $ = (id) => document.getElementById(id),
    g = $("graph"),
    w = $("world"),
    area = $("previewArea");
  const update = () => {
    w.style.transform = `translate(${graphCamera.x}px,${graphCamera.y}px) scale(${graphCamera.z})`;
    $("graphReset").textContent = Math.round(graphCamera.z * 100) + "%";
  };
  const gz = gestures(
    g,
    graphCamera,
    update,
    (e) => !e.target.closest(".node,.graphTools,.blackboard"),
    (e) => !e.target.closest(".graphTools,.blackboard"),
  );
  $("graphMinus").onclick = () => gz(0.8);
  $("graphPlus").onclick = () => gz(1.25);
  $("graphReset").onclick = () => {
    Object.assign(graphCamera, { x: 0, y: 0, z: 1 });
    update();
  };
  const pc = { x: 0, y: 0, z: 1 };
  const pu = () => {
    Object.assign(previewCamera, {
      z: pc.z,
      x: pc.x + ((pc.z - 1) * area.clientWidth) / 2,
      y: pc.y + ((pc.z - 1) * area.clientHeight) / 2,
    });
    $("previewReset").textContent = Math.round(pc.z * 100) + "%";
    $("preview").style.transform =
      `translate(${previewCamera.x}px,${previewCamera.y}px) scale(${pc.z})`;
  };
  const pz = gestures(area, pc, pu);
  $("previewMinus").onclick = () => pz(0.8);
  $("previewPlus").onclick = () => pz(1.25);
  $("previewReset").onclick = () => {
    Object.assign(pc, { x: 0, y: 0, z: 1 });
    pu();
  };
  $("previewFull").onclick = () => {
    area.classList.toggle("expanded");
    Object.assign(pc, { x: 0, y: 0, z: 1 });
    pu();
  };
  area.addEventListener("dblclick", () => {
    if (area.classList.contains("expanded")) $("previewFull").click();
  });
  const split = $("splitter");
  split.onpointerdown = (e) => {
    split.setPointerCapture(e.pointerId);
    split.onpointermove = (e) =>
      document
        .querySelector("main")
        .style.setProperty(
          "--side",
          Math.max(280, Math.min(innerWidth * 0.65, innerWidth - e.clientX)) +
            "px",
        );
  };
  split.onpointerup = split.onpointercancel = () =>
    (split.onpointermove = null);
}
