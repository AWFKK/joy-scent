function startCursor() {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cursor = document.getElementById("site-cursor");
  if (!finePointer || reduceMotion || !cursor) return;

  document.body.classList.add("has-cursor");
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const pos = { ...mouse };

  window.addEventListener("pointermove", (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });
  document.addEventListener("pointerover", (event) => {
    cursor.classList.toggle("is-hover", Boolean(event.target.closest("a, button, input, select, textarea")));
  });

  const tick = () => {
    pos.x += (mouse.x - pos.x) * 0.18;
    pos.y += (mouse.y - pos.y) * 0.18;
    cursor.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startCursor);
} else {
  startCursor();
}
