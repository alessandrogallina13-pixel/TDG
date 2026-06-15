import { useStore, StoreProvider } from "./data/store.jsx";
import "./index.css";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import ProjectDetail from "./components/ProjectDetail";
import GanttView from "./components/GanttView";
import MaterialsPanel from "./components/MaterialsPanel";
import AlertsView from "./components/AlertsView";
import LoginScreen from "./components/LoginScreen";
import { useState } from "react";

const VIEW_TITLES = { dashboard:"Dashboard", gantt:"Timeline Gantt", materials:"Materiali", alerts:"Notifiche", project:"Dettaglio Progetto" };

function Toast({ toast }) {
  if (!toast) return null;
  const c = { success:{ bg:"var(--green-bg)", border:"var(--green-dim)", text:"var(--green)" }, warn:{ bg:"var(--amber-bg)", border:"var(--amber-dim)", text:"var(--amber)" }, error:{ bg:"var(--red-bg)", border:"var(--red-dim)", text:"var(--red)" } }[toast.type] || { bg:"var(--green-bg)", border:"var(--green-dim)", text:"var(--green)" };
  return (
    <div style={{ position:"fixed", bottom:24, right:24, zIndex:999, background:c.bg, border:`1px solid ${c.border}`, color:c.text, padding:"10px 18px", borderRadius:"var(--radius-md)", fontSize:12, fontWeight:500, display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 20px rgba(0,0,0,0.4)", animation:"fadeIn 0.15s ease" }}>
      {toast.type==="success"?"✓":toast.type==="warn"?"⚠":"✕"} {toast.msg}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--bg-base)" }}>
      <div style={{ fontSize:12, color:"var(--text-muted)", fontFamily:"var(--mono)", letterSpacing:"0.1em" }}>Caricamento...</div>
    </div>
  );
}

function AppInner() {
  const { toast, user, loading, getGlobalAlerts, isSupervisor } = useStore();
  const [view, setView] = useState("dashboard");
  const [selectedProject, setSelectedProject] = useState(null);

  if (loading) return <LoadingScreen />;
  if (!user) return <LoginScreen />;

  const alerts = getGlobalAlerts();
  const missing = alerts.filter(a=>a.type==="missing").length;

  const handleSelectProject = (id) => { setSelectedProject(id); setView("project"); };
  const handleNavigate = (v) => { setView(v); if(v!=="project") setSelectedProject(null); };

  return (
    <>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div className="app-shell">
        <Sidebar currentView={view==="project"?"dashboard":view} onNavigate={handleNavigate} />
        <div className="main-area">
          <header className="topbar">
            <div className="topbar-crumb">
              {view==="project"&&<><span style={{cursor:"pointer",color:"var(--blue)"}} onClick={()=>handleNavigate("dashboard")}>Dashboard</span><span style={{color:"var(--text-muted)"}}>›</span></>}
              <span className="topbar-title">{VIEW_TITLES[view]}</span>
            </div>
            <div className="topbar-actions">
              {missing>0&&<div style={{display:"flex",alignItems:"center",gap:6,fontSize:11,color:"var(--red)",background:"var(--red-bg)",border:"1px solid var(--red-dim)",padding:"4px 10px",borderRadius:"var(--radius-md)",cursor:"pointer"}} onClick={()=>handleNavigate("alerts")}>✕ {missing} materiali mancanti</div>}
              <div style={{fontSize:9,color:"var(--text-muted)",fontFamily:"var(--mono)",textTransform:"uppercase",letterSpacing:"0.08em",padding:"3px 8px",background:"var(--bg-elevated)",border:"1px solid var(--border)",borderRadius:4}}>
                {isSupervisor ? "✦ supervisor" : "◆ worker"}
              </div>
            </div>
          </header>
          {view==="dashboard"&&<Dashboard onSelectProject={handleSelectProject} />}
          {view==="project"&&selectedProject&&<ProjectDetail projectId={selectedProject} onBack={()=>handleNavigate("dashboard")} />}
          {view==="gantt"&&<GanttView onSelectProject={handleSelectProject} />}
          {view==="materials"&&<MaterialsPanel onSelectProject={handleSelectProject} />}
          {view==="alerts"&&<AlertsView onSelectProject={handleSelectProject} />}
        </div>
      </div>
      <Toast toast={toast} />
    </>
  );
}

export default function App() {
  return <StoreProvider><AppInner /></StoreProvider>;
}
