import { useStore } from "../data/store.jsx";
import { format } from "date-fns";
import { it } from "date-fns/locale";

export default function AlertsView({ onSelectProject }) {
  const { getGlobalAlerts } = useStore();
  const alerts = getGlobalAlerts();
  const deadlines = alerts.filter(a=>a.type==="deadline").sort((a,b)=>a.daysLeft-b.daysLeft);
  const missing = alerts.filter(a=>a.type==="missing");
  const lowStock = alerts.filter(a=>a.type==="low_stock");
  const unassigned = alerts.filter(a=>a.type==="unassigned");
  const total = alerts.length;
  const critical = missing.length + deadlines.filter(d=>d.daysLeft<=2).length;

  const ActionBtn = ({ label, color, bg, border, onClick }) => (
    <button onClick={onClick} style={{ fontSize:10, color, background:bg, border:`1px solid ${border}`, padding:"2px 10px", borderRadius:"4px", cursor:"pointer", whiteSpace:"nowrap", fontFamily:"var(--mono)" }}>
      {label}
    </button>
  );

  return (
    <div className="page-content">
      <div style={{ fontSize:16, fontWeight:600, color:"var(--text-primary)", marginBottom:4 }}>Centro notifiche</div>
      <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:20 }}>{total} notifiche attive · {critical} critiche</div>

      <div className="grid-4 mb-20">
        {[
          { value:missing.length, label:"Materiali mancanti", color:"var(--red)", border:"var(--red-dim)" },
          { value:deadlines.length, label:"Scadenze imminenti", color:"var(--amber)", border:"var(--amber-dim)" },
          { value:lowStock.length, label:"Scorte basse", color:"var(--orange)" },
          { value:unassigned.length, label:"Ruoli non assegnati", color:"var(--text-muted)" },
        ].map((s,i)=>(
          <div key={i} className="card" style={s.border ? { borderColor:s.border } : {}}>
            <div className="stat-value" style={{ color:s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {deadlines.length > 0 && (
        <div className="mb-20">
          <div className="section-title mb-12" style={{ color:"var(--amber)" }}>⏱ Scadenze nei prossimi 7 giorni ({deadlines.length})</div>
          {deadlines.map((a,i)=>(
            <div key={i} className={`alert-item ${a.daysLeft<=2?"error":"warn"}`}>
              <span className="alert-icon">{a.daysLeft<=2?"🔴":"🟡"}</span>
              <div className="alert-body">
                <div className="alert-title">{a.label}</div>
                <div className="alert-meta">{a.project} · Scade in <strong>{a.daysLeft===0?"oggi":`${a.daysLeft} giorni`}</strong> · {format(new Date(a.due_date),"d MMM yyyy",{locale:it})}</div>
              </div>
              <ActionBtn label="→ Apri" color="var(--amber)" bg="var(--amber-bg)" border="var(--amber-dim)" onClick={()=>onSelectProject(a.projectId)} />
            </div>
          ))}
        </div>
      )}

      {missing.length > 0 && (
        <div className="mb-20">
          <div className="section-title mb-12" style={{ color:"var(--red)" }}>✕ Materiali mancanti — azione richiesta ({missing.length})</div>
          {missing.map((a,i)=>(
            <div key={i} className="alert-item error">
              <span className="alert-icon">✕</span>
              <div className="alert-body">
                <div className="alert-title">{a.material}</div>
                <div className="alert-meta">Progetto: {a.project}</div>
              </div>
              <ActionBtn label="→ Apri" color="var(--red)" bg="var(--red-bg)" border="var(--red-dim)" onClick={()=>onSelectProject(a.projectId)} />
            </div>
          ))}
        </div>
      )}

      {lowStock.length > 0 && (
        <div className="mb-20">
          <div className="section-title mb-12" style={{ color:"var(--orange)" }}>⚠ Scorte in esaurimento ({lowStock.length})</div>
          {lowStock.map((a,i)=>(
            <div key={i} className="alert-item warn">
              <span className="alert-icon">⚠</span>
              <div className="alert-body">
                <div className="alert-title">{a.material}</div>
                <div className="alert-meta">Progetto: {a.project}</div>
              </div>
              <ActionBtn label="→ Apri" color="var(--amber)" bg="var(--amber-bg)" border="var(--amber-dim)" onClick={()=>onSelectProject(a.projectId)} />
            </div>
          ))}
        </div>
      )}

      {unassigned.length > 0 && (
        <div className="mb-20">
          <div className="section-title mb-12">👤 Ruoli non assegnati ({unassigned.length})</div>
          {unassigned.map((a,i)=>(
            <div key={i} className="alert-item info">
              <span className="alert-icon">ℹ</span>
              <div className="alert-body">
                <div className="alert-title">Ruolo mancante: {a.role.replace("_"," ")}</div>
                <div className="alert-meta">Progetto: {a.project}</div>
              </div>
              <ActionBtn label="→ Assegna" color="var(--blue)" bg="var(--blue-bg)" border="var(--blue-dim)" onClick={()=>onSelectProject(a.projectId)} />
            </div>
          ))}
        </div>
      )}

      {total === 0 && (
        <div style={{ textAlign:"center", padding:"64px 24px", color:"var(--text-muted)" }}>
          <div style={{ fontSize:32, marginBottom:12, opacity:0.3 }}>✓</div>
          <div style={{ fontSize:14, color:"var(--green)", marginBottom:6 }}>Nessuna notifica attiva</div>
          <div style={{ fontSize:12 }}>Tutti i progetti sono in regola</div>
        </div>
      )}
    </div>
  );
}
