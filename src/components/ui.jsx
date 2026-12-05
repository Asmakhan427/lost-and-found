// Shared components – the same parts and variants as the Figma section "Simple · Design System" (report Section 2.3).
import { useEffect, useLayoutEffect, useRef, useState, useCallback, Children, cloneElement, isValidElement } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { MODE, tagId, notifications } from "../data/api.js";

// red dot on the bell when something is unread (visibility of system status, Nielsen #1)
export function useUnread() {
  const [n, setN] = useState(0);
  useEffect(() => { let on = true; notifications().then(l => on && setN(l.filter(x => !x.read).length)).catch(() => {}); return () => { on = false; }; }, []);
  return n;
}

export const Icon = ({ name, fill, size, label, style, className = "" }) => (
  <span className={"icon" + (fill ? " fill" : "") + (className ? " " + className : "")} style={size ? { fontSize: size, ...style } : style} aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined}>{name}</span>
);

// stagger: children rise one after another (45 ms apart) – motion explains that a list just loaded (Nielsen #1)
export function Stagger({ children, className = "stack", as: Tag = "div", ...rest }) {
  let i = 0;
  return <Tag className={className + " stagger"} {...rest}>{Children.map(children, (c) => (isValidElement(c) ? cloneElement(c, { style: { ...(c.props.style || {}), "--i": Math.min(i++, 8) } }) : c))}</Tag>;
}

// page header: title (or greeting + name) with one round icon button on the right
export function Header({ title, greet, icon, label, onIcon, dot }) {
  return (
    <header className="header">
      {greet ? <div className="grow"><p className="greet">{greet}</p><h1 className="ellipsis">{title}</h1></div> : <h1 className="grow">{title}</h1>}
      {icon && <button className="icon-btn" onClick={onIcon} aria-label={label}><Icon name={icon} />{dot && <span className="dot" aria-hidden="true" />}</button>}
    </header>
  );
}
export function BellButton({ dot }) {
  const nav = useNavigate();
  return <button className="icon-btn" onClick={() => nav("/notifications")} aria-label={dot ? "Notifications, new" : "Notifications"}><Icon name="notifications" />{dot && <span className="dot" aria-hidden="true" />}</button>;
}

// top bar: back (or close) is always in the same place (consistency Nielsen #4, easy exit Nielsen #3)
export function TopBar({ title, onBack, icon = "arrow_back", right }) {
  const nav = useNavigate();
  const back = onBack || (() => (window.history.length > 1 ? nav(-1) : nav("/home")));
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={back} aria-label={icon === "close" ? "Close" : "Back"}><Icon name={icon} /></button>
      <h1 className="ellipsis">{title}</h1>
      {right}
    </header>
  );
}

