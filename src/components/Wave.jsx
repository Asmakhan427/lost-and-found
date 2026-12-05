// Navy wave header with soft contour lines (same seeded shapes as the Figma "Wave header" component).
// The contours drift very slowly and the orange logo tile floats; both stop for reduced motion.
import { useMemo } from "react";
import { Icon } from "./ui.jsx";
import { HangingTag } from "./Signature.jsx";

function contours(seed, H) {
  let s = seed; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; let d = "";
  for (let b = 0; b < 4; b++) {
    const cx = 10 + r() * 340, cy = 10 + r() * (H - 40), k = .6 + r() * .8;
    for (let i = 1; i <= 6; i++) {
      const R = i * 18 * k; let p = "";
      for (let a = 0; a <= 360; a += 15) { const rad = a * Math.PI / 180, w = R * (1 + .18 * Math.sin(3 * rad + i) + .1 * Math.cos(5 * rad)); p += (a ? "L" : "M") + (cx + w * Math.cos(rad)).toFixed(1) + " " + (cy + w * .75 * Math.sin(rad)).toFixed(1); }
      d += p + "Z";
    }
  }
  return d;
}

export default function Wave({ seed = 7, height = 330, big, short, children }) {
  const d = useMemo(() => contours(seed, height), [seed, height]);
  return (
    <header className={"wave on-dark" + (big ? " big" : "") + (short ? " short" : "")} style={{ minHeight: height }}>
      <svg className="contours" viewBox={`0 0 360 ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d={d} fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth="1.2" /></svg>
      {children}
      <HangingTag />
      <span className="logo" aria-hidden="true"><Icon name="travel_explore" /></span>
      <p className="name">Lost &amp; Found</p>
      <p className="campus">FAST · Chiniot-Faisalabad</p>
      <svg className="edge" viewBox="0 0 360 110" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 62 C 50 30 110 14 170 26 C 240 40 290 78 360 56 V110 H0Z" fill="#2B3A63" />
        <path d="M0 80 C 55 46 115 30 175 44 C 245 60 295 98 360 78 V110 H0Z" fill="#FFFFFF" />
      </svg>
    </header>
  );
}
