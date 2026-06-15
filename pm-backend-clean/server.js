const express = require("express");
const cors    = require("cors");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const path    = require("path");
const os      = require("os");
const { getDb, query, run, buildProject } = require("./db");

const app        = express();
const PORT       = process.env.PORT       || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "pm-terminal-secret-change-in-production";

// ── Detect local IP ────────────────────────────────────────────────────────────
function getLocalIP() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "YOUR-LOCAL-IP";
}

// ── Middleware ─────────────────────────────────────────────────────────────────
// Allow requests from any origin on the local network
app.use(cors({
  origin: true,          // reflect the request origin
  credentials: true,
}));
app.use(express.json());

// Serve the built React frontend
const PUBLIC_DIR = path.join(__dirname, "public");
app.use(express.static(PUBLIC_DIR));

// ── Auth helpers ───────────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer "))
    return res.status(401).json({ error: "Non autenticato" });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Sessione scaduta, effettua nuovamente il login" });
  }
}

function supervisorOnly(req, res, next) {
  if (req.user.role !== "supervisor")
    return res.status(403).json({ error: "Accesso riservato al supervisore" });
  next();
}

// ── Health check ───────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// ── Auth ───────────────────────────────────────────────────────────────────────
app.post("/api/login", async (req, res) => {
  await getDb();
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: "Username e password richiesti" });

  const rows = query("SELECT * FROM users WHERE username = ?", [username]);
  if (!rows.length) return res.status(401).json({ error: "Credenziali non valide" });

  const user  = rows[0];
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: "Credenziali non valide" });

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: "8h" }
  );
  res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// ── Projects ───────────────────────────────────────────────────────────────────
app.get("/api/projects", authMiddleware, async (req, res) => {
  await getDb();
  const rows = query("SELECT * FROM projects ORDER BY start_date");
  res.json(rows.map(buildProject));
});

app.get("/api/projects/:id", authMiddleware, async (req, res) => {
  await getDb();
  const rows = query("SELECT * FROM projects WHERE id = ?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: "Progetto non trovato" });
  res.json(buildProject(rows[0]));
});

app.patch("/api/projects/:id", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const allowed = ["name", "description", "status", "start_date", "end_date", "service"];
  const fields  = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: "Nessun campo valido da aggiornare" });

  const setClauses = fields.map(([k]) => `${k} = ?`).join(", ");
  run(`UPDATE projects SET ${setClauses} WHERE id = ?`, [...fields.map(([, v]) => v), req.params.id]);

  const rows = query("SELECT * FROM projects WHERE id = ?", [req.params.id]);
  res.json(buildProject(rows[0]));
});

// ── Supervisors ────────────────────────────────────────────────────────────────
app.patch("/api/projects/:id/supervisors", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const { role, name } = req.body;
  run(
    "INSERT OR REPLACE INTO supervisors (project_id, role, name) VALUES (?, ?, ?)",
    [req.params.id, role, name]
  );
  res.json({ ok: true });
});

// ── Milestones ─────────────────────────────────────────────────────────────────
// Both roles: toggle completed
app.patch("/api/milestones/:id/toggle", authMiddleware, async (req, res) => {
  await getDb();
  const rows = query("SELECT * FROM milestones WHERE id = ?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: "Milestone non trovata" });

  const current = rows[0].completed === 1 || rows[0].completed === "1";
  run("UPDATE milestones SET completed = ? WHERE id = ?", [current ? 0 : 1, req.params.id]);
  res.json({ completed: !current });
});

// Supervisor only: edit label or date
app.patch("/api/milestones/:id", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const allowed = ["label", "due_date"];
  const fields  = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: "Nessun campo valido da aggiornare" });

  const setClauses = fields.map(([k]) => `${k} = ?`).join(", ");
  run(`UPDATE milestones SET ${setClauses} WHERE id = ?`, [...fields.map(([, v]) => v), req.params.id]);
  res.json({ ok: true });
});

// Supervisor only: add milestone
app.post("/api/projects/:id/milestones", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const id        = `M-${Date.now()}`;
  const label     = req.body.label    || "Nuova milestone";
  const due_date  = req.body.due_date || new Date().toISOString().slice(0, 10);
  const maxOrder  = query("SELECT MAX(sort_order) as m FROM milestones WHERE project_id = ?", [req.params.id]);
  const sortOrder = ((maxOrder[0] && maxOrder[0].m) || 0) + 1;

  run(
    "INSERT INTO milestones (id, project_id, label, due_date, completed, sort_order) VALUES (?,?,?,?,0,?)",
    [id, req.params.id, label, due_date, sortOrder]
  );
  res.json({ id, project_id: req.params.id, label, due_date, completed: false, sort_order: sortOrder });
});

