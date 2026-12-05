// S-12 Notifications (Asma) – grouped Today / Earlier; unread = bold title + dot, not colour alone (WCAG 1.4.1).
// Opening one marks it read; "Mark all as read" does them all. States: default, empty, loading, error.
import { useNavigate } from "react-router-dom";
import { notifications, markRead } from "../data/api.js";
import { TopBar, StateCard, Btn, Icon, Loading, Stagger, useLoad } from "../components/ui.jsx";

// a title, a short body and an icon from the notification text (the database stores one line of text)
function shape(n) {
  const t = n.text || ""; const [head, ...rest] = t.split(/:\s(.+)/s);
  const k = /approved|collected|returned|glad/i.test(t) ? ["verified", "green"] : /not approved|reject/i.test(t) ? ["block", "red"] : /match/i.test(t) ? ["travel_explore", "warm"]
    : /more detail|needs/i.test(t) ? ["help", "warm"] : /claim/i.test(t) ? ["fact_check", ""] : ["inventory_2", ""];
  return { ...n, icon: k[0], tone: k[1], title: rest.length ? head : t, body: rest.join("") };
}
export default function Notifications() {
  const nav = useNavigate();
  const { loading, data, error, retry } = useLoad(notifications, []);
  const list = (data || []).map(shape); const unread = list.filter(n => !n.read).map(n => n.id);
  const open = async (n) => { if (!n.read) markRead([n.id]).catch(() => {}); nav(n.link || "/activity"); };
  const all = async () => { await markRead(unread).catch(() => {}); retry(); };
  const groups = [["Today", list.filter(n => n.today)], ["Earlier", list.filter(n => !n.today)]].filter(g => g[1].length);
  return (
    <main className="page stack enter" style={{ gap: 14 }}>
      <TopBar title="Notifications" />
      {loading ? <Loading text="Loading notifications…" n={3} />
      : error ? <StateCard icon="cloud_off" tone="error" title="Couldn't load notifications" body="Check your connection and try again."><Btn onClick={retry}>Try again</Btn></StateCard>
      : !list.length ? <StateCard icon="notifications_off" title="No notifications yet" body="We'll tell you here when the desk checks your claim, a match is found or your post goes live." />
      : groups.map(([g, items], gi) => (
          <section key={g} className="stack" style={{ gap: 10 }} aria-labelledby={"g" + gi}>
            <div className="section"><h2 id={"g" + gi} className="group-title" style={{ margin: 0 }}>{g}</h2>{gi === 0 && unread.length > 0 && <button className="more" onClick={all}>Mark all as read</button>}</div>
            <Stagger style={{ gap: 10 }}>{items.map(n => (
              <a key={n.id} href={n.link || "/activity"} onClick={(e) => { e.preventDefault(); open(n); }} className={"notif" + (n.read ? "" : " unread")}>
                <span className={"ic " + n.tone}><Icon name={n.icon} /></span>
                <span className="t"><b>{n.title}</b>{n.body && <small style={{ color: "var(--ink)" }}>{n.body}</small>}<small>{n.time}</small></span>
                {!n.read && <span className="u" role="img" aria-label="Unread" />}
              </a>))}</Stagger>
          </section>))}
    </main>
  );
}
