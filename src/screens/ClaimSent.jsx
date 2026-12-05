// S-09 "Claim sent" (Asma) – success with a tick that draws itself and a short timeline of what happens next
// (Golden Rule 4: closure; Nielsen #1: visibility of system status).
import { useNavigate, useParams } from "react-router-dom";
import { getPost } from "../data/api.js";
import { Icon, Btn, TagCard, SuccessTop, Stagger, useLoad } from "../components/ui.jsx";
import { Stamp } from "../components/Signature.jsx";

export default function ClaimSent() {
  const { id } = useParams(); const nav = useNavigate();
  const { data: p } = useLoad(() => getPost(id), [id]);
  const now = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <main className="page stack" style={{ gap: 16 }}>
      <SuccessTop title="Claim sent to the desk" body="The desk compares your answer with the finder's note. You'll hear back within a day." />
      <Stagger>
        <ol className="card timeline" aria-label="What happens next">
          <li className="done"><span className="dot"><Icon name="check" /></span><span><b>Claim sent</b><small>Today, {now}</small></span></li>
          <li className="now"><span className="dot"><Icon name="hourglass_top" /></span><span><b>Desk is checking</b><small>Usually within a day</small></span><span className="sr">(current step)</span></li>
          <li><span className="dot"><Icon name="storefront" /></span><span><b>Collect with your pickup code</b><small>Bring your student card</small></span></li>
        </ol>
        {p && <div className="stamped"><TagCard post={{ ...p, status: "claimed" }} to={"/item/" + id} right={null} /><Stamp word="Claimed" tone="navy" /></div>}
      </Stagger>
      <div className="stack" style={{ marginTop: 8 }}>
        <Btn block onClick={() => nav("/activity?tab=claims")}>Track in Activity</Btn>
        <Btn block kind="secondary" onClick={() => nav("/search")}>Back to search</Btn>
      </div>
    </main>
  );
}
