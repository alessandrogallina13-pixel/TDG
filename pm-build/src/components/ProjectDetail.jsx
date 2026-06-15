import { useState } from "react";
import { useStore } from "../data/store.jsx";
import { format, differenceInDays } from "date-fns";
import { it } from "date-fns/locale";

const STATUS_OPTS = ["active","pending","completed"];
const STATUS_LABEL = { active:"Attivo", pending:"In attesa", completed:"Completato" };
const MAT_STATUS_OPTS = ["available","low_stock","missing"];
const MAT_STATUS_LABEL = { available:"Disponibile", low_stock:"Scorte basse", missing:"Mancante" };
const SUP_ROLES = [
  { key:"designer_3d", label:"3D Designer", color:"blue" },
  { key:"production_director", label:"Production Director", color:"orange" },
  { key:"client", label:"Client", color:"green" },
];

function InlineText({ value, onSave, editable = true, style = {}, multiline = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editable) return <span style={style}>{value || <span style={{ color:"var(--text-muted)" }}>—</span>}</span>;
  const commit = () => { setEditing(false); if (draft !== value) onSave(draft); };
  const cancel = () => { setEditing(false); setDraft(value); };
  const base = { background:"var(--bg-elevated)", border:"1px solid var(--blue-dim)", borderRadius:"var(--radius-sm)", color:"var(--text-primary)", padding:"3px 7px", fontFamily:"inherit", fontSize:"inherit", width:"100%", outline:"none", ...style };
  if (editing) {
    if (multiline) return <textarea value={draft} rows={3} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==="Escape")cancel();}} style={{...base,resize:"vertical",lineHeight:1.5}} autoFocus />;
    return <input value={draft} type="text" onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==="Enter")commit();if(e.key==="Escape")cancel();}} style={base} autoFocus />;
  }
  return <span onClick={()=>{setDraft(value);setEditing(true);}} title="Clicca per modificare" style={{cursor:"text",borderBottom:"1px dashed var(--border-light)",paddingBottom:1,...style}}>{value||<span style={{color:"var(--text-muted)",fontStyle:"italic"}}>—</span>}</span>;
}

function InlineNumber({ value, onSave, editable = true }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editable) return <span style={{fontFamily:"var(--mono)"}}>{value}</span>;
  const commit = () => { setEditing(false); const n=Number(draft); if(!isNaN(n)&&n!==value)onSave(n); else setDraft(value); };
  if (editing) return <input type="number" value={draft} min={0} autoFocus onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==="Enter")commit();if(e.key==="Escape"){setEditing(false);setDraft(value);}}} style={{width:70,background:"var(--bg-elevated)",border:"1px solid var(--blue-dim)",borderRadius:"var(--radius-sm)",color:"var(--text-primary)",padding:"2px 6px",fontFamily:"var(--mono)",fontSize:"inherit",outline:"none",textAlign:"right"}} />;
  return <span onClick={()=>{setDraft(value);setEditing(true);}} title="Clicca per modificare" style={{cursor:"text",borderBottom:"1px dashed var(--border-light)",fontFamily:"var(--mono)"}}>{value}</span>;
}

