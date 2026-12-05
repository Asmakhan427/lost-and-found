// S-13 Lost & Found desk (admins only). The desk – never the finder – checks each claim, so an item cannot be passed to a friend.
// Review puts who is claiming first, then the item, the finder's hidden note and the claimant's answer one under the other,
// so the desk compares them without remembering anything (recognition rather than recall, Nielsen #6; Golden Rule 8).
// Every decision asks first (Golden Rule 6); approving gives the student a pickup code. States: list, empty, loading, error,
// review, ask for detail, reject, approved (pickup code), collected.
import { useCallback, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { deskClaims, deskClaim, reviewClaim, askForDetail, relTime, signOut, tagId } from "../data/api.js";
import { TopBar, Icon, Btn, StateCard, Dialog, Badge, Banner, Segment, SuccessTop, Loading, Stagger, Skeleton, catStyle, Toast, useLoad } from "../components/ui.jsx";
import { Ticket, Stamp } from "../components/Signature.jsx";

const inTab = (c, t) => (t === "done" ? c.status !== "sent" : c.status === "sent");
const LABEL = { sent: ["claimed", "Claimed"], approved: ["waiting", "Waiting for pickup"], rejected: ["rejected", "Rejected"], collected: ["collected", "Collected"] };
const who = (c) => (c.claimant_email || "Student").split("@")[0];
const since = (c) => (c.created_at ? relTime(new Date(c.created_at).getTime()).replace(" ago", "") : "");

function ItemRow({ post }) {
  const [bg, fg, ic] = catStyle(post?.category);
  return (
    <div className="row" style={{ gap: 12 }}>
      <span style={{ width: 46, height: 46, borderRadius: 12, background: bg, color: fg, display: "grid", placeItems: "center", flex: "none", overflow: "hidden" }}>{post?.photo ? <img src={post.photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name={post?.icon || ic} />}</span>
      <span className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: "block", fontWeight: 600 }}>{post?.title || "Item"}</b><span className="caption muted">{tagId(post)} · {post?.place}</span></span>
    </div>
  );
}

