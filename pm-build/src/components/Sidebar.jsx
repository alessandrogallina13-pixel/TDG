import { useState, useEffect } from "react";
import { useStore } from "../data/store.jsx";

const VIEWS = [
  { id: "dashboard", label: "Dashboard", icon: "⬛" },
  { id: "gantt", label: "Timeline", icon: "▬" },
  { id: "materials", label: "Materials", icon: "◈" },
  { id: "alerts", label: "Alerts", icon: "◉" },
];

export default function Sidebar({ currentView, onNavigate }) {
  const { getGlobalAlerts, user, logout, isSupervisor } = useStore();
  const [time, setTime] = useState(new Date());
  const alerts = getGlobalAlerts();
  const errorCount = alerts.filter(a => a.type === "missing").length;
  const warnCount = alerts.filter(a => a.type !== "missing").length;

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  const pad = n => String(n).padStart(2, "0");
  const timeStr = `${pad(time.getHours())}:${pad(time.getMinutes())}:${pad(time.getSeconds())}`;
  const dateStr = time.toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">VS</div>
        <div>
          <div className="logo-text">PM Terminal</div>
          <div className="logo-sub">Valentino Structure</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {VIEWS.map(v => (
          <div key={v.id} className={`nav-item${currentView === v.id ? " active" : ""}`} onClick={() => onNavigate(v.id)}>
            <span style={{ fontSize: 12 }}>{v.icon}</span>
            {v.label}
            {v.id === "alerts" && errorCount > 0 && <span className="nav-badge">{errorCount}</span>}
            {v.id === "alerts" && errorCount === 0 && warnCount > 0 && <span className="nav-badge amber">{warnCount}</span>}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div style={{ marginBottom: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <div style={{
              width: 24, height: 24, borderRadius: "50%",
              background: isSupervisor ? "var(--orange-dim)" : "var(--blue-dim)",
              color: isSupervisor ? "var(--orange)" : "var(--blue)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 10, fontWeight: 600, flexShrink: 0,
            }}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 500, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.username}
              </div>
              <div style={{
                fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em",
                color: isSupervisor ? "var(--orange)" : "var(--blue)",
              }}>
                {isSupervisor ? "Supervisore" : "Operatore"}
              </div>
            </div>
            <button
              onClick={logout}
              title="Esci"
              style={{ fontSize: 11, color: "var(--text-muted)", padding: "2px 6px", borderRadius: 4, border: "1px solid var(--border)", background: "var(--bg-elevated)", cursor: "pointer", transition: "color 0.1s" }}
              onMouseEnter={e => e.target.style.color = "var(--text-primary)"}
              onMouseLeave={e => e.target.style.color = "var(--text-muted)"}
            >
              ↩
            </button>
          </div>
          {isSupervisor && (
            <div style={{ fontSize: 9, color: "var(--text-muted)", background: "var(--orange-bg)", border: "1px solid var(--orange-dim)", borderRadius: 4, padding: "2px 8px", textAlign: "center", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Accesso completo
            </div>
          )}
          {!isSupervisor && (
            <div style={{ fontSize: 9, color: "var(--text-muted)", background: "var(--blue-bg)", border: "1px solid var(--blue-dim)", borderRadius: 4, padding: "2px 8px", textAlign: "center", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Sola lettura + stato
            </div>
          )}
        </div>
        <div className="sidebar-clock">{timeStr}</div>
        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>{dateStr}</div>
      </div>
    </aside>
  );
}
