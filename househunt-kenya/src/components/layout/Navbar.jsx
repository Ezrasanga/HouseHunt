import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../common/Icon";
import NotificationCenter from "../common/NotificationCenter";
import ThemeToggle from "../common/ThemeToggle";

export default function Navbar({ tab, setTab, user, logout, setAuthModal, onChangePassword, favoritesCount = 0 }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const navigateTo = target => {
    if (target === "tenant" && user?.role !== "tenant") {
      setTab("home");
    } else if (target === "landlord" && user?.role !== "landlord") {
      navigate("/login", { state: { role: "landlord" } });
    } else {
      setTab(target);
    }
    setMobileOpen(false);
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const closeOnEscape = event => event.key === "Escape" && setMobileOpen(false);
    const closeOnOutsideClick = event => {
      if (!menuRef.current?.contains(event.target)) setMobileOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, [mobileOpen]);

  return (
    <header className="hdr">
      <button className="logo" type="button" aria-label="HABITATIONVIEW CONNECT 💫 home" onClick={() => navigateTo("home")}>HABITATIONVIEW CONNECT <span aria-hidden="true">💫</span></button>
      <button
        className={`mobile-nav-toggle${mobileOpen ? " is-open" : ""}`}
        type="button"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
        aria-controls="primary-navigation"
        onClick={() => setMobileOpen(open => !open)}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>
      <div ref={menuRef} id="primary-navigation" className={`nav-panel${mobileOpen ? " open" : ""}`}>
        <nav className="hnav" aria-label="Primary navigation">
          {[["home", "Home"], ["tenant", "Find a Home"], ["saved", "Saved Homes"], ["landlord", "For Landlords"], ["guide", "How It Works"]].map(([t, l]) => (
            <button
              key={t}
              type="button"
              className={`nb${tab === t ? " on" : ""}`}
              aria-current={tab === t ? "page" : undefined}
              onClick={() => navigateTo(t)}
            >
              {t === "home" && <Icon name="home" />}
              {l}{t === "saved" && favoritesCount > 0 && <span className="nav-count">{favoritesCount}</span>}
            </button>
          ))}
          {user?.role === "admin" && (
            <button type="button" className={`nb adm${tab === "admin" ? " on" : ""}`} aria-current={tab === "admin" ? "page" : undefined} onClick={() => navigateTo("admin")}>
              <Icon name="shield" /> Admin
            </button>
          )}
        </nav>
        <div className="hdr-actions">
          <NotificationCenter onNavigate={target => { setTab(target); setMobileOpen(false); }} />
          <ThemeToggle />
          {user ? (
            <div className="userpill">
              <div className={`uav${user.role === "admin" ? " adm" : ""}`}>{user.role === "admin" ? "A" : user.data.name[0]}</div>
              <span>{user.role === "admin" ? "Administrator" : user.data.name.split(" ")[0]}</span>
              <button className="sout" onClick={() => { setMobileOpen(false); onChangePassword(); }}>Change password</button>
              <button className="sout" onClick={() => { setMobileOpen(false); logout(); }}>Sign out</button>
            </div>
          ) : (
            <>
              <button className="admin-login-link" onClick={() => { setMobileOpen(false); setAuthModal("admin"); }}>
                <Icon name="shield" /> Admin
              </button>
              <button className="nav-btn-ghost" onClick={() => { setMobileOpen(false); setAuthModal("tenant"); }}>Tenant Login</button>
              <button className="nav-btn-primary" onClick={() => { setMobileOpen(false); setAuthModal("landlord"); }}>Landlord Login</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
