// S-03 Set new password – opened from the reset email. States: set new password, mismatch / too short, loading,
// changed (closure, Golden Rule 4), link expired (says what to do next, Nielsen #9).
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { setNewPassword } from "../data/api.js";
import Wave from "../components/Wave.jsx";
import { Btn, Icon, Banner, StateCard } from "../components/ui.jsx";

const linkError = () => /error=|error_code=/.test(window.location.hash + window.location.search);

export default function ResetPassword() {
  const nav = useNavigate();
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [show, setShow] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [expired, setExpired] = useState(linkError);
  async function submit(e) {
    e.preventDefault(); if (busy) return; setErr("");
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    if (pw !== pw2) return setErr("The two passwords don't match. Type the same password twice.");
    setBusy(true);
    try { await setNewPassword(pw); setDone(true); }
    catch (x) { if (/session|auth|expired|jwt/i.test(x.message)) setExpired(true); else setErr(x.message === "offline" ? "You're offline. Connect to the internet first." : x.message); }
    finally { setBusy(false); }
  }
  return (
    <main className="auth">
      <Wave seed={41} height={250} short />
      {expired ? (
        <div className="form enter">
          <div><h1>Link expired</h1><span className="underline" /></div>
          <StateCard icon="link_off" tone="error" title="This reset link no longer works" body="Reset links work once and for one hour. Ask for a new one – it takes a few seconds." />
          <div style={{ marginTop: "auto" }} className="stack"><Btn block onClick={() => nav("/forgot")}>Send a new link</Btn><Btn block kind="secondary" onClick={() => nav("/login")}>Back to sign in</Btn></div>
        </div>
      ) : done ? (
        <div className="form enter">
          <div><h1>Password changed</h1><span className="underline" /></div>
          <StateCard icon="task_alt" title="All set" body="Use your new password next time you sign in." />
          <div style={{ marginTop: "auto" }}><Btn block onClick={() => nav("/home", { replace: true })}>Continue<Icon name="arrow_forward" size={20} /></Btn></div>
        </div>
      ) : (
        <form className="enter" onSubmit={submit} noValidate>
          <div><h1>Set a new password</h1><span className="underline" /></div>
          <p className="muted">Use at least 8 characters. You'll use it next time you sign in.</p>
          {["New password", "Type it again"].map((label, i) => (
            <div className={"ufield" + (err && (i === 1 || pw.length < 8) ? " invalid" : "")} key={label}>
              <label htmlFor={"np" + i}>{label}</label>
              <div className="uline"><Icon name="lock" />
                <input id={"np" + i} type={show ? "text" : "password"} autoComplete="new-password" value={i ? pw2 : pw} onChange={(e) => { (i ? setPw2 : setPw)(e.target.value); setErr(""); }} aria-describedby="np-hint" />
                {i === 0 && <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? "Hide passwords" : "Show passwords"} aria-pressed={show}><Icon name={show ? "visibility_off" : "visibility"} /></button>}
              </div>
              {i === 1 && pw2 && pw === pw2 && pw.length >= 8 && <span className="hint ok"><Icon name="check_circle" /><span>Passwords match</span></span>}
            </div>
          ))}
          {err && <span id="np-hint"><Banner tone="error">{err}</Banner></span>}
          <div style={{ marginTop: "auto" }} className="stack">
            <Btn block type="submit" loading={busy} disabled={!pw || !pw2}>{busy ? "Saving…" : "Save new password"}</Btn>
            <Btn block kind="text" type="button" onClick={() => nav("/login")}>Back to sign in</Btn>
          </div>
        </form>
      )}
    </main>
  );
}
