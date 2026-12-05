// S-01 Welcome – first screen when signed out. Two clear choices only (Hick's law); the primary is "Create account"
// because a first-time student has no account yet; "Sign in" is the secondary, same size and place (Fitts's law).
import { useLocation, useNavigate } from "react-router-dom";
import Wave from "../components/Wave.jsx";
import { Btn, Icon } from "../components/ui.jsx";

export default function Welcome() {
  const nav = useNavigate(); const from = useLocation().state?.from;
  const go = (mode) => nav("/login" + (mode === "up" ? "?mode=up" : ""), { state: from ? { from } : undefined });
  return (
    <main className="welcome">
      <Wave big seed={31} height={470} />
      <div className="body enter">
        <h1>Welcome!</h1>
        <p className="muted" style={{ maxWidth: 300 }}>Find lost items or post what you found on campus. The Lost &amp; Found desk checks every claim.</p>
        <div className="btns">
          <Btn block onClick={() => go("up")}>Create account</Btn>
          <Btn block kind="secondary" onClick={() => go("in")}>Sign in</Btn>
          <p className="trust" style={{ justifyContent: "center", marginTop: 4 }}><Icon name="verified_user" />Only FAST students with a nu.edu.pk email</p>
        </div>
      </div>
    </main>
  );
}
