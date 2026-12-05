// S-04 Home (Asma) – greeting, search, the four main actions as large 2 × 2 cards (Fitts's law, WCAG 2.5.8),
// the student's pickup code when a claim is approved, and the newest found items as luggage-tag cards.
// States: default, empty, loading, error, offline (Figure 7).
import { Link, useNavigate } from "react-router-dom";
import { recentFound, listFound, myClaims, isoDay } from "../data/api.js";
import { CampusMap, Ticket } from "../components/Signature.jsx";
import { Icon, StateCard, Btn, Banner, Header, BellButton, TagCard, Loading, PickupCard, Section, Stagger, useLoad, useOnline, useUnread, displayName } from "../components/ui.jsx";

const ACTIONS = [["/search", "search", "Search", "Find a found item", false], ["/report/lost", "help", "I lost", "Report what you lost", true],
  ["/report/found", "volunteer_activism", "I found", "Post it with a photo", true], ["/activity", "inbox", "My posts", "Posts and claims", false]];

export default function Home({ user, admin }) {
  const nav = useNavigate(); const online = useOnline(); const unread = useUnread();
  const { loading, data, error, retry } = useLoad(recentFound, []);
  const claims = useLoad(() => myClaims().catch(() => []), []);
  const waiting = useLoad(() => listFound({}).then(l => l.filter(p => p.status !== "returned")), []);
  const ready = (claims.data || []).find(c => c.status === "approved");
  const hour = new Date().getHours(); const greet = hour < 12 ? "Good morning," : hour < 17 ? "Good afternoon," : "Good evening,";
  const today = (data || []).filter(p => p.date === isoDay());
  const list = today.length ? today : (data || []);
  return (
    <main className="page stack enter wide" style={{ gap: 16 }}>
      <div className="header">
        <div className="grow"><p className="greet">{greet}</p><h1 className="ellipsis" style={{ fontSize: 24, textTransform: "capitalize" }}>{displayName(user)}</h1></div>
        <BellButton dot={unread > 0} />
      </div>
      {!online && <Banner tone="warning">You're offline. Showing items from your last visit.</Banner>}
      <Link to="/search?focus=1" className="search" aria-label="Search found items"><Icon name="search" /><span className="ph">Search found items</span></Link>
      {admin && <Link to="/desk" className="desk-link"><span className="tile"><Icon name="verified_user" /></span><span className="grow"><b>Lost &amp; Found desk</b><small>Check new claims and hand items over</small></span><Icon name="chevron_right" /></Link>}

      <nav aria-label="Main actions"><Stagger className="actions">
        {ACTIONS.map(([to, ic, label, hint, warm]) => (
          <Link key={to} to={to} className={"action" + (warm ? " warm" : "")} data-tilt>
            <span className="top"><span className="tile"><Icon name={ic} /></span><Icon name="arrow_forward" className="go" /></span>
            <span><b>{label}</b><small>{hint}</small></span>
          </Link>
        ))}
      </Stagger></nav>

      <div className="home-grid"><div className="stack" style={{ gap: 16 }}>
      {ready && <Ticket title={`Your claim · ${ready.post?.title || "item"}`} sub="Collect at the desk with your student card" code={ready.pickup_code || "—"} />}

      <CampusMap items={waiting.data || []} loading={waiting.loading} failed={!!waiting.error} />
      </div>

      <section className="stack" aria-labelledby="found-h">
        <div className="section"><h2 id="found-h">{today.length ? "Found today" : "Recently found"}</h2>{data?.length > 0 && <Link to="/search" className="more">See all</Link>}</div>
        {loading ? <Loading text="Loading found items…" n={2} />
        : error === "error" ? <StateCard icon="cloud_off" tone="error" title="Couldn't load found items" body="Check your connection and try again."><Btn onClick={retry}>Try again</Btn></StateCard>
        : error === "offline" ? <StateCard icon="wifi_off" title="You're offline" body="Connect to the internet to see the newest found items."><Btn kind="secondary" onClick={retry}>Try again</Btn></StateCard>
        : !list.length ? <StateCard icon="inventory_2" title="Nothing found yet" body="Lost something? Report it and we'll tell you when it turns up."><Btn onClick={() => nav("/report/lost")}>I lost something</Btn></StateCard>
        : <Stagger>{list.slice(0, 4).map(p => <TagCard key={p.id} post={p} to={"/item/" + p.id} />)}</Stagger>}
      </section>
      </div>
    </main>
  );
}
