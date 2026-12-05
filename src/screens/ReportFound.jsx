// S-05 Report a found item (Bushra, T2) – Version B, 3 steps: 1 Photo · 2 What and where · 3 Hand it in.
// The photo is required (FR-03, checked again by the database); each step checks its own fields before Next (Golden Rule 5);
// leaving with answers asks first (Golden Rule 6). States: default, error (no photo / missing field / photo failed), loading, success.
import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPost, isoDay } from "../data/api.js";
import { Field, Btn, Banner, Icon, Dialog, useUnsaved, useOnline, fmtTime } from "../components/ui.jsx";
import { StepHeader, CategoryTiles, PlacePicker, Review } from "../components/Steps.jsx";

// reads the picked image and shrinks it to 640 px so it can be saved; a file that is not an image or is too big fails
export function PhotoPicker({ value, onChange, failed, onFail, optional, error }) {
  const inp = useRef(null);
  function pick(e) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { onFail?.(); return; }
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); onChange(c.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = () => { URL.revokeObjectURL(url); onFail?.(); };
    img.src = url;
  }
  const bad = failed || error;
  return (
    <>
      <input ref={inp} type="file" accept="image/*" className="sr" onChange={pick} tabIndex={-1} aria-hidden="true" />
      <button type="button" className={"photo" + (optional ? " small" : "") + (bad ? " err" : "")} onClick={() => inp.current.click()}
              aria-label={value ? "Change photo" : failed ? "Photo didn't upload. Tap to try again" : optional ? "Add a photo (optional)" : "Take or upload a photo"} aria-describedby="photo-hint">
        {value ? <><img src={value} alt="Chosen photo" /><span className="change"><Icon name="edit" size={16} />Change</span></>
          : <span className="ph"><Icon name={failed ? "error" : "add_a_photo"} /><b>{failed ? "Photo didn't upload" : optional ? "Add a photo (optional)" : "Take or upload a photo"}</b>
              <span className="caption">{failed ? "Use a JPG or PNG under 10 MB. Tap to try again." : "JPG or PNG, up to 10 MB"}</span></span>}
      </button>
    </>
  );
}

