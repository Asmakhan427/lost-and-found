// S-17 Report an item (Bushra) – only two choices (Hick's law): a white "found" card and a navy "lost" card, so they are
// easy to tell apart; "How it works" sets expectations (Golden Rule 4); help from campus security as a card.
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Icon, Banner, Header, BellButton, Sheet, Stagger, useOnline, useUnread } from "../components/ui.jsx";

export default function ReportChoice() {
  const online = useOnline(); const unread = useUnread(); const [help, setHelp] = useState(false); const close = useCallback(() => setHelp(false), []);
  return (
    <main className="page stack enter" style={{ gap: 16 }}>
      <div className="header"><h1 className="grow">Report an item</h1><BellButton dot={unread > 0} /></div>
      {!online && <Banner tone="warning">You're offline. You can fill in a report – send it when you're back online.</Banner>}
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>What would you like to report?</h2>
      <Stagger>
        <Link to="/report/found" className="choice" data-tilt><span className="tile"><Icon name="volunteer_activism" /></span><span className="grow"><b>I found something</b><small>Post it with a photo in a minute</small></span><Icon name="chevron_right" className="go" /></Link>
        <Link to="/report/lost" className="choice dark" data-tilt><span className="tile"><Icon name="help" /></span><span className="grow"><b>I lost something</b><small>Tell us what and where</small></span><Icon name="chevron_right" className="go" /></Link>
      </Stagger>
      <div className="section"><h2>How it works</h2></div>
      <ol className="how" style={{ padding: 0 }}>
        <li><span className="n">1</span><b>Post</b>Photo, place, time</li>
        <li><span className="n">2</span><b>Desk checks</b>Every claim</li>
        <li><span className="n">3</span><b>Collect</b>With student card</li>
      </ol>
      <button className="card tap row" style={{ border: 0, textAlign: "left", width: "100%", minHeight: 64 }} onClick={() => setHelp(true)}>
        <Icon name="support_agent" style={{ color: "var(--navy)" }} /><span className="grow"><b style={{ display: "block", fontWeight: 700 }}>Not sure?</b><span className="caption muted">Ask campus security or the desk</span></span><Icon name="chevron_right" style={{ color: "var(--ink2)" }} />
      </button>
      {help && <Sheet title="Get help" onClose={close}>
        <div className="stack" style={{ gap: 10 }}>
          <div className="list">
            <div className="fact"><Icon name="storefront" /><span><b style={{ fontWeight: 600 }}>Lost &amp; Found desk</b><br /><span className="caption muted">Admin block, ground floor · 9 AM – 4 PM</span></span></div>
            <div className="fact"><Icon name="shield_person" /><span><b style={{ fontWeight: 600 }}>Campus security</b><br /><span className="caption muted">Any guard at the main gate can take a found item to the desk.</span></span></div>
          </div>
          <Banner tone="info">Valuable item (phone, wallet, ID)? Hand it in at the desk the same day.</Banner>
        </div>
      </Sheet>}
    </main>
  );
}
