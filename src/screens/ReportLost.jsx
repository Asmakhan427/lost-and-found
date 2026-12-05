// S-06 Report a lost item (Bushra, T1) – Version B, 3 steps: 1 What · 2 Where and when · 3 Details.
// Each step checks its own fields before Next, with the same messages as Section 5. Leaving with answers asks first.
import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPost, isoDay } from "../data/api.js";
import { Field, Btn, Banner, Icon, Dialog, useUnsaved, useOnline, fmtTime } from "../components/ui.jsx";
import { StepHeader, CategoryTiles, PlacePicker, Review } from "../components/Steps.jsx";
import { PhotoPicker } from "./ReportFound.jsx";

const LABELS = ["What", "Where and when", "Details"];
export default function ReportLost() {
  const nav = useNavigate(); const online = useOnline();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ category: "", title: "", place: "", date: isoDay(), time: "", description: "", secret: "", photo: null });
  const [err, setErr] = useState({}); const [busy, setBusy] = useState(false); const [server, setServer] = useState(""); const [ask, setAsk] = useState(false); const [photoFail, setPhotoFail] = useState(false);
  const set = (k) => (e) => { const v = e.target.value; setF(s => ({ ...s, [k]: v })); setErr(s => ({ ...s, [k]: undefined })); };
  const dirty = !!(f.title || f.place || f.description || f.secret || f.photo || f.category);
  useUnsaved(dirty && !busy);
  const close = useCallback(() => setAsk(false), []);
  const exit = () => (dirty ? setAsk(true) : nav(-1));

  function check(n) {
    const v = {};
    if (n === 1 && !f.category) v.category = "Choose a category.";
    if (n === 1 && f.title.trim().length < 2) v.title = "Name the item so we can match it.";
    if (n === 2 && !f.place.trim()) v.place = "Tell us where you last had it.";
    if (n === 2 && (!f.date || f.date > isoDay())) v.date = "Choose today or an earlier date.";
    setErr(v);
    if (Object.keys(v).length) setTimeout(() => document.querySelector("[aria-invalid='true'], .field.invalid button")?.focus(), 0);
    return !Object.keys(v).length;
  }
  const next = (e) => { e.preventDefault(); if (check(step)) { setStep(step + 1); window.scrollTo({ top: 0 }); } };
  async function submit(e) {
    e.preventDefault(); if (busy) return; setServer(""); setBusy(true);
    try { const p = await createPost("lost", f); nav("/report/lost/done/" + p.id, { replace: true, state: { post: p } }); }
    catch (x) { setServer(x.message === "offline" ? "You're offline. Your report is kept – send it when you're back online." : "Couldn't submit your report. Your answers are kept – try again."); setBusy(false); }
  }
  const n = Object.values(err).filter(Boolean).length;
  return (
    <main className="page" style={{ paddingTop: 16 }}>
      <StepHeader title="Report a lost item" step={step} label={LABELS[step - 1]} onBack={() => { setErr({}); setStep(step - 1); }} onExit={exit} />
      <form onSubmit={step < 3 ? next : submit} noValidate className="stack enter flow" key={step} style={{ gap: 16, marginTop: 16 }}>
        {step === 1 && <>
          <p className="step-title">What did you lose?</p>
          <CategoryTiles value={f.category} onChange={(category) => { setF(s => ({ ...s, category })); setErr(s => ({ ...s, category: undefined })); }} error={err.category} />
          <Field id="what" label="Name it" error={err.title} icon="edit">
            <input id="what" value={f.title} onChange={set("title")} placeholder="e.g. Blue water bottle" maxLength={80} aria-invalid={!!err.title} />
          </Field>
          <Field id="brand" label="Colour or brand" optional="(optional)" icon="palette">
            <input id="brand" value={f.description} onChange={set("description")} placeholder="e.g. Blue, Milton" maxLength={60} />
          </Field>
        </>}
        {step === 2 && <>
          <p className="step-title">Where did you last have it?</p>
          <PlacePicker quick label="Place" value={f.place} onChange={(place) => { setF(s => ({ ...s, place })); setErr(s => ({ ...s, place: undefined })); }} error={err.place} />
          <div className="btn-row" style={{ alignItems: "flex-start" }}>
            <Field id="date" label="Date lost" error={err.date} icon="calendar_today"><input id="date" type="date" value={f.date} max={isoDay()} onChange={set("date")} aria-invalid={!!err.date} /></Field>
            <Field id="time" label="About when" optional="(optional)" icon="schedule"><input id="time" type="time" value={f.time} onChange={set("time")} /></Field>
          </div>
        </>}
        {step === 3 && <>
          <Field id="secret" label="Hidden detail" optional="(only the desk sees it)" multi count={`${f.secret.length} / 300`} help="This helps the desk check claims – a sticker, a dent, something kept inside.">
            <textarea id="secret" value={f.secret} onChange={set("secret")} maxLength={300} placeholder="e.g. Cat sticker on the side, small dent at the bottom." style={{ minHeight: 80 }} />
          </Field>
          <div className="field"><span className="label">Photo <span className="opt">(optional)</span></span>
            <PhotoPicker optional value={f.photo} failed={photoFail} onFail={() => setPhotoFail(true)} onChange={(photo) => { setPhotoFail(false); setF(s => ({ ...s, photo })); }} /></div>
          <Banner tone="info">We'll tell you as soon as a matching item is posted.</Banner>
          <Review rows={[["Category", f.category], ["What", f.title], ["Colour or brand", f.description], ["Where", f.place], ["When", new Date(f.date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + (f.time ? ", " + fmtTime(f.time) : "")]]} />
          <p className="hint" style={{ justifyContent: "center" }}><Icon name="lock" /><span>Your phone number and email stay hidden.</span></p>
        </>}
        {n > 1 && <Banner tone="error">{n} fields need your attention. Fill them in, then tap Next.</Banner>}
        {!online && step === 3 && <Banner tone="warning">You're offline. Your answers are kept – submit when you're back online.</Banner>}
        {server && <Banner tone="error">{server}</Banner>}
        <div className="btn-row" style={{ marginTop: 8 }}>
          {step > 1 && <Btn kind="secondary" type="button" onClick={() => { setErr({}); setStep(step - 1); }} disabled={busy}>Back</Btn>}
          {step < 3 ? <Btn type="submit">Next</Btn> : <Btn type="submit" loading={busy} disabled={!online}>{busy ? "Submitting…" : "Submit report"}</Btn>}
        </div>
      </form>
      {ask && <Dialog title="Leave this report?" body="Your answers will be lost." cancel="Keep editing" action="Leave" danger onCancel={close} onAction={() => nav(-1)} />}
    </main>
  );
}
