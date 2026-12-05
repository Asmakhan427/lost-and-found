// One data API for the whole app. With VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY set it uses Supabase
// (real login, database, server-side checks in supabase/schema.sql); without them it uses mock data in local storage.
import { createClient } from "@supabase/supabase-js";
import { SEED_POSTS, SEED_NOTIFS, SEED_CLAIMS } from "./seed.js";

const URL = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
// VITE_FORCE_MOCK=1 runs on the demo data even when keys are set (handy for testing the states)
export const sb = URL && KEY && import.meta.env.VITE_FORCE_MOCK !== "1" ? createClient(URL, KEY) : null;
export const MODE = sb ? "supabase" : "mock";

// the same rules as Section 5 – checked here for instant feedback and again on the server (never trust the app alone)
// FAST emails can carry a campus part, e.g. f240649@cfd.nu.edu.pk or name@lhr.nu.edu.pk
export const EMAIL_RULE = /^[^\s@]+@([a-z0-9-]+\.)?nu\.edu\.pk$/i;
export function checkLogin(email, password) {
  const e = {};
  if (!email.trim()) e.email = "Enter your university email.";
  else if (!EMAIL_RULE.test(email.trim())) e.email = "Use your university email (ending in nu.edu.pk).";
  if (password.length < 8) e.password = "At least 8 characters.";
  return e;
}

// ---------- mock store ----------
const K = "lf-store-v5";   // v5: lost reports in the demo data
const delay = (ms = 650) => new Promise(r => setTimeout(r, ms));
function load() {
  try { const s = JSON.parse(localStorage.getItem(K)); if (s) return s; } catch {}
  // the seed items were found 9–13 Nov; move them so the latest is today and the day pills show real recent days
  const shift = Math.round((new Date(isoDay() + "T00:00") - new Date("2026-11-13T00:00")) / 86400000);
  const moved = SEED_POSTS.map(p => { const d = new Date(p.date + "T00:00"); d.setDate(d.getDate() + shift); return { ...p, date: isoDay(d) }; });
  return { posts: moved, claims: SEED_CLAIMS.map(c => ({ ...c, created_at: new Date(Date.now() - 40 * 60000).toISOString() })), notifs: SEED_NOTIFS, user: null, nextId: 100 };
}
function save(s) { try { localStorage.setItem(K, JSON.stringify(s)); } catch {} }
function offlineGuard() { if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("offline"); }
// add ?fail=1 to the URL to show the error states in the demo
function failGuard() { if (new URLSearchParams(location.search).get("fail") === "1") throw new Error("server"); }

