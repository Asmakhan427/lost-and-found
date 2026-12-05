import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles.css";

// pointer tilt for cards marked data-tilt: at most 5° toward the cursor, with a soft light that follows it.
// Only with a fine pointer (mouse / trackpad), never on touch, and off when the device asks for reduced motion.
const fine = matchMedia("(hover: hover) and (pointer: fine)"), still = matchMedia("(prefers-reduced-motion: reduce)");
let cur = null;
document.addEventListener("pointermove", (e) => {
  if (!fine.matches || still.matches) return;
  const el = e.target.closest?.("[data-tilt]");
  if (cur && cur !== el) { cur.classList.remove("tilting"); cur = null; }
  if (!el) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--ry", ((x - .5) * 10).toFixed(2) + "deg"); el.style.setProperty("--rx", ((.5 - y) * 8).toFixed(2) + "deg");
  el.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
  el.classList.add("tilting"); cur = el;
}, { passive: true });
document.addEventListener("pointerleave", () => { cur?.classList.remove("tilting"); cur = null; }, true);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </React.StrictMode>
);
