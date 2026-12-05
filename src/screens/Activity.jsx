// S-11 My Posts & Claims (Bushra). Finders hand items in at the Lost & Found desk and are told when an item is returned.
// Claimants follow each claim, see their pickup code, and can answer when the desk asks for more detail.
// A lost report can be closed by its owner ("I found it myself") with Undo (Golden Rule 6: easy reversal).
// States: default, empty, loading, error (both tabs).
import { useCallback, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { myPosts, myClaims, setStatus, addClaimDetail } from "../data/api.js";
import { Ticket } from "../components/Signature.jsx";
import { TagCard, StateCard, Btn, Dialog, Toast, Badge, Icon, Segment, BellButton, PickupCard, Banner, Loading, Stagger, useLoad, useUnread } from "../components/ui.jsx";

const FINDER_HINT = { open: ["storefront", "Hand it in at the Lost & Found desk."], claimed: ["hourglass_top", "Someone claimed it. The desk is checking."], returned: ["check_circle", "Returned to its owner – thank you!"] };
const DESK = { sent: ["sent", "Desk is checking"], approved: ["approved", "Approved"], rejected: ["rejected", "Not approved"], collected: ["collected", "Collected"] };
const STEPS = [["Claim sent", "send"], ["Desk checks", "fact_check"], ["Collect", "storefront"]];
const stepOf = (s) => ({ sent: 1, approved: 2, collected: 3, rejected: 1 }[s] ?? 1);

function ClaimCard({ c, onChanged }) {
  const at = stepOf(c.status); const asking = c.status === "sent" && c.desk_note;
  const [reply, setReply] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function send(e) {
    e.preventDefault(); if (busy) return; setBusy(true); setErr("");
    try { await addClaimDetail(c.id, reply); setReply(""); onChanged("Your answer was sent to the desk."); }
    catch (x) { setErr(x.message === "offline" ? "You're offline. Your answer is kept." : x.message); } finally { setBusy(false); }
  }
  return (
    <article className="stack" style={{ gap: 10 }}>
      <TagCard post={{ ...c.post, id: c.post_id }} to={"/item/" + c.post_id} right={<Badge status={DESK[c.status][0]}>{DESK[c.status][1]}</Badge>}
               meta={`${c.post?.place || ""} · claimed ${c.created_at ? new Date(c.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}`} />
      {c.status === "approved" && <Ticket title="Approved – collect at the desk" sub="Bring your student card" code={c.pickup_code || "—"} />}
      {c.status === "collected" && <Ticket title="Collected – it's back with you" sub="Thanks for using the desk" code={c.pickup_code || "—"} torn />}
      {c.status === "rejected" && <Banner tone="error" icon="info">{c.desk_note || "The desk could not match your detail."} You can ask at the desk if you think this is wrong.</Banner>}
      {asking && <form className="card stack" style={{ gap: 10, boxShadow: "inset 0 0 0 1.5px var(--orange)" }} onSubmit={send}>
        <p className="row" style={{ gap: 8, alignItems: "flex-start" }}><Icon name="help" style={{ color: "var(--orange-ink)" }} /><span><b>The desk needs more detail</b><br /><span className="small muted">{c.desk_note.replace(/^More detail needed:\s*/, "")}</span></span></p>
        <div className="box multi"><label className="sr" htmlFor={"r" + c.id}>Your answer</label><textarea id={"r" + c.id} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={150} placeholder="Add one more detail" style={{ minHeight: 64 }} /></div>
        {err && <Banner tone="error">{err}</Banner>}
        <Btn type="submit" loading={busy} disabled={reply.trim().length < 5}>{busy ? "Sending…" : "Send answer"}</Btn>
      </form>}
      {c.status !== "rejected" && <ol className="pills" aria-label="Claim progress" style={{ padding: 0, listStyle: "none" }}>
        {STEPS.map(([s, ic], i) => <li key={s} className="pill" aria-pressed={i < at} style={{ cursor: "default", minHeight: 30, fontSize: 13 }}><Icon name={i < at ? "check" : ic} />{s}{i === at - 1 && <span className="sr"> (current)</span>}</li>)}
      </ol>}
    </article>
  );
}

export default function Activity() {
  const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const tab = sp.get("tab") === "claims" ? "claims" : "posts"; const unread = useUnread();
  const posts = useLoad(myPosts, []); const claims = useLoad(myClaims, []);
  const [ask, setAsk] = useState(null); const [toast, setToast] = useState(null); const [busy, setBusy] = useState(false);
  const close = useCallback(() => setAsk(null), []);
  const cur = tab === "posts" ? posts : claims;

  async function closeLost() {
    const p = ask; setBusy(true);
    try { await setStatus(p.id, "returned"); setAsk(null); posts.retry();
      setToast({ text: `${p.title} closed`, undo: async () => { await setStatus(p.id, "open"); posts.retry(); setToast(null); } });
    } catch { setAsk(null); setToast({ text: "Couldn't close the report. Try again.", tone: "error" }); } finally { setBusy(false); }
  }
  return (
    <main className="page stack enter" style={{ gap: 16 }}>
      <div className="header"><h1 className="grow">My Posts &amp; Claims</h1><BellButton dot={unread > 0} /></div>
      <Segment label="My posts or my claims" value={tab} onChange={(k) => setSp(k === "claims" ? { tab: "claims" } : {}, { replace: true })} items={[["posts", "My posts"], ["claims", "My claims"]]} />
      {cur.loading ? <Loading text={tab === "posts" ? "Loading your posts…" : "Loading your claims…"} n={3} />
      : cur.error ? <StateCard icon="cloud_off" tone="error" title={tab === "posts" ? "Couldn't load your posts" : "Couldn't load your claims"} body="Check your connection and try again."><Btn onClick={cur.retry}>Try again</Btn></StateCard>
      : !cur.data.length ? (tab === "posts"
          ? <StateCard icon="inventory_2" title="You haven't posted anything yet" body="Items you report will appear here."><Btn onClick={() => nav("/report")}>Report an item</Btn></StateCard>
          : <StateCard icon="inbox" title="No claims yet" body="When you claim a found item, you can follow it here."><Btn onClick={() => nav("/search")}>Search found items</Btn></StateCard>)
      : tab === "posts" ? <Stagger style={{ gap: 14 }}>{cur.data.map(p => (
          <article key={p.id} className="stack" style={{ gap: 6 }}>
            <TagCard post={p} to={"/item/" + p.id} right={p.kind === "lost" && p.status !== "returned" ? <span className="badge lost">Lost</span> : undefined} />
            {p.kind === "found" && <p className="hint" style={{ paddingLeft: 4 }}><Icon name={FINDER_HINT[p.status][0]} /><span>{FINDER_HINT[p.status][1]}</span></p>}
            {p.kind === "lost" && p.status !== "returned" && <Btn kind="text" onClick={() => setAsk(p)} style={{ alignSelf: "flex-end" }}><Icon name="task_alt" size={20} />I found it myself</Btn>}
          </article>))}</Stagger>
      : <Stagger style={{ gap: 18 }}>{cur.data.map(c => <ClaimCard key={c.id} c={c} onChanged={(t) => { setToast({ text: t }); claims.retry(); }} />)}</Stagger>}
      {!cur.loading && !cur.error && cur.data?.length > 0 && <Banner tone="info">Finders hand items in at the desk. Only the desk sees your claim detail.</Banner>}
      {ask && <Dialog title="Close this report?" body={`We'll stop looking for your ${ask.title}. You can undo this right after.`} action="Close report" busy={busy} onCancel={close} onAction={closeLost} />}
      {toast && <Toast text={toast.text} tone={toast.tone} action={toast.undo && "Undo"} onAction={toast.undo} onDone={() => setToast(null)} />}
    </main>
  );
}
