// S-07 Search (Asma, T3) – keyword search (FR-06), Lost / Found switch, tap-to-choose categories, filter sheet.
// Everything lives in the URL, so it is kept when the student comes back from Item details (Golden Rule 8: reduce memory load).
// States: default, empty (no matches), loading, error, offline.
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { listPosts, isoDay } from "../data/api.js";
import { CATEGORIES, PLACES } from "../data/seed.js";
import { Icon, StateCard, Btn, Segment, TagCard, Sheet, Toast, Stagger, catStyle, useLoad } from "../components/ui.jsx";
import { Radar } from "../components/Signature.jsx";

const SHORT = { "Phone or wallet": "Phone, wallet", "Student RFID card": "ID card", "Charger or cable": "Charger" };
const WHEN = [["", "Any time"], ["today", "Today"], ["3", "Last 3 days"], ["7", "This week"]];
const within = (date, when) => { if (!when) return true; if (when === "today") return date === isoDay(); const d = new Date(); d.setDate(d.getDate() - (+when - 1)); return date >= isoDay(d); };

export default function Search() {
  const nav = useNavigate(); const [sp, setSp] = useSearchParams();
  const q = sp.get("q") || ""; const kind = sp.get("kind") === "lost" ? "lost" : "found";
  const cats = sp.getAll("cat"), places = sp.getAll("place"), when = sp.get("when") || "", hide = sp.get("hide") === "1";
  const nFilters = cats.length + places.length + (when ? 1 : 0) + (hide ? 1 : 0);
  const [text, setText] = useState(q); const [sheet, setSheet] = useState(false); const [toast, setToast] = useState("");
  const input = useRef(null);
  useEffect(() => { if (sp.get("focus") === "1") { input.current?.focus(); setSp(p => { p.delete("focus"); return p; }, { replace: true }); } }, []); // eslint-disable-line
  // wait until typing pauses (350 ms) so the list doesn't flicker on every key
  useEffect(() => { const t = setTimeout(() => { if (text.trim() !== q) setSp(p => { text.trim() ? p.set("q", text.trim()) : p.delete("q"); return p; }, { replace: true }); }, 350); return () => clearTimeout(t); }, [text]); // eslint-disable-line
  useEffect(() => { setText(q); }, [q]);

  const { loading, data: all, error, retry } = useLoad(() => listPosts({ q, kind }), [q, kind]);
  const filt = (f) => (all || []).filter(p => (!f.cats.length || f.cats.includes(p.category)) && (!f.places.length || f.places.includes(p.place)) && within(p.date, f.when) && (!f.hide || p.status !== "returned"));
  const data = useMemo(() => filt({ cats, places, when, hide }), [all, sp]); // eslint-disable-line
  const browsing = !q && !nFilters;
  const setParams = (fn) => setSp(p => { fn(p); return p; }, { replace: true });
  const apply = (f) => setParams(p => { ["cat", "place", "when", "hide"].forEach(k => p.delete(k)); f.cats.forEach(c => p.append("cat", c)); f.places.forEach(c => p.append("place", c)); if (f.when) p.set("when", f.when); if (f.hide) p.set("hide", "1"); });
  const toggleCat = (c) => apply({ cats: cats.includes(c) ? cats.filter(x => x !== c) : [...cats, c], places, when, hide });
  const remove = (k, v) => apply({ cats: k === "cat" ? cats.filter(x => x !== v) : cats, places: k === "place" ? places.filter(x => x !== v) : places, when: k === "when" ? "" : when, hide: k === "hide" ? false : hide });
  const clearAll = () => { setText(""); setParams(p => { ["q", "cat", "place", "when", "hide"].forEach(k => p.delete(k)); }); };
  const noun = kind === "lost" ? "lost reports" : "found items";

  return (
    <main className="page stack enter wide" style={{ gap: 14 }}>
      <header className="header"><h1 className="grow">Lost &amp; Found</h1>
        <button className="icon-btn" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-label={nFilters ? `Filters, ${nFilters} chosen` : "Filters"}><Icon name="tune" />{nFilters > 0 && <span className="dot" aria-hidden="true" style={{ background: "var(--orange)" }} />}</button>
      </header>
      <Segment label="What to search" value={kind} onChange={(k) => setParams(p => (k === "lost" ? p.set("kind", "lost") : p.delete("kind")))} items={[["lost", "Lost items"], ["found", "Found items"]]} />
      <form role="search" onSubmit={(e) => { e.preventDefault(); setParams(p => (text.trim() ? p.set("q", text.trim()) : p.delete("q"))); input.current?.blur(); }}>
        <label className="search"><Icon name="search" /><span className="sr">Search {noun}</span>
          <input ref={input} type="search" enterKeyHint="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Search ${noun}`} maxLength={60} autoComplete="off" />
          {text && <button type="button" className="icon-btn plain" style={{ width: 40, height: 40 }} onClick={() => { setText(""); input.current?.focus(); }} aria-label="Clear search"><Icon name="close" size={20} /></button>}
        </label>
      </form>

      {browsing && (
        <section className="stack" aria-labelledby="cat-h" style={{ gap: 10 }}>
          <div className="section"><h2 id="cat-h">Categories</h2><span className="note">Tap to filter</span></div>
          <div className="cats" role="group" aria-label="Categories">
            {CATEGORIES.map(c => <button key={c} className="cat-tile" aria-pressed={cats.includes(c)} onClick={() => toggleCat(c)}><Icon name={catStyle(c)[2]} />{SHORT[c] || c}</button>)}
          </div>
        </section>
      )}

      {nFilters > 0 && (
        <div className="pills" aria-label="Active filters">
          {cats.map(c => <button key={c} className="pill" aria-pressed="true" onClick={() => remove("cat", c)} aria-label={`Remove filter ${c}`}>{SHORT[c] || c}<Icon name="close" /></button>)}
          {places.map(c => <button key={c} className="pill" aria-pressed="true" onClick={() => remove("place", c)} aria-label={`Remove filter ${c}`}>{c}<Icon name="close" /></button>)}
          {when && <button className="pill" aria-pressed="true" onClick={() => remove("when")} aria-label="Remove date filter">{WHEN.find(w => w[0] === when)?.[1]}<Icon name="close" /></button>}
          {hide && <button className="pill" aria-pressed="true" onClick={() => remove("hide")} aria-label="Show returned items again">Hide returned<Icon name="close" /></button>}
          <button className="linklike" onClick={clearAll}>Clear all</button>
        </div>
      )}

      <section className="stack" aria-live="polite" aria-labelledby="res-h">
        <div className="section"><h2 id="res-h">{q ? `Results for “${q}”` : browsing ? (kind === "lost" ? "Recently lost" : "Recently found") : "Filtered"}</h2>
          {!loading && !error && data.length > 0 && <span className="note">{data.length} {data.length === 1 ? "item" : "items"} · newest first</span>}</div>
        {loading ? <Radar text={`Searching ${noun}…`} />
        : error ? <StateCard icon={error === "offline" ? "wifi_off" : "cloud_off"} tone="error" title={error === "offline" ? "You're offline" : "Couldn't load items"} body="Check your connection and try again. Your search is kept."><Btn onClick={retry}>Try again</Btn></StateCard>
        : !data.length ? (
          <StateCard icon="search_off" title="No matches yet" body={kind === "lost" ? "No lost report matches. Found something? Post it so its owner can find it." : "Try another word or category. You can also report it as lost and we'll tell you when it's found."}>
            {kind === "lost" ? <Btn onClick={() => nav("/report/found")}>I found something</Btn> : <>
              <Btn onClick={() => nav("/report/lost")}>Report it as lost</Btn>
              <Btn kind="secondary" onClick={() => setToast(`We'll tell you when “${q || "a matching item"}” is found.`)}>Notify me if it's found</Btn></>}
            {nFilters > 0 && <Btn kind="text" onClick={clearAll}>Clear search and filters</Btn>}
          </StateCard>)
        : <Stagger className="stack pinged results">{data.map(p => <TagCard key={p.id} post={p} to={"/item/" + p.id} right={p.kind === "lost" ? <span className="badge lost">Lost</span> : undefined}
            meta={`${p.place} · ${p.date === isoDay() ? p.time : new Date(p.date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`} />)}</Stagger>}
      </section>

      {toast && <Toast text={toast} onDone={() => setToast("")} />}
      {sheet && <FilterSheet initial={{ cats, places, when, hide }} count={filt} onClose={() => setSheet(false)} onApply={(f) => { apply(f); setSheet(false); }} />}
    </main>
  );
}

// filter sheet: chips show a tick and a word, not colour alone; "Clear all", Esc or a tap outside undo it (Nielsen #3).
// The button says how many results you will get before you apply (visibility of system status, Nielsen #1).
function FilterSheet({ initial, count, onApply, onClose }) {
  const [f, setF] = useState(initial);
  const toggle = (k, v) => setF(s => ({ ...s, [k]: s[k].includes(v) ? s[k].filter(x => x !== v) : [...s[k], v] }));
  const n = count(f).length;
  const Group = ({ k, title, items }) => (
    <fieldset style={{ border: 0, padding: 0, margin: "0 0 18px" }}><legend className="label" style={{ marginBottom: 10 }}>{title}</legend>
      <div className="pills">{items.map(v => { const on = f[k].includes(v); return <button key={v} type="button" className="pill" aria-pressed={on} onClick={() => toggle(k, v)}>{on && <Icon name="check" />}{SHORT[v] || v}</button>; })}</div>
    </fieldset>
  );
  return (
    <Sheet title="Filters" onClose={onClose} labelId="flt-t">
      <Group k="cats" title="Category" items={CATEGORIES} />
      <Group k="places" title="Where it was" items={PLACES} />
      <fieldset style={{ border: 0, padding: 0, margin: "0 0 14px" }}><legend className="label" style={{ marginBottom: 10 }}>When</legend>
        <div className="pills">{WHEN.map(([v, l]) => <button key={l} type="button" className="pill" aria-pressed={f.when === v} onClick={() => setF({ ...f, when: v })}>{f.when === v && <Icon name="check" />}{l}</button>)}</div>
      </fieldset>
      <label className="check" style={{ marginBottom: 14 }}><input type="checkbox" checked={f.hide} onChange={(e) => setF({ ...f, hide: e.target.checked })} />Hide items already returned</label>
      <div className="btn-row"><Btn kind="secondary" onClick={() => setF({ cats: [], places: [], when: "", hide: false })}>Clear all</Btn>
        <Btn onClick={() => onApply(f)} disabled={n === 0}>{n === 0 ? "No results" : `Show ${n} ${n === 1 ? "result" : "results"}`}</Btn></div>
    </Sheet>
  );
}
