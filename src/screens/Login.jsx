// S-03 Sign in / Sign up (Asma). Navy wave header, underline fields, orange underline under the title.
// Live check of the university email (prevent errors, Golden Rule 5); show/hide password (user control, Nielsen #3);
// one primary button that stays disabled until the form can be sent; errors in words under the field (Nielsen #9).
// States: default, error, loading, offline, sign-up success ("Check your email"), session expired.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { signIn, signUp, resendVerify, checkLogin, EMAIL_RULE } from "../data/api.js";
import Wave from "../components/Wave.jsx";
import { Btn, Icon, Banner, StateCard, useOnline } from "../components/ui.jsx";

function UField({ id, label, icon, error, ok, hint, children }) {
  return (
    <div className={"ufield" + (error ? " invalid" : "")}>
      <label htmlFor={id}>{label}</label>
      <div className="uline"><Icon name={icon} />{children}</div>
      {(error || hint) && <span className={"hint" + (error ? " err" : ok ? " ok" : "")} id={id + "-hint"} role={error ? "alert" : undefined}>
        {(error || ok) && <Icon name={error ? "error" : "check_circle"} />}<span>{error || hint}</span></span>}
    </div>
  );
}

export default function Login({ onLogin, expired }) {
  const nav = useNavigate(); const online = useOnline(); const from = useLocation().state?.from;
  const [sp, setSp] = useSearchParams(); const up = sp.get("mode") === "up";
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errs, setErrs] = useState({}); const [touched, setTouched] = useState(false); const [busy, setBusy] = useState(false);
  const [server, setServer] = useState(""); const [sent, setSent] = useState(""); const [note, setNote] = useState("");
  const form = useRef(null);
  useEffect(() => { setErrs({}); setTouched(false); setServer(""); setSent(""); setNote(""); }, [up]);

  const emailOk = EMAIL_RULE.test(email.trim());
  const emailTyped = email.includes("@") && email.trim().length > 4;
  const empty = !email.trim() || !pw || (up && !name.trim());

  function validate() {
    const v = checkLogin(email, pw);
    if (up && name.trim().length < 2) v.name = "Enter your full name.";
    if (!up && v.password) delete v.password;             // signing in: any length the account already has
    if (!up && !pw) v.password = "Enter your password.";
    return v;
  }
  async function submit(e) {
    e.preventDefault(); if (busy) return;
    setTouched(true); setServer("");
    const v = validate(); setErrs(v);
    if (Object.keys(v).length) { setTimeout(() => form.current?.querySelector("[aria-invalid='true']")?.focus(), 0); return; }
    setBusy(true);
    try {
      if (up) { const r = await signUp(email, pw, name); if (r === "ready") { setSp({}); setNote("Account created. You can sign in now."); } else setSent(email.trim()); }
      else { const u = await signIn(email, pw, remember); onLogin(u); nav(from || "/home", { replace: true }); }
    } catch (err) {
      setServer(err.message === "offline" ? "You're offline. Connect to the internet to " + (up ? "sign up." : "sign in.")
        : err.message === "server" ? "Something went wrong on our side. It's not your fault – please try again in a few minutes." : err.message);
    } finally { setBusy(false); }
  }
  async function resend() {
    setServer(""); setNote("");
    try { await resendVerify(sent); setNote("We sent the link again. It can take a minute to arrive."); } catch (x) { setServer(x.message === "offline" ? "You're offline. Connect to the internet first." : x.message); }
  }

  if (sent) return (
    <main className="auth">
      <Wave seed={19} height={260} short />
      <div className="form enter">
        <div><h1>Check your email</h1><span className="underline" /></div>
        <StateCard icon="mark_email_read" title="Verification link sent" body={`We sent a link to ${sent}. Open it on this phone, then sign in.`} />
        {note && <Banner tone="success">{note}</Banner>}{server && <Banner tone="error">{server}</Banner>}
        <div style={{ marginTop: "auto" }} className="stack">
          <Btn block onClick={() => { setSent(""); setSp({}); }}>Back to sign in</Btn>
          <p className="switch">Didn't get it? <button className="linklike" onClick={resend}>Send again</button></p>
        </div>
      </div>
    </main>
  );

  return (
    <main className="auth">
      <Wave seed={up ? 19 : 7} height={up ? 270 : 300} short={up}>
        <button className="icon-btn back" onClick={() => nav("/welcome")} aria-label="Back to welcome"><Icon name="arrow_back" /></button>
      </Wave>
      <form ref={form} onSubmit={submit} noValidate className="enter" key={up ? "up" : "in"}>
        <div><h1>{up ? "Sign up" : "Sign in"}</h1><span className="underline" /></div>
        {expired && !up && <Banner tone="warning" icon="lock_clock">Your session has expired. Sign in again to continue – your posts and claims are safe.</Banner>}
        {!online && <Banner tone="warning">You're offline. Connect to the internet to {up ? "sign up." : "sign in."}</Banner>}
        {note && <Banner tone="success">{note}</Banner>}

        {up && <UField id="name" label="Full name" icon="person" error={touched && errs.name}>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} placeholder="e.g. Asma Khan" aria-invalid={!!(touched && errs.name)} aria-describedby="name-hint" />
        </UField>}
        <UField id="email" label="University email" icon="mail" error={touched && errs.email} ok={emailOk}
          hint={emailOk ? "University email recognised" : emailTyped ? "Use your university email (ending in nu.edu.pk)." : up ? "We'll send a link to verify it" : "Only nu.edu.pk emails"}>
          <input id="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)}
                 placeholder="f24xxxx@cfd.nu.edu.pk" aria-invalid={!!(touched && errs.email)} aria-describedby="email-hint" />
        </UField>
        <UField id="pw" label="Password" icon="lock" error={touched && errs.password} hint={up ? "At least 8 characters" : null}>
          <input id="pw" type={show ? "text" : "password"} autoComplete={up ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)}
                 aria-invalid={!!(touched && errs.password)} aria-describedby="pw-hint" />
          <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}><Icon name={show ? "visibility_off" : "visibility"} /></button>
        </UField>
        {!up && <div className="row between">
          <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Remember me</label>
          <Link to="/forgot" state={{ email }} className="linklike">Forgot password?</Link>
        </div>}

        {server && <Banner tone="error">{server}</Banner>}
        <div style={{ marginTop: "auto", paddingTop: 8 }} className="stack">
          <Btn block type="submit" disabled={empty || !online} loading={busy}>{busy ? (up ? "Creating account…" : "Signing in…") : (up ? "Create account" : "Sign in")}</Btn>
          <p className="switch">{up ? "Already have an account?" : "New here?"} <button type="button" className="linklike" onClick={() => setSp(up ? {} : { mode: "up" }, { replace: true })}>{up ? "Sign in" : "Sign up"}</button></p>
        </div>
      </form>
    </main>
  );
}