// notch tab bar: five labelled tabs; the open one rises into a navy ball that slides to the tab you tap (Nielsen #1, #6)
const TABS = [["/home", "home", "Home"], ["/search", "search", "Search"], ["/report", "add_box", "Report"], ["/activity", "inbox", "Activity"], ["/account", "person", "Account"]];
export function TabBar() {
  const { pathname } = useLocation(); const nav = useRef(null); const [x, setX] = useState(null); const [ready, setReady] = useState(false);
  const own = TABS.findIndex(([to]) => pathname === to || pathname.startsWith(to + "/"));
  // pages opened from Search (item, claim sent) keep Search open; success pages of a report keep Report open
  const idx = own >= 0 ? own : /^\/(item|claim-sent)\//.test(pathname) ? 1 : pathname.startsWith("/desk") ? 0 : -1;
  useLayoutEffect(() => {
    const place = () => { const n = nav.current; if (!n) return; const a = n.querySelectorAll("a")[Math.max(idx, 0)]; if (!a) return;
      const r = a.getBoundingClientRect(), b = n.getBoundingClientRect(); setX(r.left - b.left + r.width / 2); };
    place(); window.addEventListener("resize", place); return () => window.removeEventListener("resize", place);
  }, [idx]);
  useEffect(() => { if (x != null && !ready) requestAnimationFrame(() => setReady(true)); }, [x, ready]);
  const cur = TABS[Math.max(idx, 0)];
  return (
    <nav className={"tabbar" + (idx < 0 ? " none" : "") + (ready ? " ready" : "")} aria-label="Main" ref={nav} style={x != null ? { "--x": x + "px" } : { visibility: "hidden" }}>
      <span className="bar" aria-hidden="true" />
      {idx >= 0 && <span className="ball" aria-hidden="true"><Icon key={cur[1]} name={cur[1]} fill /></span>}
      {TABS.map(([to, ic, label]) => (
        <NavLink key={to} to={to} className={() => (idx >= 0 && TABS[idx][0] === to ? "active" : "")} aria-current={idx >= 0 && TABS[idx][0] === to ? "page" : undefined}>
          <Icon name={ic} />{label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Btn({ kind = "primary", block, loading, children, className = "", ...rest }) {
  return (
    <button className={`btn ${kind}${block ? " block" : ""} ${className}`} disabled={loading || rest.disabled} aria-busy={loading || undefined} {...rest}>
      {loading && <span className="spin" aria-hidden="true" />}{children}
    </button>
  );
}

// boxed field: label always visible above (Nielsen #6); error in red with an icon and words (Nielsen #9, WCAG 1.4.1)
export function Field({ id, label, optional, help, error, count, icon, trail, children, multi }) {
  return (
    <div className={"field" + (error ? " invalid" : "")}>
      <label htmlFor={id}>{label}{optional && <span className="opt">{optional}</span>}</label>
      <div className={"box" + (multi ? " multi" : "")}>{icon && <Icon name={icon} style={multi ? { marginTop: 13 } : undefined} />}{children}{trail}</div>
      {(error || help || count) && (
        <span className={"hint" + (error ? " err" : "")} id={id + "-hint"} role={error ? "alert" : undefined}>
          {error && <Icon name="error" />}<span>{error || help}</span>{count && <span className="count">{count}</span>}
        </span>
      )}
    </div>
  );
}

export const Badge = ({ status, children }) => <span className={"badge " + status}>{children || status}</span>;

const CAT = {
  "Phone or wallet": ["#FAEEDA", "#633806", "account_balance_wallet"], "Student RFID card": ["#E1F5EE", "#085041", "badge"],
  "Charger or cable": ["#E6E7F5", "#2F3168", "power"], "Bottle": ["#E6F1FB", "#0C447C", "water_bottle"], "Bag": ["#EDE7F6", "#4A2C82", "backpack"],
  "Keys": ["#FCE9E2", "#8A3312", "key"], "Clothing": ["#E8F0E4", "#2F5A1F", "checkroom"], "Other": ["#E8EBF3", "#1E2A47", "category"],
};
export const catStyle = (c) => CAT[c] || CAT.Other;

// luggage-tag card – the app's signature element (looks like a real lost-property tag: Nielsen #2)
export function TagCard({ post, to, right, meta, as }) {
  const [bg, fg, ic] = catStyle(post.category);
  const inner = (
    <>
      <span className="stub" aria-hidden="true"><span>{tagId(post)}</span></span>
      <span className="body">
        <span className="cat" style={{ background: bg, color: fg }}>{post.photo ? <img src={post.photo} alt="" loading="lazy" /> : <Icon name={post.icon || ic} />}</span>
        <span className="t"><b>{post.title}</b><small>{meta || `${post.place} · ${post.ago || post.time || ""}`}</small></span>
        {right !== undefined ? right : <Badge status={post.status} />}
      </span>
    </>
  );
  const label = `${post.title}, ${tagId(post)}, ${post.place}, ${post.status}`;
  if (to) return <Link to={to} className="tag swing" aria-label={label}>{inner}</Link>;
  return <div className={"tag swing" + (as === "pressed" ? " pressed" : "")}>{inner}</div>;
}
export function TagSkeleton() {
  return (
    <div className="tag" aria-hidden="true"><span className="stub" /><span className="body"><span className="skel" style={{ width: 46, height: 46, borderRadius: 12 }} />
      <span className="t"><span className="skel" style={{ display: "block", width: "64%", height: 12 }} /><span className="skel" style={{ display: "block", width: "40%", height: 10, marginTop: 8 }} /></span></span></div>
  );
}
export function Loading({ text, n = 2 }) {
  return <div className="stack" aria-busy="true" role="status"><p className="loading-line"><span className="spin" aria-hidden="true" />{text}</p>{Array.from({ length: n }, (_, i) => <TagSkeleton key={i} />)}</div>;
}

export function PickupCard({ top, bottom, code }) {
  return <div className="pickup" role="group" aria-label={`${top}. Pickup code ${code.split("").join(" ")}`}><span><b>{top}</b><small>{bottom}</small></span><span className="code" aria-hidden="true">{code}</span></div>;
}

export function Banner({ tone = "info", icon, children }) {
  const text = typeof children === "string" ? children : [].concat(children).filter(c => typeof c === "string").join(" ");
  // the wifi icon only for connection problems; other warnings get an info mark (the icon must match the message, Nielsen #2)
  const auto = tone === "error" ? "error" : tone === "success" ? "check_circle" : tone === "warning" ? (/offline|internet|connect/i.test(text) ? "wifi_off" : "info") : "info";
  return <div className={"banner " + tone} role={tone === "error" ? "alert" : "status"}><Icon name={icon || auto} /><span>{children}</span></div>;
}

export function StateCard({ icon, title, body, tone, children }) {
  return (
    <div className={"state" + (tone === "error" ? " error" : "")} role={tone === "error" ? "alert" : "status"}>
      <span className="circle"><Icon name={icon} /></span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {children && <div className="btns">{children}</div>}
    </div>
  );
}

export function Section({ title, more, onMore, to, note }) {
  return (
    <div className="section"><h2>{title}</h2>
      {to ? <Link to={to} className="more">{more}</Link> : more ? <button className="more" onClick={onMore}>{more}</button> : note ? <span className="note">{note}</span> : null}</div>
  );
}

// segmented tabs: a navy thumb slides to the open tab (Nielsen #1)
export function Segment({ items, value, onChange, label }) {
  const on = Math.max(0, items.findIndex(([k]) => k === value));
  return (
    <div className="seg" role="tablist" aria-label={label} style={{ "--on": on, "--n": items.length }}>
      <span className="thumb" aria-hidden="true" />
      {items.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

// focus stays inside an open dialog or sheet, and returns to where it was when it closes (WCAG 2.4.3)
function useTrap(ref, onClose) {
  useEffect(() => {
    const prev = document.activeElement; const el = ref.current;
    const items = () => [...el.querySelectorAll("button:not(:disabled), [href], input, textarea, select, [tabindex]:not([tabindex='-1'])")];
    (el.querySelector("[data-autofocus]") || items()[items().length - 1] || el).focus();
    const k = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
      if (e.key === "Tab") { const f = items(); if (!f.length) return; const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    el.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { el.removeEventListener("keydown", k); document.body.style.overflow = ""; prev?.focus?.(); };
  }, [ref, onClose]);
}

// confirmation dialog as an overlay: Esc, Cancel or a tap outside closes it (Nielsen #3, Golden Rule 6)
export function Dialog({ title, body, cancel = "Cancel", action, danger, busy, onCancel, onAction, children }) {
  const ref = useRef(null); useTrap(ref, onCancel);
  return (
    <div className="scrim" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b" ref={ref} tabIndex={-1}>
        <h3 id="dlg-t">{title}</h3>
        {body && <p id="dlg-b">{body}</p>}
        {children}
        <div className="acts">
          <Btn kind="text" onClick={onCancel} disabled={busy}>{cancel}</Btn>
          <Btn kind={danger ? "danger solid" : "primary"} onClick={onAction} loading={busy} data-autofocus>{action}</Btn>
        </div>
      </div>
    </div>
  );
}

export function Sheet({ title, onClose, children, labelId = "sheet-t", closeLabel = "Close" }) {
  const ref = useRef(null); useTrap(ref, onClose);
  return (
    <div className="scrim sheet-scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={labelId} ref={ref} tabIndex={-1}>
        <span className="grab" aria-hidden="true" />
        <div className="row between" style={{ marginBottom: 10 }}><h3 id={labelId} className="grow">{title}</h3>
          <button className="icon-btn plain" onClick={onClose} aria-label={closeLabel}><Icon name="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

export function Toast({ text, action, onAction, onDone, tone, ms = 5000 }) {
  useEffect(() => { const t = setTimeout(onDone, ms); return () => clearTimeout(t); }, [onDone, ms, text]);
  return <div className={"toast" + (tone === "error" ? " err" : "")} role="status" aria-live="polite"><Icon name={tone === "error" ? "error" : "check_circle"} /><span>{text}</span>{action && <button onClick={onAction}>{action}</button>}</div>;
}

export const Skeleton = ({ w = "100%", h = 14, r = 8, style }) => <div className="skel" style={{ width: w, height: h, borderRadius: r, ...style }} />;

// success tick that draws itself once (Golden Rule 4: closure)
export function SuccessTop({ title, body }) {
  return (
    <div className="success" role="status">
      <span className="mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 21 l7 7 l14 -15" fill="none" stroke="#1E7A55" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      <h1>{title}</h1>{body && <p>{body}</p>}
    </div>
  );
}

export const fmtTime = (hhmm) => (hhmm ? new Date("2000-01-01T" + hhmm).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "");
export const fmtDate = (d) => d ? new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";

// loads data and tracks loading / error / offline so every screen can show the Section 5 states
export function useLoad(fn, deps = []) {
  const [st, set] = useState({ loading: true, data: null, error: null });
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const seq = useRef(0);
  const run = useCallback(() => {
    const n = ++seq.current;                                  // ignore answers to older requests (fast typing, quick tab switches)
    set(s => ({ ...s, loading: true, error: null }));
    fn().then(data => { if (alive.current && n === seq.current) set({ loading: false, data, error: null }); })
        .catch(e => { if (alive.current && n === seq.current) set({ loading: false, data: null, error: e?.message === "offline" ? "offline" : "error" }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(run, [run]);
  return { ...st, retry: run };
}
export function useOnline() {
  const [on, setOn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); window.addEventListener("online", a); window.addEventListener("offline", b); return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); }; }, []);
  return on;
}
// warn before the tab is closed or reloaded while a form has unsaved answers (Golden Rule 5, prevent errors)
export function useUnsaved(dirty) {
  useEffect(() => { if (!dirty) return; const h = (e) => { e.preventDefault(); e.returnValue = ""; }; window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h); }, [dirty]);
}
export const ModeBar = () => MODE === "mock" && !/[?&]shot=1/.test(location.search) ? <div className="modebar" role="note">Demo data · nothing is sent to a server</div> : null;
export const initial = (u) => ((u?.name || u?.email || "?").trim()[0] || "?").toUpperCase();
export const displayName = (u) => u?.name || (u?.email || "").split("@")[0] || "Student";
