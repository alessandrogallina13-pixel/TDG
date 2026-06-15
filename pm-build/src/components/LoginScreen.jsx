import { useState } from "react";
import { useStore } from "../data/store.jsx";

export default function LoginScreen() {
  const { login } = useStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || "Credenziali non valide");
    } finally {
      setLoading(false);
    }
  };

  const inp = {
    display: "block", width: "100%", background: "var(--bg-elevated)",
    border: "1px solid var(--border)", borderRadius: "var(--radius-md)",
    color: "var(--text-primary)", padding: "10px 14px", fontSize: 13,
    fontFamily: "var(--sans)", marginBottom: 12, outline: "none",
    transition: "border-color 0.15s",
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--bg-base)",
    }}>
      <div style={{ width: 360 }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            width: 48, height: 48, background: "var(--blue)", borderRadius: 10,
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            fontFamily: "var(--mono)", fontSize: 18, fontWeight: 600, color: "#000",
            marginBottom: 20,
          }}>VS</div>
          <div style={{ fontSize: 20, fontWeight: 600, color: "var(--text-primary)", marginBottom: 4 }}>
            PM Terminal
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", letterSpacing: "0.05em", textTransform: "uppercase" }}>
            Valentino Structure
          </div>
        </div>

        <div style={{
          background: "var(--bg-surface)", border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)", padding: "28px 28px 24px",
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)", marginBottom: 20 }}>
            Accesso
          </div>

          <form onSubmit={handleSubmit}>
            <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 6 }}>Username</label>
            <input
              style={inp}
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="username"
              autoComplete="username"
              autoFocus
              onFocus={e => e.target.style.borderColor = "var(--blue-dim)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />
            <label style={{ fontSize: 11, color: "var(--text-muted)", display: "block", marginBottom: 6 }}>Password</label>
            <input
              style={{ ...inp, marginBottom: 20 }}
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              onFocus={e => e.target.style.borderColor = "var(--blue-dim)"}
              onBlur={e => e.target.style.borderColor = "var(--border)"}
            />

            {error && (
              <div style={{
                background: "var(--red-bg)", border: "1px solid var(--red-dim)",
                color: "var(--red)", borderRadius: "var(--radius-md)", padding: "8px 12px",
                fontSize: 12, marginBottom: 16,
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username || !password}
              style={{
                width: "100%", padding: "10px", borderRadius: "var(--radius-md)",
                background: loading ? "var(--bg-hover)" : "var(--blue)", border: "none",
                color: loading ? "var(--text-muted)" : "#000", fontWeight: 600, fontSize: 13,
                cursor: loading ? "default" : "pointer", fontFamily: "var(--sans)",
                transition: "all 0.15s",
              }}
            >
              {loading ? "Accesso in corso..." : "Accedi"}
            </button>
          </form>

          <div style={{ borderTop: "1px solid var(--border)", marginTop: 20, paddingTop: 16 }}>
            <div style={{ fontSize: 10, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>
              Credenziali di default
            </div>
            {[
              { user: "supervisor", pass: "supervisor123", role: "Supervisore", color: "var(--orange)" },
              { user: "worker1", pass: "worker123", role: "Operatore", color: "var(--blue)" },
            ].map(c => (
              <div
                key={c.user}
                onClick={() => { setUsername(c.user); setPassword(c.pass); }}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "6px 10px", borderRadius: "var(--radius-md)", cursor: "pointer",
                  border: "1px solid var(--border)", marginBottom: 6,
                  transition: "background 0.1s",
                }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--bg-hover)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <div>
                  <span style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--text-primary)" }}>{c.user}</span>
                  <span style={{ fontSize: 11, color: "var(--text-muted)", marginLeft: 8 }}>{c.pass}</span>
                </div>
                <span style={{
                  fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em",
                  color: c.color, background: "var(--bg-elevated)", padding: "2px 7px",
                  borderRadius: 4, border: "1px solid var(--border)",
                }}>
                  {c.role}
                </span>
              </div>
            ))}
            <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 8, lineHeight: 1.5 }}>
              Clicca una riga per precompilare
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