export function DeskQueue({ onLogout }) {
  const [sp, setSp] = useSearchParams(); const tab = sp.get("tab") === "done" ? "done" : "sent";
  const { loading, data, error, retry } = useLoad(deskClaims, []);
  const [ask, setAsk] = useState(false); const close = useCallback(() => setAsk(false), []);
  const list = data ? data.filter(c => inTab(c, tab)) : []; const n = data ? data.filter(c => c.status === "sent").length : 0;
  return (
    <main className="page stack enter" style={{ gap: 14 }}>
      <div className="header"><div className="grow"><p className="greet">Lost &amp; Found desk</p><h1 style={{ fontSize: 24 }}>Claims to review</h1></div>
        <button className="icon-btn" onClick={() => setAsk(true)} aria-label="Log out"><Icon name="logout" /></button></div>
      <Segment label="Claims" value={tab} onChange={(k) => setSp(k === "done" ? { tab: "done" } : {}, { replace: true })} items={[["sent", n ? `To review · ${n}` : "To review"], ["done", "Done"]]} />
      {tab === "sent" && n > 0 && <Banner tone="info">Check each answer against the finder's hidden note before you approve.</Banner>}
      {loading ? <Loading text="Loading claims…" n={3} />
      : error ? <StateCard icon="cloud_off" tone="error" title="Couldn't load claims" body="Check your connection and try again."><Btn onClick={retry}>Try again</Btn></StateCard>
      : !list.length ? <StateCard icon="task_alt" title={tab === "sent" ? "All caught up" : "Nothing here yet"} body={tab === "sent" ? "No claims are waiting. New claims will show up here." : "Claims move here after you review them."} />
      : <Stagger>{list.map(c => (
          <article key={c.id} className="desk-card">
            <div className="row" style={{ gap: 10, alignItems: "flex-start" }}><span className="grow" style={{ minWidth: 0 }}><ItemRow post={c.post ? { ...c.post, id: c.post_id } : { id: c.post_id }} /></span><Badge status={LABEL[c.status][0]}>{LABEL[c.status][1]}</Badge></div>
            <div className="who"><span className="avatar sm" aria-hidden="true">{who(c)[0]}</span><span className="grow ellipsis">{who(c)} · {c.status === "sent" ? "waiting " + since(c) : relTime(new Date(c.reviewed_at || c.created_at).getTime())}</span>
              <Link to={"/desk/claim/" + c.id} className="review-btn" aria-label={`${c.status === "sent" ? "Review" : "Open"} claim for ${c.post?.title}`}>{c.status === "sent" ? "Review" : "Open"}<Icon name="chevron_right" size={18} /></Link></div>
          </article>))}</Stagger>}
      <Link to="/home" className="linklike" style={{ alignSelf: "center", marginTop: 8 }}>Open the student app</Link>
      {ask && <Dialog title="Log out?" body="You'll need your email and password to sign in again." action="Log out" danger onCancel={close} onAction={async () => { await signOut().catch(() => {}); onLogout(); }} />}
    </main>
  );
}

const REASONS = ["The detail doesn't match the item", "Not enough detail to be sure", "The item was already returned"];
export function DeskClaim() {
  const { id } = useParams(); const nav = useNavigate();
  const { loading, data: c, error, retry } = useLoad(() => deskClaim(id), [id]);
  const [dlg, setDlg] = useState(null); const [reason, setReason] = useState(REASONS[0]); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false); const [toast, setToast] = useState(null);
  const close = useCallback(() => !busy && setDlg(null), [busy]);
  async function act(fn, done) {
    setBusy(true);
    try { await fn(); setDlg(null); retry(); if (done) setToast({ text: done }); }
    catch (x) { setDlg(null); setToast({ text: x.message === "offline" ? "You're offline. Nothing was changed." : "Couldn't save: " + x.message, tone: "error" }); }
    finally { setBusy(false); }
  }
  const head = <TopBar title={c?.status === "approved" ? "Claim approved" : "Review claim"} onBack={() => nav("/desk")} />;
  if (loading && !c) return <main className="page stack">{head}<Skeleton h={70} r={14} /><Skeleton h={70} r={14} /><Skeleton h={100} r={14} /><Skeleton h={100} r={14} /></main>;
  if (error || !c) return <main className="page stack">{head}<StateCard icon="error" tone="error" title="This claim is not available" body="It may have been removed.">{error && <Btn kind="secondary" onClick={retry}>Try again</Btn>}<Btn onClick={() => nav("/desk")}>Back to claims</Btn></StateCard></main>;

  if (c.status === "approved") return (
    <main className="page stack enter" style={{ gap: 16, minHeight: "calc(100dvh - 60px)" }}>
      {head}
      <SuccessTop title="Pickup code sent" body={`${who(c)} was told to collect the ${c.post?.title?.toLowerCase() || "item"} at the desk.`} />
      <div className="stamped"><Ticket title={c.post?.title || "Item"} sub="Check the student card first" code={c.pickup_code || "—"} /><Stamp word="Approved" tone="green" /></div>
      <Banner tone="info">When the student collects it, mark it as returned so the post closes.</Banner>
      <div className="stack" style={{ marginTop: "auto" }}>
        <Btn block onClick={() => setDlg("collect")}><Icon name="inventory" size={20} />Mark as returned</Btn>
        <Btn block kind="secondary" onClick={() => nav("/desk")}>Back to claims</Btn>
      </div>
      {dlg === "collect" && <Dialog title="Hand it over?" body={`Confirm you checked the student card and pickup code ${c.pickup_code}. The post will close as returned.`} action="Yes, returned" busy={busy} onCancel={close} onAction={() => act(() => reviewClaim(id, "collected"), "Marked as returned. The finder and the owner were told.")} />}
      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </main>
  );

  const asked = c.status === "sent" && c.desk_note;
  return (
    <main className="page stack enter" style={{ gap: 12, minHeight: "calc(100dvh - 60px)" }}>
      {head}
      <div className="card who-card"><span className="avatar md" aria-hidden="true">{who(c)[0]}</span>
        <span className="grow" style={{ minWidth: 0 }}><span className="panel" style={{ padding: 0, boxShadow: "none" }}><span className="lab"><Icon name="person" />Claimed by</span></span>
          <b className="ellipsis" style={{ textTransform: "capitalize" }}>{who(c)}</b><small>{c.claimant_email || "Student"} · {relTime(new Date(c.created_at).getTime())}</small></span></div>
      <div className="card"><ItemRow post={c.post ? { ...c.post, id: c.post_id } : { id: c.post_id }} /></div>
      <div className="panel"><span className="lab"><Icon name="lock" />Finder's hidden note</span><p>{c.secret || <span className="muted">The finder didn't add one. Check the item itself.</span>}</p></div>
      <div className="panel key"><span className="lab"><Icon name="person" />{who(c)}'s answer</span><p style={{ whiteSpace: "pre-line" }}>{c.detail}</p></div>
      {asked && <Banner tone="warning" icon="hourglass_top">You asked: “{c.desk_note.replace(/^More detail needed:\s*/, "")}” – waiting for the student.</Banner>}
      {c.status === "rejected" && <Banner tone="error" icon="block">Rejected{c.desk_note ? `: ${c.desk_note}` : "."}</Banner>}
      {c.status === "collected" && <>
        <div className="stamped"><Ticket title={c.post?.title || "Item"} sub="Handed over at the desk" code={c.pickup_code || "—"} torn /><Stamp word="Returned" tone="green" /></div>
        <Banner tone="success">Collected – the post is closed as returned. The finder and the owner were told.</Banner></>}
      {c.status === "sent" ? <div className="stack" style={{ marginTop: "auto", paddingTop: 12 }}>
          <Btn block onClick={() => setDlg("approve")}><Icon name="check" size={20} />Approve and send pickup code</Btn>
          <div className="btn-row"><Btn kind="secondary" onClick={() => setDlg("ask")}>Ask for detail</Btn><Btn kind="danger" onClick={() => setDlg("reject")}>Reject</Btn></div>
        </div>
        : <Btn block kind="secondary" onClick={() => nav("/desk?tab=done")} style={{ marginTop: "auto" }}>Back to claims</Btn>}

      {dlg === "approve" && <Dialog title="Approve this claim?" body="The student gets a pickup code and is asked to collect the item at the desk with their student card." action="Approve" busy={busy} onCancel={close} onAction={() => act(() => reviewClaim(id, "approved"))} />}
      {dlg === "ask" && <Dialog title="Ask for one more detail" body="The student sees your question in Activity and gets a notification." action="Send question" busy={busy} onCancel={close} onAction={() => q.trim().length >= 5 && act(() => askForDetail(id, q), "Question sent to the student.")}>
        <div className="box multi" style={{ marginTop: 12 }}><label className="sr" htmlFor="ask-q">Your question</label><textarea id="ask-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={150} placeholder="e.g. What colour is the metro card?" style={{ minHeight: 70 }} data-autofocus /></div>
        {q.trim().length > 0 && q.trim().length < 5 && <p className="hint err" style={{ marginTop: 6 }}><Icon name="error" /><span>Write a short question.</span></p>}
      </Dialog>}
      {dlg === "reject" && <Dialog title="Reject this claim?" body="The student will be told the details didn't match. Choose the reason they will see." action="Reject" danger busy={busy} onCancel={close} onAction={() => act(() => reviewClaim(id, "rejected", reason), "Rejected. The student was told why.")}>
        <div role="radiogroup" aria-label="Reason" style={{ marginTop: 10 }}>{REASONS.map(r => <label key={r} className="radio"><input type="radio" name="rs" checked={reason === r} onChange={() => setReason(r)} />{r}</label>)}</div>
      </Dialog>}
      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </main>
  );
}
