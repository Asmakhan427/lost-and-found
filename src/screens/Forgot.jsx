// S-03 Forgot password – enter email → link sent. The email typed on Sign in is carried over (reduce memory load, Golden Rule 8).
// States: enter email, error (not a university email), loading, link sent, offline.
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { sendReset, EMAIL_RULE } from "../data/api.js";
import Wave from "../components/Wave.jsx";
import { Btn, Icon, Banner, StateCard, useOnline } from "../components/ui.jsx";

export default function Forgot() {
  const nav = useNavigate(); const online = useOnline();
  const [email, setEmail] = useState(useLocation().state?.email || "");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false); const [again, setAgain] = useState("");
  const ok = EMAIL_RULE.test(email.trim());
  async function send(e) {
    e?.preventDefault(); if (busy) return; setErr(""); setAgain("");
    if (!ok) { setErr("Use your university email (ending in nu.edu.pk)."); document.getElementById("femail")?.focus(); return; }
    setBusy(true);
    try { await sendReset(email); if (sent) setAgain("We sent the link again."); setSent(true); }
    catch (x) { setErr(x.message === "offline" ? "You're offline. Connect to the internet first." : x.message); }
    finally { setBusy(false); }
  }
  return (
    <main className="auth">
      <Wave seed={23} height={250} short>
        <button className="icon-btn back" onClick={() => nav("/login")} aria-label="Back to sign in"><Icon name="arrow_back" /></button>
      </Wave>
      {sent ? (
        <div className="form enter">
          <div><h1>Check your email</h1><span className="underline" /></div>
          <StateCard icon="mark_email_read" title="Reset link sent" body={`We sent a link to ${email.trim()}. Open it on this device to choose a new password. The link works for one hour.`} />
          {again && <Banner tone="success">{again}</Banner>}{err && <Banner tone="error">{err}</Banner>}
          <div style={{ marginTop: "auto" }} className="stack">
            <Btn block onClick={() => nav("/login")}>Back to sign in</Btn>
            <p className="switch">Didn't get it? <button className="linklike" onClick={send} disabled={busy}>Send again</button></p>
          </div>
        </div>
      ) : (
        <form className="enter" onSubmit={send} noValidate>
          <div><h1>Forgot password?</h1><span className="underline" /></div>
          <p className="muted">Enter your university email. We'll send you a link to choose a new password.</p>
          {!online && <Banner tone="warning">You're offline. Connect to the internet to get a reset link.</Banner>}
          <div className={"ufield" + (err ? " invalid" : "")}>
            <label htmlFor="femail">University email</label>
            <div className="uline"><Icon name="mail" /><input id="femail" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email}
              onChange={(e) => { setEmail(e.target.value); setErr(""); }} placeholder="f24xxxx@cfd.nu.edu.pk" aria-invalid={!!err} aria-describedby="femail-hint" /></div>
            <span className={"hint" + (err ? " err" : ok ? " ok" : "")} id="femail-hint" role={err ? "alert" : undefined}>
              {(err || ok) && <Icon name={err ? "error" : "check_circle"} />}<span>{err || (ok ? "University email recognised" : "The same email you sign in with")}</span></span>
          </div>
          <div style={{ marginTop: "auto" }} className="stack">
            <Btn block type="submit" disabled={!email.trim() || !online} loading={busy}>{busy ? "Sending link…" : "Send reset link"}</Btn>
            <p className="switch">Remembered it? <button type="button" className="linklike" onClick={() => nav("/login")}>Sign in</button></p>
          </div>
        </form>
      )}
    </main>
  );
}