// ---------- auth ----------
const nameOf = (u) => (u?.user_metadata?.full_name || "").trim();
// "Remember me" off: the session ends when the browser is closed (sessionStorage is cleared then)
const TEMP = "lf-temp-session", ALIVE = "lf-alive";
function rememberChoice(remember) { try { if (remember) localStorage.removeItem(TEMP); else { localStorage.setItem(TEMP, "1"); sessionStorage.setItem(ALIVE, "1"); } } catch {} }
async function endTempSession() {
  try { if (localStorage.getItem(TEMP) && !sessionStorage.getItem(ALIVE)) { localStorage.removeItem(TEMP); await signOut(); return true; } } catch {}
  return false;
}
export async function resendVerify(email) {
  offlineGuard();
  if (sb) { const { error } = await sb.auth.resend({ type: "signup", email: email.trim() }); if (error) throw new Error(error.message.toLowerCase().includes("rate") ? "Too many emails were sent. Please wait a few minutes and try again." : error.message); return; }
  await delay();
}
export async function currentUser() {
  if (await endTempSession()) return null;
  if (sb) { const { data } = await sb.auth.getUser(); return data.user ? { id: data.user.id, email: data.user.email, name: nameOf(data.user) } : null; }
  // demo mode only: ?demo=1 logs in the demo student (used for screenshots and the demo video)
  const s = load();
  if (!s.user && new URLSearchParams(location.search).get("demo") === "1") { s.user = { id: "me", email: "asma@nu.edu.pk" }; save(s); }
  return s.user;
}
export async function signIn(email, password, remember = true) {
  offlineGuard(); rememberChoice(remember);
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    // plain-language errors that say what to do next (Nielsen #9: help users recover from errors)
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("api key")) throw new Error("The app can't reach the database (set-up problem). Please try again later.");
      if (m.includes("not confirmed")) throw new Error("Confirm your email first – open the link we sent to your university inbox, then log in.");
      if (m.includes("invalid")) throw new Error("Email or password is wrong. New here? Tap Sign up first to create your account.");
      throw new Error(error.message);
    }
    return { id: data.user.id, email: data.user.email, name: nameOf(data.user) };
  }
  await delay(); failGuard();
  const s = load(); const e = email.trim().toLowerCase();
  s.user = { id: "me", email: e, name: (s.names || {})[e] || "" }; save(s); return s.user;
}
// returns "verify" when a link was emailed, "ready" when the account can sign in straight away
export async function signUp(email, password, name = "") {
  offlineGuard();
  if (sb) {
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: location.origin + "/login", data: { full_name: name.trim() } } });
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("api key")) throw new Error("The app can't reach the database (set-up problem). Please try again later.");
      if (m.includes("already")) throw new Error("This email already has an account. Sign in instead.");
      if (m.includes("university email") || m.includes("database error")) throw new Error("Use your university email (ending in nu.edu.pk).");
      if (m.includes("rate limit")) throw new Error("Too many emails were sent. Please wait a few minutes and try again.");
      throw new Error(error.message);
    }
    // Supabase hides "already registered" behind an empty identities list
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error("This email already has an account. Sign in instead.");
    return data.user && data.session ? "ready" : "verify";
  }
  await delay(); failGuard();
  const s = load(); s.names = { ...(s.names || {}), [email.trim().toLowerCase()]: name.trim() }; save(s);
  return "verify";
}
// session expiry: tells the app when Supabase signs the student out (token expired or revoked)
export function onAuthChange(cb) {
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}
export const tagId = (p) => "LF-" + String(p?.id ?? "").padStart(4, "0");
// forgot password: Supabase emails a link that opens /reset, where the student sets a new password
export async function sendReset(email) {
  offlineGuard();
  if (!EMAIL_RULE.test(email.trim())) throw new Error("Use your university email (ending in nu.edu.pk).");
  if (sb) {
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + "/reset" });
    if (error) throw new Error(error.message.toLowerCase().includes("rate") ? "Too many emails were sent. Please wait a few minutes and try again." : error.message);
  } else await delay();
  return `We sent a reset link to ${email.trim()}. Open it on this device to choose a new password.`;
}
export async function setNewPassword(pw) {
  offlineGuard();
  if (pw.length < 8) throw new Error("At least 8 characters.");
  if (sb) { const { error } = await sb.auth.updateUser({ password: pw }); if (error) throw new Error(error.message); }
  else await delay();
}
export async function signOut() { if (sb) await sb.auth.signOut(); const s = load(); s.user = null; save(s); }

// ---------- posts ----------
const ICON = { "Phone or wallet": "account_balance_wallet", "Student RFID card": "badge", "Charger or cable": "power", "Bottle": "water_bottle", "Bag": "backpack", "Keys": "key", "Clothing": "checkroom", "Other": "inventory_2" };

