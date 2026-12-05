// Account – who is signed in, shortcuts, how claims work, help, privacy. "Log out" is the last row of the list, in red with no
// chevron because it is an action, not a page; a dialog confirms it (Nielsen #5 error prevention, Golden Rule 6).
import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut, resetDemo, MODE } from "../data/api.js";
import { Icon, Dialog, Sheet, Banner, Toast, initial, displayName } from "../components/ui.jsx";

const INFO = {
  how: ["How claims work", [["storefront", "Finders hand found items in at the Lost & Found desk."], ["lock", "When you claim, you describe a hidden detail. Only the desk sees it – never the finder."],
    ["fact_check", "The desk compares it with the finder's note and may ask for one more detail."], ["badge", "If it matches, you get a pickup code. Collect the item at the desk with your student card."]]],
  help: ["Help and campus security", [["storefront", "Lost & Found desk: Admin block, ground floor, 9 AM – 4 PM."], ["shield_person", "Campus security: any guard at the main gate can take a found item to the desk."],
    ["schedule", "Claims are usually checked within a day."]]],
  privacy: ["Privacy", [["visibility_off", "Your phone number and email are never shown to other students."], ["lock", "Hidden details you write are read only by the Lost & Found desk."],
    ["verified_user", "Only students with a nu.edu.pk email can use the app."]]],
};

export default function Account({ user, admin, onLogout }) {
  const nav = useNavigate(); const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false); const [info, setInfo] = useState(null); const [toast, setToast] = useState("");
  const close = useCallback(() => setAsk(false), []); const closeInfo = useCallback(() => setInfo(null), []);
  async function logout() { setBusy(true); try { await signOut(); } catch {} onLogout(); }
  const Row = ({ icon, label, to, onClick }) => to
    ? <Link to={to} className="lrow"><Icon name={icon} /><span className="grow">{label}</span><Icon name="chevron_right" className="go" /></Link>
    : <button className="lrow" onClick={onClick}><Icon name={icon} /><span className="grow">{label}</span><Icon name="chevron_right" className="go" /></button>;
  return (
    <main className="page stack enter" style={{ gap: 16 }}>
      <div className="header"><h1 className="grow">Account</h1></div>
      <div className="profile">
        <span className="avatar" aria-hidden="true">{initial(user)}</span>
        <span className="grow" style={{ minWidth: 0 }}><b style={{ textTransform: "capitalize" }}>{displayName(user)}</b><small>{user?.email} · {admin ? "Lost & Found desk" : "Student"}</small></span>
      </div>
      {admin && <Link to="/desk" className="desk-link"><span className="tile"><Icon name="verified_user" /></span><span className="grow"><b>Lost &amp; Found desk</b><small>Claims to review</small></span><Icon name="chevron_right" /></Link>}
      <nav className="list" aria-label="Account">
        <Row icon="notifications" label="Notifications" to="/notifications" />
        <Row icon="inventory_2" label="My posts" to="/activity" />
        <Row icon="fact_check" label="How claims work" onClick={() => setInfo("how")} />
        <Row icon="support_agent" label="Help and campus security" onClick={() => setInfo("help")} />
        <Row icon="lock" label="Privacy" onClick={() => setInfo("privacy")} />
        <button className="lrow danger" onClick={() => setAsk(true)}><Icon name="logout" /><span className="grow">Log out</span></button>
      </nav>
      {MODE === "mock" && <button className="linklike" style={{ alignSelf: "center", color: "var(--ink2)" }} onClick={() => { resetDemo(); setToast("Demo data reset"); setTimeout(() => (location.href = "/welcome"), 900); }}>Reset demo data</button>}
      <p className="caption muted center">Lost &amp; Found · FAST NUCES Chiniot-Faisalabad · v1.0</p>
      {ask && <Dialog title="Log out?" body="You'll need your university email and password to sign in again." action="Log out" danger busy={busy} onCancel={close} onAction={logout} />}
      {info && <Sheet title={INFO[info][0]} onClose={closeInfo}>
        <ol className="timeline" style={{ marginBottom: 6 }}>{INFO[info][1].map(([ic, t], i) => <li key={i}><span className="dot"><Icon name={ic} /></span><span className="small" style={{ paddingTop: 6 }}>{t}</span></li>)}</ol>
        {info === "how" && <Banner tone="info">This keeps items safe: a finder can't pass an item to a friend.</Banner>}
      </Sheet>}
      {toast && <Toast text={toast} onDone={() => setToast("")} />}
    </main>
  );
}
