import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate, Link } from "react-router-dom";
import { currentUser, isAdmin, onAuthChange } from "./data/api.js";
import { DeskQueue, DeskClaim } from "./screens/Desk.jsx";
import { TabBar, ModeBar, Icon } from "./components/ui.jsx";
import Welcome from "./screens/Welcome.jsx";
import Login from "./screens/Login.jsx";
import Forgot from "./screens/Forgot.jsx";
import Home from "./screens/Home.jsx";
import ReportChoice from "./screens/ReportChoice.jsx";
import ReportLost from "./screens/ReportLost.jsx";
import ReportFound from "./screens/ReportFound.jsx";
import { LostSubmitted, FoundPosted } from "./screens/ReportSuccess.jsx";
import Search from "./screens/Search.jsx";
import ItemDetails from "./screens/ItemDetails.jsx";
import Claim from "./screens/Claim.jsx";
import ClaimSent from "./screens/ClaimSent.jsx";
import Activity from "./screens/Activity.jsx";
import Notifications from "./screens/Notifications.jsx";
import Account from "./screens/Account.jsx";
import ResetPassword from "./screens/ResetPassword.jsx";

const NO_TABS = ["/welcome", "/login", "/forgot", "/reset", "/claim/", "/report/lost", "/report/found", "/desk"];
const WHITE = ["/welcome", "/login", "/forgot", "/reset", "/item/", "/claim/"];

function NotFound({ user }) {
  return (
    <main className="notfound enter"><div className="state"><span className="circle"><Icon name="explore_off" /></span><h1 style={{ fontSize: 20, fontWeight: 700 }}>This page doesn't exist</h1>
      <p>The link may be old or mistyped.</p><div className="btns"><Link className="btn primary block" to={user ? "/home" : "/welcome"}>{user ? "Go to Home" : "Go to the start"}</Link></div></div></main>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined); const [admin, setAdmin] = useState(null); const [adminFor, setAdminFor] = useState(null);
  const [expired, setExpired] = useState(false);
  const loc = useLocation(); const nav = useNavigate(); const userRef = useRef(user); userRef.current = user;
  useEffect(() => { currentUser().then(setUser).catch(() => setUser(null)); }, []);
  // session expired or signed out in another tab: back to Sign in with a message, the posts are safe (Section 5.2)
  useEffect(() => onAuthChange((event) => {
    if (event === "SIGNED_OUT" && userRef.current) { setExpired(true); setUser(null); }
  }), []);
  useEffect(() => {
    if (user) isAdmin().then(a => { setAdmin(a); setAdminFor(user.id); }).catch(() => { setAdmin(false); setAdminFor(user.id); });
    else if (user === null) { setAdmin(false); setAdminFor(null); }
  }, [user]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  if (user === undefined) return <div className="phone no-tabs" aria-busy="true" />;

  const deskOnly = (el) => (!user || adminFor !== user.id ? <main aria-busy="true" /> : admin ? el : <Navigate to="/home" replace />);
  const showTabs = user && !NO_TABS.some(p => loc.pathname.startsWith(p));
  const white = WHITE.some(p => loc.pathname.startsWith(p));
  const guard = (el) => (user ? el : <Navigate to="/welcome" replace state={{ from: loc.pathname + loc.search }} />);
  const logout = () => { setExpired(false); setUser(null); nav("/welcome", { replace: true }); };
  const login = (u) => { setExpired(false); setUser(u); };
  return (
    <div className={"phone" + (showTabs ? "" : " no-tabs") + (white ? " white" : "")}>
      <ModeBar />
      <Routes>
        <Route path="/welcome" element={user ? <Navigate to="/home" replace /> : <Welcome />} />
        <Route path="/login" element={user ? <Navigate to={loc.state?.from || "/home"} replace /> : <Login onLogin={login} expired={expired} />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="/home" element={guard(<Home user={user} admin={!!admin} />)} />
        <Route path="/desk" element={guard(deskOnly(<DeskQueue onLogout={logout} />))} />
        <Route path="/desk/claim/:id" element={guard(deskOnly(<DeskClaim />))} />
        <Route path="/report" element={guard(<ReportChoice />)} />
        <Route path="/report/lost" element={guard(<ReportLost />)} />
        <Route path="/report/lost/done/:id" element={guard(<LostSubmitted />)} />
        <Route path="/report/found" element={guard(<ReportFound />)} />
        <Route path="/report/found/done/:id" element={guard(<FoundPosted />)} />
        <Route path="/search" element={guard(<Search />)} />
        <Route path="/item/:id" element={guard(<ItemDetails />)} />
        <Route path="/claim/:id" element={guard(<Claim />)} />
        <Route path="/claim-sent/:id" element={guard(<ClaimSent />)} />
        <Route path="/activity" element={guard(<Activity />)} />
        <Route path="/notifications" element={guard(<Notifications />)} />
        <Route path="/account" element={guard(<Account user={user} admin={!!admin} onLogout={logout} />)} />
        <Route path="/" element={<Navigate to={user ? "/home" : "/welcome"} replace />} />
        <Route path="*" element={<NotFound user={user} />} />
      </Routes>
      {showTabs && <TabBar />}
    </div>
  );
}