const LABELS = ["Photo", "What and where", "Hand it in"];
const nowTime = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
export default function ReportFound() {
  const nav = useNavigate(); const online = useOnline();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ photo: null, category: "", title: "", place: "", date: isoDay(), time: nowTime(), description: "", secret: "", handIn: false });
  const [photoFail, setPhotoFail] = useState(false); const [err, setErr] = useState({}); const [busy, setBusy] = useState(false); const [server, setServer] = useState(""); const [ask, setAsk] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF(s => ({ ...s, [k]: v })); setErr(s => ({ ...s, [k]: undefined })); };
  const dirty = !!(f.photo || f.title || f.place || f.description || f.secret || f.category);
  useUnsaved(dirty && !busy);
  const close = useCallback(() => setAsk(false), []);
  const exit = () => (dirty ? setAsk(true) : nav(-1));

  function check(n) {
    const v = {};
    if (n === 1 && !f.photo) v.photo = "Add a photo so the owner can recognise the item.";
    if (n === 2 && !f.category) v.category = "Choose a category.";
    if (n === 2 && f.title.trim().length < 2) v.title = "Name the item so we can match it, e.g. “White earbuds case”.";
    if (n === 2 && !f.place.trim()) v.place = "Choose where you found it.";
    if (n === 2 && (!f.date || f.date > isoDay())) v.date = "Choose today or an earlier date.";
    if (n === 3 && !f.handIn) v.handIn = "Tick this to confirm you'll hand it in at the desk.";
    setErr(v);
    if (Object.keys(v).length) setTimeout(() => document.querySelector("[aria-invalid='true'], .field.invalid button, .photo.err")?.focus(), 0);
    return !Object.keys(v).length;
  }
  const next = (e) => { e.preventDefault(); if (check(step)) { setStep(step + 1); window.scrollTo({ top: 0 }); } };
  async function submit(e) {
    e.preventDefault(); if (busy || !check(3)) return; setServer(""); setBusy(true);
    try { const p = await createPost("found", f); nav("/report/found/done/" + p.id, { replace: true, state: { post: p } }); }
    catch (x) { setServer(x.message === "offline" ? "You're offline. Your post is kept – send it when you're back online." : "Couldn't post the item. Your answers are kept – try again."); setBusy(false); }
  }
  const n = Object.values(err).filter(Boolean).length;
  return (
    <main className="page" style={{ paddingTop: 16 }}>
      <StepHeader title="Report a found item" step={step} label={LABELS[step - 1]} onBack={() => { setErr({}); setStep(step - 1); }} onExit={exit} />
      <form onSubmit={step < 3 ? next : submit} noValidate className="stack enter flow" key={step} style={{ gap: 16, marginTop: 16 }}>
        {step === 1 && <>
          <div><p className="step-title">Add a photo of the item</p><p className="muted small" style={{ marginTop: 4 }}>A clear photo helps the owner recognise it. Cover any ID or card numbers.</p></div>
          <div className={"field" + (err.photo ? " invalid" : "")}>
            <PhotoPicker value={f.photo} failed={photoFail} error={!!err.photo} onFail={() => setPhotoFail(true)} onChange={(photo) => { setPhotoFail(false); setErr(s => ({ ...s, photo: undefined })); setF(s => ({ ...s, photo })); }} />
            {err.photo && <span className="hint err" id="photo-hint" role="alert"><Icon name="error" /><span>{err.photo}</span></span>}
          </div>
          <Banner tone="info">Keep the item safe – you'll hand it in at the Lost &amp; Found desk after posting.</Banner>
        </>}
        {step === 2 && <>
          <CategoryTiles value={f.category} onChange={(category) => { setF(s => ({ ...s, category })); setErr(s => ({ ...s, category: undefined })); }} error={err.category} />
          <Field id="name" label="Name it" error={err.title} icon="edit"><input id="name" value={f.title} onChange={set("title")} placeholder="e.g. White earbuds case" maxLength={80} aria-invalid={!!err.title} /></Field>
          <PlacePicker label="Found at" value={f.place} onChange={(place) => { setF(s => ({ ...s, place })); setErr(s => ({ ...s, place: undefined })); }} error={err.place} />
          <div className="btn-row" style={{ alignItems: "flex-start" }}>
            <Field id="date" label="Date" error={err.date} icon="calendar_today"><input id="date" type="date" value={f.date} max={isoDay()} onChange={set("date")} aria-invalid={!!err.date} /></Field>
            <Field id="time" label="Time" icon="schedule"><input id="time" type="time" value={f.time} onChange={set("time")} /></Field>
          </div>
        </>}
        {step === 3 && <>
          <div className="card row" style={{ gap: 12 }}><span className="tile" style={{ width: 46, height: 46, borderRadius: 12, background: "var(--tint)", color: "var(--navy)", display: "grid", placeItems: "center", flex: "none" }}><Icon name="storefront" /></span>
            <span><b style={{ display: "block" }}>Lost &amp; Found desk</b><span className="caption muted">Admin block, ground floor · 9 AM – 4 PM</span></span></div>
          <div className={"field" + (err.handIn ? " invalid" : "")}>
            <label className="check"><input type="checkbox" checked={f.handIn} onChange={(e) => { setF(s => ({ ...s, handIn: e.target.checked })); setErr(s => ({ ...s, handIn: undefined })); }} aria-invalid={!!err.handIn} />I'll hand it in at the desk today</label>
            {err.handIn && <span className="hint err" role="alert"><Icon name="error" /><span>{err.handIn}</span></span>}
          </div>
          <Field id="desc" label="Note for everyone" optional="(public)" multi count={`${f.description.length} / 300`}>
            <textarea id="desc" value={f.description} onChange={set("description")} maxLength={300} placeholder="e.g. Found on a bench near Lab 3." style={{ minHeight: 80 }} />
          </Field>
          <Field id="secret" label="Hidden note for the desk" optional="(only the desk sees it)" multi help="Keep hidden details here, not in the public note – the desk uses them to check claims.">
            <textarea id="secret" value={f.secret} onChange={set("secret")} maxLength={300} placeholder="Something only the owner would know" style={{ minHeight: 80 }} />
          </Field>
          <Review rows={[["What", f.title], ["Category", f.category], ["Where", f.place], ["When", new Date(f.date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + (f.time ? ", " + fmtTime(f.time) : "")]]} />
        </>}
        {n > 1 && <Banner tone="error">{n} fields need your attention. Fill them in, then tap {step < 3 ? "Next" : "Post item"}.</Banner>}
        {!online && step === 3 && <Banner tone="warning">You're offline. Your answers are kept – post when you're back online.</Banner>}
        {server && <Banner tone="error">{server}</Banner>}
        <div className="btn-row" style={{ marginTop: 8 }}>
          {step > 1 && <Btn kind="secondary" type="button" onClick={() => { setErr({}); setStep(step - 1); }} disabled={busy}>Back</Btn>}
          {step < 3 ? <Btn type="submit" disabled={photoFail && step === 1}>Next</Btn> : <Btn type="submit" loading={busy} disabled={!online}>{busy ? "Posting…" : "Post item"}</Btn>}
        </div>
      </form>
      {ask && <Dialog title="Leave this report?" body="Your photo and answers will be lost." cancel="Keep editing" action="Leave" danger onCancel={close} onAction={() => nav(-1)} />}
    </main>
  );
}
