// S-08 Item details (Asma, T3) – never shows the hidden detail (FR-08). States: default, returned (can't claim),
// already claimed by me, my own post, lost report, loading, error (removed). Also drawn, inert, behind the claim sheet (S-09 B).
import { lazy, Suspense, useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPost, myClaims, currentUser, tagId } from "../data/api.js";
import { Icon, Badge, Btn, StateCard, Skeleton, Toast, Banner, Sheet, useLoad } from "../components/ui.jsx";
import { Stamp } from "../components/Signature.jsx";
const MapSheet = lazy(() => import("../components/MapSheet.jsx"));   // the map library loads only when a map is opened

const longDate = (d) => new Date(d + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export default function ItemDetails({ behind }) {
  const { id } = useParams(); const nav = useNavigate();
  const [toast, setToast] = useState(""); const [map, setMap] = useState(false); const [more, setMore] = useState(false);
  const closeMap = useCallback(() => setMap(false), []); const closeMore = useCallback(() => setMore(false), []);
  const { loading, data: p, error, retry } = useLoad(() => getPost(id), [id]);
  const extra = useLoad(() => Promise.all([myClaims().catch(() => []), currentUser().catch(() => null)]), [id]);
  const [claims, me] = extra.data || [[], null];
  const mine = claims.find(c => String(c.post_id) === String(id) && c.status !== "rejected");
  const own = p && me && (p.owner === me.id || p.owner === "me");
  const gone = !loading && (error || !p);
  const back = () => (window.history.length > 1 ? nav(-1) : nav("/search"));

  return (
    <main className={"item-layout " + (behind ? "behind" : "enter")} aria-hidden={behind || undefined} style={{ background: "var(--surface)", minHeight: "100vh" }}>
      <div className="hero-photo">
        {p?.photo ? <img src={p.photo} alt={`Photo of ${p.title}`} /> : !loading && !gone && <span className="ph"><Icon name={p?.icon || "photo_camera"} />{p?.kind === "lost" ? "No photo added" : "Finder's photo"}</span>}
        {loading && <Skeleton w="100%" h="100%" r={0} style={{ position: "absolute", inset: 0 }} />}
        {!behind && <button className="icon-btn float l" onClick={back} aria-label="Back"><Icon name="arrow_back" /></button>}
        {!behind && p && <button className="icon-btn float r" onClick={() => setMore(true)} aria-label="More options"><Icon name="more_horiz" /></button>}
      </div>

      <div className="page stack" style={{ paddingTop: 18, gap: 14, paddingBottom: behind ? 320 : 24 }}>
        {loading ? <><Skeleton w="60%" h={26} /><Skeleton w="30%" h={12} /><Skeleton h={140} r={14} /></>
        : gone ? <StateCard icon="error" tone="error" title="This post is no longer available" body="The finder may have removed it, or the item was already given back.">
            <Btn onClick={() => nav("/search")}>Back to search</Btn>{error && <Btn kind="text" onClick={retry}>Try again</Btn>}</StateCard>
        : <>
          <div>
            <div className="item-head"><h1>{p.title}</h1>{p.kind === "lost" ? <span className="badge lost">Lost</span> : <Badge status={p.status} />}</div>
            <div className="row between" style={{ marginTop: 4 }}><p className="caption muted">Tag {tagId(p)}</p>{p.kind === "found" && p.status !== "open" && <Stamp small word={p.status === "returned" ? "Returned" : "Claimed"} tone={p.status === "returned" ? "green" : "amber"} animate={!behind} />}</div>
          </div>
          {p.description && <p className="desc">{p.description}</p>}
          <div className="list">
            <button className="fact" onClick={() => setMap(true)} aria-label={`${p.kind === "lost" ? "Last seen at" : "Found at"} ${p.place}. Show on map`}>
              <Icon name="location_on" /><span className="grow">{p.kind === "lost" ? "Last seen at" : "Found at"} {p.place}</span><Icon name="map" style={{ color: "var(--ink2)", fontSize: 20 }} /></button>
            <div className="fact"><Icon name="schedule" /><span>{longDate(p.date)}{p.time ? ", " + p.time : ""}</span></div>
            {p.kind === "found" && <div className="fact"><Icon name="storefront" /><span>{p.status === "returned" ? "Given back to its owner" : "Kept at the Lost & Found desk"}</span></div>}
          </div>

          {p.kind === "lost" ? <>
            <Banner tone="info" icon="volunteer_activism">Found this? Post it with a photo and hand it in at the Lost &amp; Found desk.</Banner>
            {!own && <Btn block onClick={() => nav("/report/found")}>I found this item</Btn>}
          </>
          : p.status === "returned" ? <>
            <Banner tone="success">This item has been returned to its owner, so it can't be claimed.</Banner>
            <Btn block kind="secondary" onClick={() => nav("/search")}>Back to search</Btn>
          </>
          : own ? <Banner tone="info" icon="person">This is your post. Hand the item in at the Lost &amp; Found desk – the desk checks every claim.</Banner>
          : mine ? <>
            <Banner tone={mine.status === "approved" ? "success" : "warning"} icon={mine.status === "approved" ? "verified" : "hourglass_top"}>
              {mine.status === "approved" ? <>Your claim was approved. Collect it at the desk with code <b>{mine.pickup_code}</b> and your student card.</> : "You claimed this item. The desk is checking your detail."}</Banner>
            <Btn block kind="secondary" onClick={() => nav("/activity?tab=claims")}>Track in Activity</Btn>
          </>
          : <>
            <div className="claim-note"><Icon name="lock" /><span><b>To claim it,</b> describe a detail not shown in the photo. Only the desk sees it.{p.status === "claimed" && " Someone else has also claimed it – the desk checks every claim."}</span></div>
            <Btn block onClick={() => nav("/claim/" + id)} disabled={behind}>This is mine</Btn>
          </>}
        </>}
      </div>
      {toast && <Toast text={toast} onDone={() => setToast("")} />}
      {map && p && <Suspense fallback={null}><MapSheet place={`${p.kind === "lost" ? "Last seen at" : "Found at"} ${p.place}`} onClose={closeMap} /></Suspense>}
      {more && <Sheet title="Options" onClose={closeMore}>
        <div className="list">
          <button className="lrow" onClick={() => { setMore(false); navigator.clipboard?.writeText(location.href).then(() => setToast("Link copied")).catch(() => setToast("Couldn't copy the link")); }}><Icon name="link" />Copy link<Icon name="chevron_right" className="go" /></button>
          <button className="lrow" onClick={() => { setMore(false); setToast("Reporting posts comes in the next version. For now, tell the Lost & Found desk."); }}><Icon name="flag" />Report this post<Icon name="chevron_right" className="go" /></button>
        </div>
      </Sheet>}
    </main>
  );
}
