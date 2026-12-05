// S-06 "Report submitted" with possible matches, and S-05 "Item posted" with the hand-in tag number (Bushra).
// Every task ends on a success screen with a clear next step (Golden Rule 4: design dialogs to yield closure).
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getPost, matchesFor, tagId } from "../data/api.js";
import { Btn, TagCard, SuccessTop, Stagger, Section, useLoad } from "../components/ui.jsx";
import { Radar, Ticket, Stamp } from "../components/Signature.jsx";

export function LostSubmitted() {
  const { id } = useParams(); const nav = useNavigate(); const st = useLocation().state;
  const post = useLoad(async () => st?.post || getPost(id), [id]);
  const { loading, data } = useLoad(async () => { const p = st?.post || await getPost(id); return p ? matchesFor(p) : []; }, [id]);
  return (
    <main className="page stack" style={{ gap: 16 }}>
      <SuccessTop title="Report submitted" body="We'll tell you when a matching item is posted. You can follow your report in Activity." />
      {post.data && <div className="stamped"><TagCard post={post.data} right={null} /><Stamp word="Reported" tone="amber" /></div>}
      <Section title={`Possible matches${data ? ` (${data.length})` : ""}`} />
      {loading ? <Radar text="Looking for matches…" blips={2} /> : data?.length ? <Stagger className="stack pinged">{data.map(p => <TagCard key={p.id} post={p} to={"/item/" + p.id} />)}</Stagger>
        : <p className="muted small center" role="status">No match yet. We'll notify you when one is posted.</p>}
      <div className="stack" style={{ marginTop: 8 }}>
        <Btn block onClick={() => nav("/activity")}>View in Activity</Btn>
        <Btn block kind="secondary" onClick={() => nav("/home")}>Back to home</Btn>
      </div>
    </main>
  );
}
export function FoundPosted() {
  const { id } = useParams(); const nav = useNavigate(); const st = useLocation().state;
  const { data } = useLoad(async () => st?.post || getPost(id), [id]);
  return (
    <main className="page stack" style={{ gap: 16 }}>
      <SuccessTop title="Item posted" body="Thank you! Hand it in at the desk and show this tag number." />
      {data && <Stagger>
        <TagCard post={data} to={"/item/" + data.id} meta={`${data.place} · just now`} />
        <Ticket kicker="Hand-in ticket" title="Hand in at the desk" sub="Admin block · 9 AM – 4 PM" code={tagId(data)} />
      </Stagger>}
      <div className="stack" style={{ marginTop: "auto", paddingTop: 16 }}>
        <Btn block onClick={() => nav("/activity")}>View my posts</Btn>
        <Btn block kind="secondary" onClick={() => nav("/home")}>Back to home</Btn>
      </div>
    </main>
  );
}