// Supervisor only: delete milestone
app.delete("/api/milestones/:id", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  run("DELETE FROM milestones WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
});

// ── Materials ──────────────────────────────────────────────────────────────────
// Both roles: change status only
app.patch("/api/materials/:id/status", authMiddleware, async (req, res) => {
  await getDb();
  const { status } = req.body;
  if (!["available", "low_stock", "missing"].includes(status))
    return res.status(400).json({ error: "Stato non valido" });

  run("UPDATE materials SET status = ? WHERE id = ?", [status, req.params.id]);
  res.json({ ok: true, status });
});

// Supervisor only: edit any material field
app.patch("/api/materials/:id", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const allowed = ["name", "quantity", "unit", "location", "status"];
  const fields  = Object.entries(req.body).filter(([k]) => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: "Nessun campo valido da aggiornare" });

  const setClauses = fields.map(([k]) => `${k} = ?`).join(", ");
  run(`UPDATE materials SET ${setClauses} WHERE id = ?`, [...fields.map(([, v]) => v), req.params.id]);
  res.json({ ok: true });
});

// Supervisor only: add material
app.post("/api/projects/:id/materials", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const id        = `MAT-${Date.now()}`;
  const name      = req.body.name     || "Nuovo materiale";
  const quantity  = req.body.quantity || 1;
  const unit      = req.body.unit     || "pz";
  const location  = req.body.location || "Magazzino A";
  const status    = req.body.status   || "available";
  const maxOrder  = query("SELECT MAX(sort_order) as m FROM materials WHERE project_id = ?", [req.params.id]);
  const sortOrder = ((maxOrder[0] && maxOrder[0].m) || 0) + 1;

  run(
    "INSERT INTO materials (id, project_id, name, quantity, unit, location, status, sort_order) VALUES (?,?,?,?,?,?,?,?)",
    [id, req.params.id, name, quantity, unit, location, status, sortOrder]
  );
  res.json({ id, project_id: req.params.id, name, quantity, unit, location, status, sort_order: sortOrder });
});

// Supervisor only: delete material
app.delete("/api/materials/:id", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  run("DELETE FROM materials WHERE id = ?", [req.params.id]);
  res.json({ ok: true });
});

// ── Users ──────────────────────────────────────────────────────────────────────
app.get("/api/users", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  res.json(query("SELECT id, username, role FROM users"));
});

app.post("/api/users", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const { username, password, role } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Username e password richiesti" });

  const hash = bcrypt.hashSync(password, 10);
  try {
    run("INSERT INTO users (username, password_hash, role) VALUES (?,?,?)", [username, hash, role || "worker"]);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: "Username già esistente" });
  }
});

app.patch("/api/users/:id/password", authMiddleware, supervisorOnly, async (req, res) => {
  await getDb();
  const { password } = req.body;
  if (!password) return res.status(400).json({ error: "Password richiesta" });
  run("UPDATE users SET password_hash = ? WHERE id = ?", [bcrypt.hashSync(password, 10), req.params.id]);
  res.json({ ok: true });
});

// ── SPA fallback — must be last ────────────────────────────────────────────────
app.use((req, res) => {
  const indexPath = path.join(PUBLIC_DIR, "index.html");
  const fs = require("fs");
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send(`
      <html><body style="font-family:monospace;padding:40px;background:#0d0e10;color:#e8eaf0">
        <h2 style="color:#4a9eff">✅ PM Terminal API is running</h2>
        <p>Server on port ${PORT} — frontend not yet deployed to public/</p>
        <p>API health: <a href="/api/health" style="color:#4ecb8d">/api/health</a></p>
      </body></html>
    `);
  }
});

// ── Boot ───────────────────────────────────────────────────────────────────────
getDb().then(() => {
  const ip = getLocalIP();
  app.listen(PORT, "0.0.0.0", () => {
    console.log("\n╔══════════════════════════════════════════╗");
    console.log("║       PM Terminal — Valentino Structure  ║");
    console.log("╚══════════════════════════════════════════╝");
    console.log(`\n  Local (this machine):  http://localhost:${PORT}`);
    console.log(`  Network (other PCs):   http://${ip}:${PORT}`);
    console.log("\n  Logins:");
    console.log("  ┌─────────────┬───────────────┬──────────────────────┐");
    console.log("  │ supervisor  │ supervisor123 │ Accesso completo     │");
    console.log("  │ worker1     │ worker123     │ Solo stato           │");
    console.log("  │ worker2     │ worker123     │ Solo stato           │");
    console.log("  └─────────────┴───────────────┴──────────────────────┘");
    console.log(`\n  Database:  ${require("path").join(__dirname, "data.sqlite")}`);
    console.log("  Ctrl+C to stop\n");
  });
}).catch(err => {
  console.error("❌ Database init failed:", err.message);
  process.exit(1);
});
