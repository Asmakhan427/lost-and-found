// The app's signature parts – a real lost-property office, not a generic list app (Nielsen #2: match with the real world).
//  • Stamp   – an ink stamp thuds onto an item when its status changes (CLAIMED, APPROVED, RETURNED). Always a word.
//  • Ticket  – the pickup code as a perforated ticket; when the item is collected the stub tears off.
//  • CampusMap – an illustrated mini map of the FAST campus with a pin per place and the number of items found there.
//  • Radar   – a soft sweep while a search runs; results then "ping" in.
// Every motion is short, explains a change, and stops for reduced motion.
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./ui.jsx";

export function Stamp({ word, tone = "navy", animate = true, small }) {
  return <span className={`stamp ${tone}${small ? " small" : ""}${animate ? " thud" : ""}`} role="img" aria-label={`Stamped ${word}`}><span>{word}</span></span>;
}

export function Ticket({ title, sub, code, torn, kicker = "Pickup ticket" }) {
  return (
    <div className={"ticket" + (torn ? " torn" : "")} role="group" aria-label={`${title}. Pickup code ${code.split("").join(" ")}`}>
      <div className="main"><span className="kicker">{kicker}</span><b>{title}</b><small>{sub}</small></div>
      <div className="stub" aria-hidden="true"><small>Code</small><span className="code">{code}</span></div>
    </div>
  );
}

// stylised campus layout (not to scale), drawn as a small 3D model lying on a table. Buildings are raised blocks; pins
// stand upright and face the reader, so the labels stay readable; on a laptop the model leans toward the mouse.
const SPOTS = {
  "CS Building": [70, 64], "FSM Building": [178, 46], "SFC Building": [282, 70], "Labs": [120, 132], "Library": [222, 128],
  "Cafeteria": [64, 196], "Boys Dhaba": [168, 206], "Girls Hostel": [290, 168], "Boys Hostel": [290, 224],
};
const pct = (x, y) => ({ left: `${(x / 360) * 100}%`, top: `${(y / 260) * 100}%` });
export function CampusMap({ items = [], loading, failed }) {
  const nav = useNavigate();
  const count = useMemo(() => { const c = {}; items.forEach(p => { if (SPOTS[p.place]) c[p.place] = (c[p.place] || 0) + 1; }); return c; }, [items]);
  const total = Object.values(count).reduce((a, b) => a + b, 0);
  return (
    <section className="campus-card" aria-labelledby="campus-h">
      <div className="campus-top"><span><b id="campus-h">Found on campus</b><small>{loading ? "Checking the desk…" : failed ? "Couldn't check the desk. Try again in a moment." : total ? `${total} item${total > 1 ? "s" : ""} waiting at the desk · tap a place` : "Nothing waiting right now"}</small></span><Icon name="explore" /></div>
      <div className="campus-stage" data-tilt>
        <div className="plane">
          <svg viewBox="0 0 360 260" aria-hidden="true" preserveAspectRatio="none">
            <defs><pattern id="grass" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#ffffff" opacity=".08" /></pattern></defs>
            <rect width="360" height="260" rx="18" fill="url(#grass)" />
            <path d="M20 100 C 90 92 150 110 200 96 S 320 80 345 92" className="road" /><path d="M140 20 C 150 90 130 160 150 245" className="road" />
            <path d="M240 18 C 250 100 236 180 250 248" className="road thin" /><path d="M20 172 C 120 165 220 182 345 170" className="road thin" />
          </svg>
          {Object.entries(SPOTS).map(([n, [x, y]], i) => (
            <span key={n} className={"bld" + (count[n] ? " has" : "")} style={{ ...pct(x, y), "--h": `${10 + (i % 3) * 4}px` }} aria-hidden="true"><span className="roof" /></span>
          ))}
          {Object.entries(SPOTS).map(([n, [x, y]], i) => {
            const k = count[n] || 0;
            return (
              <button key={n} className={"pin" + (k ? " has" : "")} style={{ ...pct(x, y), "--i": i }} disabled={!k}
                      onClick={() => nav("/search?place=" + encodeURIComponent(n))} aria-label={k ? `${n}: ${k} item${k > 1 ? "s" : ""} found. Show them` : `${n}: nothing found`}>
                <span className="pop">{k > 0 && <span className="n">{k}</span>}<span className="lbl">{n.replace(" Building", "")}</span></span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// a real 3D luggage tag hanging on a string: it sways and slowly turns to show both sides (front: tag number, back: campus)
export function HangingTag() {
  return (
    <div className="hang" aria-hidden="true">
      <span className="string" />
      <div className="tag3d">
        <div className="face front"><span className="eye" /><small>FOUND</small><b>LF-0001</b><i>Lost &amp; Found desk</i></div>
        <div className="face back"><span className="eye" /><small>FAST</small><b>Campus</b><i>Chiniot-Faisalabad</i></div>
      </div>
    </div>
  );
}
export function Radar({ text = "Searching…", blips = 3 }) {
  return (
    <div className="radar-wrap" role="status" aria-live="polite">
      <div className="radar" aria-hidden="true">
        <span className="ring r1" /><span className="ring r2" /><span className="ring r3" /><span className="sweep" />
        {Array.from({ length: blips }, (_, i) => <span key={i} className="blip" style={{ "--a": `${70 + i * 115}deg`, "--d": `${28 + i * 9}%`, "--t": `${i * .6}s` }} />)}
        <span className="core"><Icon name="travel_explore" /></span>
      </div>
      <p>{text}</p>
    </div>
  );
}
