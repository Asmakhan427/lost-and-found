// S-09 Claim this item (Asma, T3) – Version B: a bottom sheet over Item details, so the item stays in view while the
// student writes (recognition rather than recall, Nielsen #6). Detail box required (≥ 10 characters, Golden Rule 5);
// "Send this claim?" confirm and "Discard your answer?" dialogs (Golden Rule 6). States: default, disabled (box empty),
// loading, error (answer kept), discard, can't claim (returned / own / already claimed).
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPost, sendClaim, myClaims } from "../data/api.js";
import { Btn, Banner, Dialog, Icon, useLoad, useUnsaved, useOnline } from "../components/ui.jsx";
import ItemDetails from "./ItemDetails.jsx";

const MAX = 300;
export default function Claim() {
  const { id } = useParams(); const nav = useNavigate(); const online = useOnline();
  const { data: p, loading } = useLoad(() => getPost(id), [id]);
  const mineQ = useLoad(() => myClaims().catch(() => []), [id]);
  const mine = (mineQ.data || []).find(c => String(c.post_id) === String(id) && c.status !== "rejected");
  const [detail, setDetail] = useState(""); const [dlg, setDlg] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const len = detail.trim().length; const tooShort = len > 0 && len < 10;
  const close = useCallback(() => setDlg(null), []);
  const sheet = useRef(null); const area = useRef(null);
  useUnsaved(len > 0 && !busy);
  const blocked = p && (p.status === "returned" || p.kind === "lost");
  const leave = useCallback(() => (len && !busy ? setDlg("discard") : nav("/item/" + id, { replace: true })), [len, busy, nav, id]);
  useEffect(() => { const k = (e) => { if (e.key === "Escape" && !dlg) leave(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [leave, dlg]);
  useEffect(() => { if (!loading && !mine && !blocked) setTimeout(() => area.current?.focus(), 350); }, [loading, mine, blocked]);
  useEffect(() => { document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);

  async function send() {
    setDlg(null); setBusy(true); setErr("");
    try { await sendClaim(id, detail); nav("/claim-sent/" + id, { replace: true }); }
    catch (x) {
      const known = ["10 characters", "already claimed", "can't be claimed"].some(k => x.message.includes(k));
      setErr(x.message === "offline" ? "You're offline. Your answer is kept – send it when you're back online." : known ? x.message : "Couldn't send your claim. Your answer is kept – check your connection and try again.");
      setBusy(false);
    }
  }
  return (
    <>
      <ItemDetails behind />
      <div className="scrim sheet-scrim" onClick={(e) => e.target === e.currentTarget && leave()}>
        <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="claim-t" ref={sheet}>
          <span className="grab" aria-hidden="true" />
          <div className="row between"><h3 id="claim-t" className="grow ellipsis">Claim {p?.title || "this item"}</h3>
            <button className="icon-btn plain" onClick={leave} aria-label="Close"><Icon name="close" /></button></div>
          {loading || mineQ.loading ? <p className="loading-line" style={{ padding: "24px 0" }}><span className="spin" />Loading…</p>
          : !p ? <div className="stack" style={{ marginTop: 8 }}><Banner tone="error">This item is no longer available.</Banner><Btn block onClick={() => nav("/search")}>Back to search</Btn></div>
          : blocked || mine ? <div className="stack" style={{ marginTop: 8 }}>
              <Banner tone={mine ? "warning" : "info"}>{mine ? "You have already claimed this item. Follow it in Activity → My claims." : p.kind === "lost" ? "This is a lost report, not a found item." : "This item was already returned, so it can't be claimed."}</Banner>
              <Btn block onClick={() => nav(mine ? "/activity?tab=claims" : "/search")}>{mine ? "Track in Activity" : "Back to search"}</Btn></div>
          : <form className="stack" style={{ gap: 12, marginTop: 4 }} onSubmit={(e) => { e.preventDefault(); if (len >= 10 && !busy) setDlg("confirm"); }}>
              <p className="muted small">Describe something that isn't in the photo. Only the desk sees your answer.</p>
              <div className={"field" + (tooShort ? " invalid" : "")}>
                <label htmlFor="detail">Hidden detail</label>
                <div className="box multi"><textarea id="detail" ref={area} value={detail} onChange={(e) => { setDetail(e.target.value.slice(0, MAX)); setErr(""); }} maxLength={MAX}
                  placeholder="e.g. A metro card and a photo of my cat are inside." aria-describedby="detail-hint" aria-invalid={tooShort} disabled={busy} /></div>
                <span className={"hint" + (tooShort ? " err" : "")} id="detail-hint" role={tooShort ? "alert" : undefined}>
                  {tooShort && <Icon name="error" />}<span>{tooShort ? "Add a little more – at least 10 characters." : "Good: a sticker, a scratch or something kept inside."}</span><span className="count">{detail.length} / {MAX}</span></span>
              </div>
              <p className="hint"><Icon name="badge" /><span>If approved, collect it at the desk with your student card.</span></p>
              {!online && <Banner tone="warning">You're offline. You can write your answer now and send it when you're back online.</Banner>}
              {err && <Banner tone="error">{err}</Banner>}
              <Btn block type="submit" disabled={len < 10 || !online} loading={busy}>{busy ? "Sending claim…" : "Send claim"}</Btn>
            </form>}
        </section>
      </div>
      {dlg === "confirm" && <Dialog title="Send this claim?" body="The Lost & Found desk will compare your detail with the finder's note. You can't edit it after sending." action="Send claim" onCancel={close} onAction={send} />}
      {dlg === "discard" && <Dialog title="Discard your answer?" body="What you typed will be lost." cancel="Keep writing" action="Discard" danger onCancel={close} onAction={() => nav("/item/" + id, { replace: true })} />}
    </>
  );
}