function StatusSelect({ value, options, labels, onChange, editable = true }) {
  if (!editable) return <span className={`badge ${value}`}><span className="dot"/>{labels[value]}</span>;
  return (
    <select value={value} onChange={e=>onChange(e.target.value)} className={`badge ${value}`}
      style={{cursor:"pointer",border:"1px solid",appearance:"none",paddingRight:20,backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23505668'/%3E%3C/svg%3E")`,backgroundRepeat:"no-repeat",backgroundPosition:"right 6px center",fontFamily:"var(--mono)"}}>
      {options.map(o=><option key={o} value={o}>{labels[o]}</option>)}
    </select>
  );
}

function RoleBadge({ isSupervisor }) {
  return (
    <div style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", padding:"2px 8px", borderRadius:4, border:"1px solid", background: isSupervisor?"var(--orange-bg)":"var(--blue-bg)", borderColor: isSupervisor?"var(--orange-dim)":"var(--blue-dim)", color: isSupervisor?"var(--orange)":"var(--blue)" }}>
      {isSupervisor ? "✦ Supervisore — accesso completo" : "◆ Operatore — solo stato milestone & materiali"}
    </div>
  );
}

function Supervisors({ projectId, supervisors, editable }) {
  const { updateSupervisor } = useStore();
  const initials = n => n?n.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2):"??";
  return (
    <div className="flex gap-8" style={{flexWrap:"wrap"}}>
      {SUP_ROLES.map(r=>(
        <div key={r.key} className="supervisor-chip">
          <div className={`sup-avatar ${r.color}`}>{initials(supervisors[r.key])}</div>
          <div>
            <div className="sup-name"><InlineText value={supervisors[r.key]||""} onSave={v=>updateSupervisor(projectId,r.key,v)} editable={editable} style={{fontSize:12,fontWeight:500}} /></div>
            <div className="sup-role">{r.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MilestonesPanel({ projectId, milestones, editable }) {
  const { toggleMilestone, updateMilestoneField, addMilestone, deleteMilestone } = useStore();
  const today = new Date();
  return (
    <div>
      {milestones.map((ms,i)=>{
        const due = new Date(ms.due_date);
        const days = differenceInDays(due, today);
        let dateColor = "var(--text-muted)";
        if(!ms.completed&&days<0) dateColor="var(--red)";
        else if(!ms.completed&&days<=7) dateColor="var(--amber)";
        return (
          <div key={ms.id} className="milestone-row" style={{alignItems:"flex-start"}}>
            <div className={`milestone-check${ms.completed?" done":""}`} style={{cursor:"pointer",marginTop:3,flexShrink:0}} onClick={()=>toggleMilestone(projectId,ms.id)} title="Clicca per completare/riaprire">
              {ms.completed?"✓":""}
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div className={`milestone-label${ms.completed?" done":""}`}>
                <InlineText value={ms.label} onSave={v=>updateMilestoneField(projectId,ms.id,"label",v)} editable={editable} style={{fontSize:12}} />
              </div>
              <div style={{fontFamily:"var(--mono)",fontSize:10,color:dateColor,marginTop:2,display:"flex",alignItems:"center",gap:8}}>
                {editable
                  ? <input type="date" value={ms.due_date} onChange={e=>updateMilestoneField(projectId,ms.id,"due_date",e.target.value)} style={{background:"transparent",border:"none",color:dateColor,fontFamily:"var(--mono)",fontSize:10,cursor:"pointer",outline:"none",padding:0}} />
                  : <span>{format(due,"d MMM yyyy",{locale:it})}</span>
                }
                {!ms.completed&&days>=0&&days<=7&&<span style={{color:"var(--amber)"}}>tra {days}g</span>}
                {!ms.completed&&days<0&&<span style={{color:"var(--red)"}}>{Math.abs(days)}g fa</span>}
              </div>
            </div>
            <div className="flex-center gap-4">
              <span style={{fontSize:10,color:"var(--text-muted)",fontFamily:"var(--mono)"}}>#{String(i+1).padStart(2,"0")}</span>
              {editable&&<button onClick={()=>deleteMilestone(projectId,ms.id)} style={{color:"var(--text-muted)",fontSize:13,padding:"0 2px",opacity:0.5,transition:"opacity 0.1s"}} onMouseEnter={e=>e.target.style.opacity=1} onMouseLeave={e=>e.target.style.opacity=0.5}>×</button>}
            </div>
          </div>
        );
      })}
      {editable&&(
        <button onClick={()=>addMilestone(projectId)} style={{marginTop:12,fontSize:11,color:"var(--blue)",background:"var(--blue-bg)",border:"1px dashed var(--blue-dim)",borderRadius:"var(--radius-md)",padding:"6px 14px",cursor:"pointer",width:"100%",textAlign:"center"}}>
          + Aggiungi milestone
        </button>
      )}
    </div>
  );
}

function MaterialsTable({ projectId, materials, editable }) {
  const { updateMaterial, commitMaterial, addMaterial, deleteMaterial } = useStore();
  return (
    <div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Materiale</th><th style={{textAlign:"right"}}>Qtà</th><th>Unità</th><th>Posizione</th><th>Stato</th>
              {editable&&<th></th>}
            </tr>
          </thead>
          <tbody>
            {materials.map(mat=>(
              <tr key={mat.id} style={mat.status==="missing"?{background:"rgba(255,87,87,0.04)"}:{}}>
                <td className="mono text-muted" style={{fontSize:10}}>{mat.id}</td>
                <td className="text-primary" style={{fontWeight:500}}>
                  <InlineText value={mat.name} onSave={v=>{updateMaterial(projectId,mat.id,"name",v);commitMaterial();}} editable={editable} style={{fontSize:12}} />
                </td>
                <td style={{textAlign:"right",paddingRight:4}}>
                  <InlineNumber value={mat.quantity} onSave={v=>{updateMaterial(projectId,mat.id,"quantity",v);commitMaterial();}} editable={editable} />
                </td>
                <td>
                  <InlineText value={mat.unit} onSave={v=>{updateMaterial(projectId,mat.id,"unit",v);commitMaterial();}} editable={editable} style={{fontSize:11,color:"var(--text-muted)",fontFamily:"var(--mono)"}} />
                </td>
                <td style={{fontSize:11}}>
                  <InlineText value={mat.location} onSave={v=>{updateMaterial(projectId,mat.id,"location",v);commitMaterial();}} editable={editable} style={{fontSize:11}} />
                </td>
                <td>
                  <StatusSelect value={mat.status} options={MAT_STATUS_OPTS} labels={MAT_STATUS_LABEL} onChange={v=>{updateMaterial(projectId,mat.id,"status",v);commitMaterial();}} editable={true} />
                </td>
                {editable&&<td><button onClick={()=>deleteMaterial(projectId,mat.id)} style={{color:"var(--text-muted)",fontSize:14,opacity:0.4,transition:"opacity 0.1s",padding:"0 2px"}} onMouseEnter={e=>e.target.style.opacity=1} onMouseLeave={e=>e.target.style.opacity=0.4}>×</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editable&&(
        <div style={{padding:"10px 12px",borderTop:"1px solid var(--border)"}}>
          <button onClick={()=>addMaterial(projectId)} style={{fontSize:11,color:"var(--blue)",background:"var(--blue-bg)",border:"1px dashed var(--blue-dim)",borderRadius:"var(--radius-md)",padding:"6px 16px",cursor:"pointer"}}>
            + Aggiungi materiale
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProjectDetail({ projectId, onBack }) {
  const { getProjectById, updateProjectStatus, updateProjectField, getMaterialStats, isSupervisor } = useStore();
  const project = getProjectById(projectId);
  if (!project) return <div className="page-content"><div className="text-muted">Progetto non trovato.</div></div>;

  const done = project.milestones.filter(m=>m.completed).length;
  const pct = project.milestones.length ? Math.round((done/project.milestones.length)*100) : 0;
  const stats = getMaterialStats(project);
  const start = format(new Date(project.start_date),"d MMM yyyy",{locale:it});
  const end = format(new Date(project.end_date),"d MMM yyyy",{locale:it});

  return (
    <div className="page-content">
      <div className="flex-between mb-16">
        <button className="back-btn" onClick={onBack}>← Torna alla dashboard</button>
        <RoleBadge isSupervisor={isSupervisor} />
      </div>

      <div className="flex-between mb-20" style={{alignItems:"flex-start",gap:16}}>
        <div style={{flex:1}}>
          <div style={{fontFamily:"var(--mono)",fontSize:11,color:"var(--text-muted)",marginBottom:6}}>{project.id} · {project.service}</div>
          <div style={{fontSize:18,fontWeight:600,color:"var(--text-primary)",marginBottom:8}}>
            <InlineText value={project.name} onSave={v=>updateProjectField(projectId,"name",v)} editable={isSupervisor} style={{fontSize:18,fontWeight:600}} />
          </div>
          <div style={{fontSize:12,color:"var(--text-secondary)",maxWidth:600}}>
            <InlineText value={project.description} onSave={v=>updateProjectField(projectId,"description",v)} editable={isSupervisor} multiline style={{fontSize:12}} />
          </div>
        </div>
        <div style={{flexShrink:0}}>
          <div style={{fontSize:10,color:"var(--text-muted)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:6}}>Stato progetto</div>
          <StatusSelect value={project.status} options={STATUS_OPTS} labels={STATUS_LABEL} onChange={v=>updateProjectStatus(projectId,v)} editable={isSupervisor} />
        </div>
      </div>

      <div className="grid-4 mb-20">
        <div className="card">
          <div className="card-title mb-8">Inizio</div>
          {isSupervisor
            ? <input type="date" value={project.start_date} onChange={e=>updateProjectField(projectId,"start_date",e.target.value)} style={{background:"transparent",border:"none",color:"var(--text-primary)",fontFamily:"var(--mono)",fontSize:13,cursor:"pointer",outline:"none",padding:0}} />
            : <div className="mono" style={{fontSize:13,color:"var(--text-primary)"}}>{start}</div>}
        </div>
        <div className="card">
          <div className="card-title mb-8">Scadenza</div>
          {isSupervisor
            ? <input type="date" value={project.end_date} onChange={e=>updateProjectField(projectId,"end_date",e.target.value)} style={{background:"transparent",border:"none",color:"var(--text-primary)",fontFamily:"var(--mono)",fontSize:13,cursor:"pointer",outline:"none",padding:0}} />
            : <div className="mono" style={{fontSize:13,color:"var(--text-primary)"}}>{end}</div>}
        </div>
        <div className="card">
          <div className="card-title mb-8">Avanzamento</div>
          <div className="mono" style={{fontSize:20,color:"var(--blue)",fontWeight:300}}>{pct}%</div>
          <div style={{marginTop:6}}><div className="progress-bar"><div className="progress-fill" style={{width:`${pct}%`}}/></div></div>
          <div style={{fontSize:10,color:"var(--text-muted)",marginTop:4}}>{done}/{project.milestones.length} milestone</div>
        </div>
        <div className="card" style={stats.missing>0?{borderColor:"var(--red-dim)"}:{}}>
          <div className="card-title mb-8">Materiali</div>
          <div className="mono" style={{fontSize:14,color:"var(--text-primary)"}}>{stats.total} voci</div>
          {stats.missing>0&&<div style={{fontSize:11,color:"var(--red)",marginTop:4}}>✕ {stats.missing} mancanti</div>}
          {stats.low>0&&<div style={{fontSize:11,color:"var(--amber)",marginTop:2}}>⚠ {stats.low} scarsi</div>}
        </div>
      </div>

      <div className="section-title mb-12">Supervisori {isSupervisor&&<span style={{fontWeight:400,textTransform:"none",letterSpacing:0,color:"var(--text-muted)",fontSize:10}}>— clicca nome per modificare</span>}</div>
      <div className="mb-20"><Supervisors projectId={projectId} supervisors={project.supervisors} editable={isSupervisor} /></div>

      <div className="grid-2 mb-20" style={{alignItems:"start"}}>
        <div className="card">
          <div className="flex-between mb-12">
            <div className="section-title" style={{margin:0}}>Milestone</div>
            <span style={{fontSize:10,color:"var(--text-muted)"}}>clicca ✓ per {isSupervisor?"completare · testo per modificare":"completare"}</span>
          </div>
          <MilestonesPanel projectId={projectId} milestones={project.milestones} editable={isSupervisor} />
        </div>
        <div className="card">
          <div className="section-title mb-12">Avanzamento timeline</div>
          {project.milestones.map(ms=>{
            const due=new Date(ms.due_date);
            const days=differenceInDays(due,new Date());
            return (
              <div key={ms.id} className="flex-center gap-8 mb-8">
                <div style={{width:6,height:6,borderRadius:"50%",flexShrink:0,background:ms.completed?"var(--green)":days<0?"var(--red)":days<=7?"var(--amber)":"var(--border-light)"}} />
                <div style={{flex:1,fontSize:11,color:ms.completed?"var(--text-muted)":"var(--text-secondary)",textDecoration:ms.completed?"line-through":"none"}}>{ms.label}</div>
                <div style={{fontFamily:"var(--mono)",fontSize:10,color:"var(--text-muted)"}}>{format(due,"d MMM",{locale:it})}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex-between mb-8">
        <div className="section-title" style={{margin:0}}>Materiali di progetto</div>
        <span style={{fontSize:10,color:"var(--text-muted)"}}>{isSupervisor?"clicca qualsiasi campo per modificare":"puoi modificare solo lo stato"}</span>
      </div>
      <div className="card" style={{padding:0,overflow:"hidden"}}>
        <MaterialsTable projectId={projectId} materials={project.materials} editable={isSupervisor} />
      </div>
    </div>
  );
}