// ---------- dates and times (every post shows a real time; lists are newest first) ----------
export const isoDay = (d = new Date()) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
export function lastDays(n = 5) {            // today and the 4 days before, for the day pills
  return Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (n - 1 - i));
    return { key: isoDay(d), short: d.toLocaleDateString("en-GB", { weekday: "short" }), n: String(d.getDate()).padStart(2, "0"), long: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }) }; });
}
function whenOf(p) {
  if (p.time && p.date) { const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(p.time); if (m) { const d = new Date(p.date + "T00:00"); d.setHours((+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0), +m[2]); return d.getTime(); } }
  if (p.created_at) return new Date(p.created_at).getTime();
  return p.date ? new Date(p.date + "T12:00").getTime() : 0;
}
export function relTime(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "Just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago";
  return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
const clock = (ms) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const shape = (p) => { const w = whenOf(p); return { ...p, icon: p.icon || ICON[p.category] || "inventory_2", when: w, time: p.time || clock(w), ago: relTime(w) }; };
const newestFirst = (a, b) => b.when - a.when;

// keyword search across name, place and category; commas and brackets are stripped so they can't break the query
export async function listPosts({ q = "", day = "", kind = "found" } = {}) {
  offlineGuard();
  const t = q.trim().replace(/[%,()*\\]/g, " ").replace(/\s+/g, " ").trim();
  if (sb) {
    let r = sb.from("posts").select("*").eq("kind", kind);
    if (t) r = r.or(`title.ilike.%${t}%,place.ilike.%${t}%,category.ilike.%${t}%,description.ilike.%${t}%`); else if (day) r = r.eq("date", day);
    const { data, error } = await r; if (error) throw error; return data.map(shape).sort(newestFirst);
  }
  await delay(); failGuard();
  const low = t.toLowerCase();
  return load().posts.filter(p => p.kind === kind && (low ? (p.title + " " + p.category + " " + p.place + " " + (p.description || "")).toLowerCase().includes(low) : !day || p.date === day)).map(shape).sort(newestFirst);
}
export const listFound = (o = {}) => listPosts({ ...o, kind: "found" });
export async function recentFound() {
  const all = await listFound({});
  return all.filter(p => p.status !== "returned").slice(0, 4);
}
export async function getPost(id) {
  offlineGuard();
  if (sb) { const { data, error } = await sb.from("posts").select("*").eq("id", id).maybeSingle(); if (error) throw error; return data && shape(data); }
  await delay(500); failGuard();
  const p = load().posts.find(x => String(x.id) === String(id)); return p ? shape(p) : null;
}
export async function createPost(kind, form) {
  offlineGuard();
  const row = { kind, title: form.title.trim().slice(0, 80), category: form.category, place: form.place.trim(), date: form.date, time: form.time ? clock(new Date("2000-01-01T" + form.time).getTime()) : null, description: (form.description || "").trim().slice(0, 300), photo: form.photo || null };
  if (sb) {
    const { data, error } = await sb.from("posts").insert(row).select().single(); if (error) throw new Error(error.message);
    if (form.secret?.trim().length >= 3) await sb.from("post_secrets").insert({ post_id: data.id, secret: form.secret.trim().slice(0, 300) });   // only the poster and the desk can read it
    return shape(data);
  }
  await delay(900); failGuard();
  const s = load(); const now = new Date().toISOString();
  const p = { ...row, id: s.nextId++, status: "open", owner: "me", created_at: now, secret: (form.secret || "").trim() || null }; s.posts.push(p);
  s.notifs.unshift({ id: s.nextId++, text: kind === "lost" ? "Your report was submitted: " + row.title : "Your item is posted: " + row.title, link: "/activity", read: false, created_at: now });
  save(s); return shape(p);
}
export async function matchesFor(post) {
  const all = await listFound({});
  return all.filter(p => p.category === post.category && p.status === "open").slice(0, 2);
}
export async function myPosts() {
  offlineGuard();
  if (sb) { const u = await currentUser(); const { data, error } = await sb.from("posts").select("*").eq("owner", u.id).order("created_at", { ascending: false }); if (error) throw error; return data.map(shape); }
  await delay(); failGuard();
  return load().posts.filter(p => p.owner === "me").map(shape).sort(newestFirst);
}
export async function setStatus(id, status) {
  if (sb) { const { error } = await sb.from("posts").update({ status }).eq("id", id); if (error) throw error; return; }
  const s = load(); const p = s.posts.find(x => x.id === id); if (p) p.status = status; save(s);
}

// ---------- claims ----------
export async function sendClaim(postId, detail) {
  offlineGuard();
  if (detail.trim().length < 10) throw new Error("Describe the detail in at least 10 characters.");
  if (sb) {
    const { error } = await sb.from("claims").insert({ post_id: postId, detail: detail.trim() });
    if (error) {
      console.error("sendClaim", error);
      if (error.code === "23505") throw new Error("You have already claimed this item. Follow it in Activity → My claims.");
      if (error.code === "42501") throw new Error("This item can't be claimed – it may be your own post or already returned.");
      throw new Error(error.message);
    }
    return;
  }
  await delay(900); failGuard();
  const s = load(); const now = new Date().toISOString();
  if (s.claims.some(c => c.claimant === "me" && String(c.post_id) === String(postId))) throw new Error("You have already claimed this item. Follow it in Activity → My claims.");
  const p = s.posts.find(x => String(x.id) === String(postId));
  if (p && (p.owner === "me" || p.status === "returned")) throw new Error("This item can't be claimed – it may be your own post or already returned.");
  const id = s.nextId++;
  s.claims.push({ id, post_id: postId, detail: detail.trim(), status: "sent", created_at: now, claimant: "me", claimant_email: s.user?.email });
  if (p && p.status === "open") p.status = "claimed";
  s.notifs.unshift({ id: s.nextId++, text: "Your claim was sent to the Lost & Found desk: " + (p?.title || "item"), link: "/activity?tab=claims", read: false, created_at: now });
  s.notifs.unshift({ id: s.nextId++, to: "desk", text: "New claim to check: " + (p?.title || "item"), link: "/desk/claim/" + id, read: false, created_at: now });
  save(s);
}
export async function myClaims() {
  offlineGuard();
  if (sb) { const u = await currentUser(); const { data, error } = await sb.from("claims").select("*, posts(*)").eq("claimant", u.id).order("created_at", { ascending: false }); if (error) throw error; return data.map(c => ({ ...c, post: c.posts && shape(c.posts) })); }
  await delay(); failGuard();
  const s = load(); return s.claims.filter(c => c.claimant === "me").slice().reverse().map(c => ({ ...c, post: shape(s.posts.find(p => String(p.id) === String(c.post_id)) || {}) }));
}

// ---------- Lost & Found desk (admins): only the desk approves claims, never the finder ----------
// demo mode: an email that starts with "desk" or "admin" (e.g. desk@nu.edu.pk) logs in as desk staff
export async function isAdmin() {
  if (sb) { const u = await currentUser(); if (!u) return false; const { data } = await sb.from("admins").select("user_id").eq("user_id", u.id).maybeSingle(); return !!data; }
  return /^(desk|admin)/i.test(load().user?.email || "");
}
export async function deskClaims() {
  offlineGuard();
  if (sb) { const { data, error } = await sb.from("claims").select("*, posts(*)").order("created_at", { ascending: false }); if (error) throw error; return data.map(c => ({ ...c, post: c.posts && shape(c.posts) })); }
  await delay(); failGuard();
  const s = load(); return s.claims.slice().reverse().map(c => ({ ...c, post: shape(s.posts.find(p => String(p.id) === String(c.post_id)) || {}) }));
}
export async function deskClaim(id) {
  offlineGuard();
  if (sb) {
    const { data, error } = await sb.from("claims").select("*, posts(*)").eq("id", id).maybeSingle(); if (error) throw error; if (!data) return null;
    const { data: sec } = await sb.from("post_secrets").select("secret").eq("post_id", data.post_id).maybeSingle();
    return { ...data, post: data.posts && shape(data.posts), secret: sec?.secret || null };
  }
  await delay(500); failGuard();
  const s = load(); const c = s.claims.find(x => String(x.id) === String(id)); if (!c) return null;
  const p = s.posts.find(x => String(x.id) === String(c.post_id)); return { ...c, post: p && shape(p), secret: p?.secret || null };
}
// status: "approved" (claimant gets a pickup code), "rejected" (with a reason), "collected" (handed over at the desk)
export async function reviewClaim(id, status, note = null) {
  offlineGuard();
  if (sb) {
    const { data, error } = await sb.from("claims").update({ status, desk_note: note }).eq("id", id).select().single();
    if (error) throw new Error(error.message); return data;
  }
  await delay(700);
  const s = load(); const c = s.claims.find(x => String(x.id) === String(id)); const p = s.posts.find(x => String(x.id) === String(c.post_id));
  const now = new Date().toISOString(); c.status = status; c.desk_note = note; c.reviewed_at = now;
  const toClaimant = (text) => { if (c.claimant === "me") s.notifs.unshift({ id: s.nextId++, text, link: "/activity?tab=claims", read: false, created_at: now }); };
  if (status === "approved") { c.pickup_code = c.pickup_code || "LF-" + String(Math.floor(Math.random() * 10000)).padStart(4, "0"); toClaimant(`Approved: collect ${p.title} at the Lost & Found desk with your student card. Pickup code ${c.pickup_code}`); }
  if (status === "rejected") { toClaimant(`Your claim for ${p.title} was not approved${note ? ": " + note : "."}`); if (p.status === "claimed" && !s.claims.some(x => x !== c && String(x.post_id) === String(p.id) && ["sent", "approved"].includes(x.status))) p.status = "open"; }
  if (status === "collected") { p.status = "returned"; toClaimant(`You collected ${p.title}. Glad it is back with you!`); }
  save(s); return c;
}

// desk asks the claimant for one more detail (claim stays "sent"); the claimant answers from Activity → My claims.
// On Supabase this needs supabase/fix_ask_detail.sql (notification + the claimant may add to their own open claim).
export async function askForDetail(id, question) {
  offlineGuard();
  const note = "More detail needed: " + question.trim();
  if (sb) { const { error } = await sb.from("claims").update({ desk_note: note }).eq("id", id); if (error) throw new Error(error.message); return; }
  await delay(600);
  const s = load(); const c = s.claims.find(x => String(x.id) === String(id)); if (!c) throw new Error("This claim is not available.");
  const p = s.posts.find(x => String(x.id) === String(c.post_id)); c.desk_note = note; c.reviewed_at = new Date().toISOString();
  if (c.claimant === "me") s.notifs.unshift({ id: s.nextId++, text: `The desk needs more detail for ${p?.title || "your claim"}: ${question.trim()}`, link: "/activity?tab=claims", read: false, created_at: new Date().toISOString() });
  save(s);
}
export async function addClaimDetail(id, extra) {
  offlineGuard();
  const add = extra.trim(); if (add.length < 5) throw new Error("Add at least a few words.");
  if (sb) {
    const { data: cur, error: e1 } = await sb.from("claims").select("detail").eq("id", id).single(); if (e1) throw new Error(e1.message);
    const { error } = await sb.from("claims").update({ detail: (cur.detail + "\n\nMore: " + add).slice(0, 400), desk_note: null }).eq("id", id);
    if (error) throw new Error(error.message.includes("row-level") ? "The desk can't receive replies yet. Please tell them at the desk." : error.message); return;
  }
  await delay(600);
  const s = load(); const c = s.claims.find(x => String(x.id) === String(id)); if (!c) throw new Error("This claim is not available.");
  c.detail = (c.detail + "\n\nMore: " + add).slice(0, 400); c.desk_note = null;
  const p = s.posts.find(x => String(x.id) === String(c.post_id));
  s.notifs.unshift({ id: s.nextId++, to: "desk", text: "A student added detail to their claim: " + (p?.title || "item"), link: "/desk/claim/" + c.id, read: false, created_at: new Date().toISOString() });
  save(s);
}

// ---------- notifications ----------
export async function markRead(ids) {
  if (!ids.length) return;
  if (sb) { await sb.from("notifications").update({ read: true }).in("id", ids); return; }
  const s = load(); s.notifs.forEach(n => { if (ids.includes(n.id)) n.read = true; }); save(s);
}
export async function notifications() {
  offlineGuard();
  if (sb) { const { data, error } = await sb.from("notifications").select("*").order("created_at", { ascending: false }); if (error) throw error; return data.map(n => ({ ...n, time: relTime(new Date(n.created_at).getTime()), today: isoDay(new Date(n.created_at)) === isoDay() })); }
  await delay(); failGuard();
  const desk = await isAdmin();
  return load().notifs.filter(n => (n.to === "desk") === desk).map(n => ({ ...n, time: n.created_at ? relTime(new Date(n.created_at).getTime()) : n.time, today: n.created_at ? isoDay(new Date(n.created_at)) === isoDay() : !/day/.test(n.time || "") }));
}
export function resetDemo() { localStorage.removeItem(K); }
