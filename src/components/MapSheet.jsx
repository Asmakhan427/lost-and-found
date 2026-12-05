// Real campus map (OpenStreetMap tiles, softened), with an orange pin that drops in and a place label.
// An optional helper, not a main feature. Opens from the report forms and from "Found at" on Item details.
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CAMPUS } from "../data/seed.js";
import { Btn, Sheet, Banner } from "./ui.jsx";

const pinIcon = L.divIcon({ className: "", html: '<span class="pin3d"><span class="head"></span><span class="shade"></span></span>', iconSize: [56, 70], iconAnchor: [28, 66] });
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const labelIcon = (text) => L.divIcon({ className: "", html: `<span class="map-label"><span class="ic">school</span>${esc(text)}</span>`, iconSize: [10, 10], iconAnchor: [0, -6] });

export default function MapSheet({ place, title = "Campus map", onClose }) {
  const box = useRef(null); const [failed, setFailed] = useState(!navigator.onLine);
  useEffect(() => {
    if (failed) return;
    const map = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([CAMPUS.lat, CAMPUS.lng], 17);
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
    let errs = 0; tiles.on("tileerror", () => { if (++errs > 6) setFailed(true); });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.marker([CAMPUS.lat, CAMPUS.lng], { icon: pinIcon, keyboard: false }).addTo(map);
    L.marker([CAMPUS.lat, CAMPUS.lng], { icon: labelIcon(place ? place.replace(/^(Found at|Last seen at) /, "") + " · FAST" : "FAST campus"), keyboard: false, interactive: false }).addTo(map);
    const t = setTimeout(() => map.invalidateSize(), 320);
    return () => { clearTimeout(t); map.remove(); };
  }, [place, failed]);
  return (
    <Sheet title={place || title} onClose={onClose} labelId="map-t" closeLabel="Close map">
      <p className="caption muted" style={{ marginTop: -6, marginBottom: 10 }}>{CAMPUS.name}</p>
      {failed ? <Banner tone="warning">The map can't load right now (no internet). The place name above is enough to find it.</Banner>
        : <div className="map-wrap"><div ref={box} className="real-map" role="img" aria-label={`Map of ${CAMPUS.name}${place ? ", " + place : ""}`} /><span className="map-vignette" aria-hidden="true" /></div>}
      <div className="btn-row" style={{ marginTop: 12 }}>
        <a className="btn secondary" href={`https://www.google.com/maps/search/?api=1&query=${CAMPUS.lat},${CAMPUS.lng}`} target="_blank" rel="noreferrer">Open in Maps</a>
        <Btn onClick={onClose}>Done</Btn>
      </div>
    </Sheet>
  );
}
