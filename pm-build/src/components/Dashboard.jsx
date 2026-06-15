import { useStore } from "../data/store.jsx";
import { format } from "date-fns";
import { it } from "date-fns/locale";

function StatusBadge({ status }) {
  const labels = { active:"Attivo", pending:"In attesa", completed:"Completato" };
  return <span className={`badge ${status}`}><span className="dot" />{labels[status]}</span>;
}

function ProgressBar({ milestones }) {
  const done = milestones.filter(m => m.completed).length;
  const pct = milestones.length ? Math.round((done / milestones.length) * 100) : 0;
  return (
    <div>
      <div className="flex-between mb-4" style={{ fontSize:10, color:"var(--text-muted)" }}>
        <span>Milestone</span>
        <span className="mono">{done}/{milestones.length} — {pct}%</span>
      </div>
      <div className="progress-bar"><div className="progress-fill" style={{ width:`${pct}%` }} /></div>
    </div>
  );
}

export default function Dashboard({ onSelectProject }) {
  const { projects, getMaterialStats, getGlobalAlerts } = useStore();
  const alerts = getGlobalAlerts();
  const active = projects.filter(p => p.status === "active").length;
  const pending = projects.filter(p => p.status === "pending").length;
  const missingMats = alerts.filter(a => a.type === "missing").length;
  const urgentDeadlines = alerts.filter(a => a.type === "deadline" && a.daysLeft <= 3).length;

  return (
    <div className="page-content">
      <div className="mb-20">
        <div style={{ fontSize:16, fontWeight:600, color:"var(--text-primary)", marginBottom:4 }}>Overview progetti</div>
        <div style={{ fontSize:12, color:"var(--text-muted)" }}>{format(new Date(),"EEEE d MMMM yyyy",{locale:it})}</div>
      </div>

      <div className="grid-4 mb-20">
        {[
          { value: projects.length, label:"Progetti totali" },
          { value: active, label:"Attivi", accent:"var(--green)" },
          { value: pending, label:"In attesa", accent:"var(--amber)" },
          { value: missingMats, label:"Materiali mancanti", accent: missingMats > 0 ? "var(--red)" : undefined },
        ].map((s,i) => (
          <div key={i} className="card" style={s.accent ? { borderColor: s.accent.replace("var(","var(--").replace(")","-dim)").replace("var(--var(--","var(--") } : {}}>
            <div className="stat-value" style={{ color: s.accent || "var(--text-primary)" }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {urgentDeadlines > 0 && (
        <div className="alert-item error mb-20">
          <span className="alert-icon">⚠</span>
          <div className="alert-body">
            <div className="alert-title">{urgentDeadlines} scadenza/e urgente/i nei prossimi 3 giorni</div>
            <div className="alert-meta">Controlla la sezione Alerts per i dettagli</div>
          </div>
        </div>
      )}

      <div className="section-title mb-12">Tutti i progetti</div>
      <div className="grid-2">
        {projects.map(project => {
          const stats = getMaterialStats(project);
          const hasMissing = stats.missing > 0;
          const start = format(new Date(project.start_date),"d MMM",{locale:it});
          const end = format(new Date(project.end_date),"d MMM yyyy",{locale:it});
          return (
            <div
              key={project.id}
              className="project-card"
              onClick={() => onSelectProject(project.id)}
              style={hasMissing ? { borderColor:"var(--red-dim)" } : {}}
            >
              <div className="flex-between mb-8">
                <div className="project-id">{project.id}</div>
                <StatusBadge status={project.status} />
              </div>
              <div className="project-name">{project.name}</div>
              <div className="project-service">{project.service}</div>
              <div className="flex-center gap-8 mb-12" style={{ fontSize:11, color:"var(--text-muted)" }}>
                <span className="mono">{start}</span><span>→</span><span className="mono">{end}</span>
              </div>
              <div className="mb-12"><ProgressBar milestones={project.milestones} /></div>
              <div className="flex-between">
                <div className="flex-center gap-8">
                  {[
                    { key:"designer_3d", color:"blue" },
                    { key:"production_director", color:"orange" },
                    { key:"client", color:"green" },
                  ].map(r => {
                    const name = project.supervisors[r.key];
                    const init = name ? name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2) : "?";
                    return (
                      <div key={r.key} className="flex-center gap-4">
                        <div className={`sup-avatar ${r.color}`} style={{ width:18, height:18, fontSize:8 }}>{init}</div>
                        <span style={{ fontSize:11, color:"var(--text-secondary)" }}>{name || "—"}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex-center gap-8" style={{ fontSize:11 }}>
                  {stats.missing > 0 && <span style={{ color:"var(--red)", fontFamily:"var(--mono)" }}>✕{stats.missing}</span>}
                  {stats.low > 0 && <span style={{ color:"var(--amber)", fontFamily:"var(--mono)" }}>⚠{stats.low}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
