import { useState } from "react";
import { useStore } from "../data/store.jsx";

const STATUS_LABEL = { available:"Disponibile", low_stock:"Scorte basse", missing:"Mancante" };
const STATUS_ORDER = { missing:0, low_stock:1, available:2 };
const MAT_STATUS_OPTS = ["available","low_stock","missing"];

function InlineCell({ value, onSave, type="text", style={} }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const commit = () => { setEditing(false); if (draft !== value) onSave(type==="number" ? Number(draft)||0 : draft); };
  const base = { background:"var(--bg-elevated)", border:"1px solid var(--blue-dim)", borderRadius:"var(--radius-sm)", color:"var(--text-primary)", padding:"2px 6px", fontFamily: type==="number" ? "var(--mono)" : "inherit", fontSize:"inherit", outline:"none", ...style };
  if (editing) return (
    <input type={type} value={draft} autoFocus
      onChange={e => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={e => { if(e.key==="Enter") commit(); if(e.key==="Escape"){ setEditing(false); setDraft(value); } }}
      style={{ ...base, width: type==="number" ? 70 : "100%", textAlign: type==="number" ? "right" : "left" }}
    />
  );
  return (
    <span onClick={() => { setDraft(value); setEditing(true); }} title="Clicca per modificare"
      style={{ cursor:"text", borderBottom:"1px dashed var(--border-light)", ...style }}>
      {value}
    </span>
  );
}

export default function MaterialsPanel({ onSelectProject }) {
  const { projects, updateMaterial, commitMaterial, addMaterial, deleteMaterial, getMaterialStats } = useStore();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selProject, setSelProject] = useState("all");

  const allMaterials = projects.flatMap(p => p.materials.map(m => ({ ...m, projectName:p.name, projectId:p.id })));

  const filtered = allMaterials
    .filter(m => {
      if (filter !== "all" && m.status !== filter) return false;
      if (selProject !== "all" && m.projectId !== selProject) return false;
      if (search && !m.name.toLowerCase().includes(search.toLowerCase()) && !m.location.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a,b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

  const counts = {
    all: allMaterials.length,
    missing: allMaterials.filter(m=>m.status==="missing").length,
    low_stock: allMaterials.filter(m=>m.status==="low_stock").length,
    available: allMaterials.filter(m=>m.status==="available").length,
  };

  const selectStyle = {
    background:"var(--bg-elevated)", border:"1px solid var(--border)", color:"var(--text-secondary)",
    padding:"6px 10px", borderRadius:"var(--radius-md)", fontSize:11, fontFamily:"var(--sans)",
  };

  return (
    <div className="page-content">
      <div style={{ fontSize:16, fontWeight:600, color:"var(--text-primary)", marginBottom:4 }}>Materiali</div>
      <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:20 }}>
        Inventario globale — clicca qualsiasi cella per modificare inline
      </div>

      <div className="grid-4 mb-20">
        {[
          { value:counts.missing, label:"Mancanti", accent:"var(--red)", border:"var(--red-dim)" },
          { value:counts.low_stock, label:"Scorte basse", accent:"var(--amber)", border:"var(--amber-dim)" },
          { value:counts.available, label:"Disponibili", accent:"var(--green)", border:"var(--green-dim)" },
          { value:counts.all, label:"Totale voci" },
        ].map((s,i) => (
          <div key={i} className="card" style={s.border ? { borderColor:s.border } : {}}>
            <div className="stat-value" style={{ color:s.accent||"var(--text-primary)" }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex-between mb-16" style={{ gap:12, flexWrap:"wrap" }}>
        <div className="flex-center gap-8">
          {[
            { id:"all", label:"Tutti" },
            { id:"missing", label:"Mancanti" },
            { id:"low_stock", label:"Scorte basse" },
            { id:"available", label:"Disponibili" },
          ].map(f => (
            <button key={f.id} className={`btn${filter===f.id?" primary":""}`} onClick={() => setFilter(f.id)}>
              {f.label} <span className="mono" style={{ fontSize:10 }}>({counts[f.id]})</span>
            </button>
          ))}
        </div>
        <div className="flex-center gap-8">
          <select value={selProject} onChange={e=>setSelProject(e.target.value)} style={selectStyle}>
            <option value="all">Tutti i progetti</option>
            {projects.map(p=><option key={p.id} value={p.id}>{p.id} — {p.name.split("—")[0].trim()}</option>)}
          </select>
          <input type="text" placeholder="Cerca..." value={search} onChange={e=>setSearch(e.target.value)}
            style={{ ...selectStyle, color:"var(--text-primary)", width:200 }}
          />
        </div>
      </div>

      <div className="card" style={{ padding:0, overflow:"hidden" }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Stato</th>
                <th>ID</th>
                <th>Materiale</th>
                <th style={{ textAlign:"right" }}>Qtà</th>
                <th>Unità</th>
                <th>Posizione</th>
                <th>Progetto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign:"center", padding:32, color:"var(--text-muted)" }}>Nessun materiale trovato</td></tr>
              ) : filtered.map(mat => (
                <tr key={`${mat.projectId}-${mat.id}`} style={mat.status==="missing" ? { background:"rgba(255,87,87,0.04)" } : {}}>
                  <td>
                    <select value={mat.status}
                      onChange={e => { updateMaterial(mat.projectId, mat.id, "status", e.target.value); commitMaterial(); }}
                      className={`badge ${mat.status}`}
                      style={{ cursor:"pointer", border:"1px solid", appearance:"none", fontFamily:"var(--mono)", paddingRight:20,
                        backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23505668'/%3E%3C/svg%3E")`,
                        backgroundRepeat:"no-repeat", backgroundPosition:"right 6px center" }}
                    >
                      {MAT_STATUS_OPTS.map(o=><option key={o} value={o}>{STATUS_LABEL[o]}</option>)}
                    </select>
                  </td>
                  <td className="mono text-muted" style={{ fontSize:10 }}>{mat.id}</td>
                  <td className="text-primary" style={{ fontWeight:500 }}>
                    <InlineCell value={mat.name} onSave={v=>{ updateMaterial(mat.projectId,mat.id,"name",v); commitMaterial(); }} style={{ fontSize:12 }} />
                  </td>
                  <td style={{ textAlign:"right", paddingRight:4 }}>
                    <InlineCell value={mat.quantity} type="number" onSave={v=>{ updateMaterial(mat.projectId,mat.id,"quantity",v); commitMaterial(); }} />
                  </td>
                  <td>
                    <InlineCell value={mat.unit} onSave={v=>{ updateMaterial(mat.projectId,mat.id,"unit",v); commitMaterial(); }} style={{ fontSize:11, color:"var(--text-muted)", fontFamily:"var(--mono)" }} />
                  </td>
                  <td style={{ fontSize:11 }}>
                    <InlineCell value={mat.location} onSave={v=>{ updateMaterial(mat.projectId,mat.id,"location",v); commitMaterial(); }} style={{ fontSize:11 }} />
                  </td>
                  <td>
                    <button onClick={()=>onSelectProject(mat.projectId)} style={{ fontSize:10, color:"var(--blue)", background:"var(--blue-bg)", border:"1px solid var(--blue-dim)", padding:"2px 8px", borderRadius:"var(--radius-sm)", cursor:"pointer", fontFamily:"var(--mono)" }}>{mat.projectId}</button>
                  </td>
                  <td>
                    <button onClick={()=>deleteMaterial(mat.projectId,mat.id)} title="Elimina" style={{ color:"var(--text-muted)", fontSize:14, opacity:0.4, transition:"opacity 0.1s", padding:"0 2px" }}
                      onMouseEnter={e=>e.target.style.opacity=1} onMouseLeave={e=>e.target.style.opacity=0.4}>×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selProject !== "all" && (
          <div style={{ padding:"10px 14px", borderTop:"1px solid var(--border)" }}>
            <button onClick={()=>addMaterial(selProject)} style={{ fontSize:11, color:"var(--blue)", background:"var(--blue-bg)", border:"1px dashed var(--blue-dim)", borderRadius:"var(--radius-md)", padding:"6px 16px", cursor:"pointer" }}>
              + Aggiungi materiale a {selProject}
            </button>
          </div>
        )}
      </div>

      {counts.missing > 0 && (
        <div style={{ marginTop:16 }}>
          <div className="section-title mb-12" style={{ color:"var(--red)" }}>✕ Azioni richieste — Materiali mancanti</div>
          {allMaterials.filter(m=>m.status==="missing").map(m => (
            <div key={`${m.projectId}-${m.id}`} className="alert-item error mb-8">
              <span className="alert-icon">✕</span>
              <div className="alert-body">
                <div className="alert-title">{m.name}</div>
                <div className="alert-meta">Progetto: {m.projectId} · Posizione: {m.location}</div>
              </div>
              <span style={{ fontSize:10, color:"var(--red)", fontFamily:"var(--mono)", cursor:"pointer" }} onClick={()=>onSelectProject(m.projectId)}>→ Apri</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
