// Version B of the report forms (chosen in Section 3.4): three short steps instead of one long form.
// A progress bar and "Step 1 of 3" show where you are (Nielsen #1); Back goes to the previous step, not out of the form
// (Nielsen #3); categories are tap-to-choose tiles (Hick's law, recognition rather than recall); leaving with answers asks first.
import { lazy, Suspense, useCallback, useState } from "react";
import { CATEGORIES, PLACES } from "../data/seed.js";
import { Icon, Field, catStyle } from "./ui.jsx";
const MapSheet = lazy(() => import("./MapSheet.jsx"));

export function StepHeader({ title, step, total = 3, label, onBack, onExit }) {
  return (
    <header>
      <div className="topbar">
        <button className="icon-btn" onClick={step > 1 ? onBack : onExit} aria-label={step > 1 ? "Previous step" : "Close"}><Icon name={step > 1 ? "arrow_back" : "close"} /></button>
        <h1 className="ellipsis">{title}</h1>
      </div>
      <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={`Step ${step} of ${total}`}>
        {Array.from({ length: total }, (_, i) => <span key={i} className={i < step ? "on" : ""} />)}
      </div>
      <p className="step-label" aria-live="polite">Step {step} of {total} · {label}</p>
    </header>
  );
}

const SHORT = { "Phone or wallet": "Phone, wallet", "Student RFID card": "ID card", "Charger or cable": "Charger" };
export function CategoryTiles({ value, onChange, error }) {
  return (
    <div className={"field" + (error ? " invalid" : "")}>
      <span className="label" id="cat-l">Category</span>
      <div className="cats" role="radiogroup" aria-labelledby="cat-l">
        {CATEGORIES.map(c => { const on = c === value; return (
          <button key={c} type="button" role="radio" aria-checked={on} className="cat-tile" onClick={() => onChange(c)}>
            <Icon name={catStyle(c)[2]} />{SHORT[c] || c}{on && <span className="ok" aria-hidden="true"><Icon name="check" /></span>}
          </button>); })}
      </div>
      {error && <span className="hint err" role="alert"><Icon name="error" /><span>{error}</span></span>}
    </div>
  );
}

// place: pick a campus place from the list (recognition, same names everywhere) or choose "Somewhere else" and type it
export function PlacePicker({ label, value, onChange, error, quick }) {
  const known = PLACES.includes(value); const [other, setOther] = useState(!!value && !known);
  const [map, setMap] = useState(false); const close = useCallback(() => setMap(false), []);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <Field id="place" label={label} error={!other ? error : undefined} icon="location_on" trail={<Icon name="expand_more" />}>
        <select id="place" value={other ? "__other" : value} onChange={(e) => { if (e.target.value === "__other") { setOther(true); onChange(""); } else { setOther(false); onChange(e.target.value); } }} aria-invalid={!!error && !other}>
          <option value="" disabled>Choose a campus place</option>
          {PLACES.map(p => <option key={p} value={p}>{p}</option>)}
          <option value="__other">Somewhere else…</option>
        </select>
      </Field>
      {quick && <div className="field"><span className="label" id="qp-l" style={{ fontWeight: 500, color: "var(--ink2)", fontSize: 13 }}>Quick picks</span>
        <div className="pills" role="group" aria-labelledby="qp-l">{PLACES.slice(0, 7).map(p => { const on = value === p; return (
          <button key={p} type="button" className="pill" aria-pressed={on} onClick={() => { setOther(false); onChange(p); }}>{on && <Icon name="check" />}{p}</button>); })}</div></div>}
      {other && <Field id="place-other" label="Where exactly?" error={error} help="e.g. Parking near the main gate">
        <input id="place-other" value={value} onChange={(e) => onChange(e.target.value)} maxLength={60} autoFocus aria-invalid={!!error} />
      </Field>}
      <button type="button" className="linklike" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 4 }} onClick={() => setMap(true)}><Icon name="map" size={18} />See the campus map</button>
      {map && <Suspense fallback={null}><MapSheet place={value} title="Campus map" onClose={close} /></Suspense>}
    </div>
  );
}

export function Review({ rows }) {
  return (
    <div className="card review"><b style={{ fontWeight: 700 }}>Check before you send</b>
      <dl>{rows.filter(r => r[1]).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}
