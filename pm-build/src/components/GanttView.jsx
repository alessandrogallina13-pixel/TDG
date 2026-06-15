import { useStore } from "../data/store.jsx";
import { format, differenceInDays, startOfMonth, endOfMonth, eachMonthOfInterval, min, max } from "date-fns";
import { it } from "date-fns/locale";

const MONTH_WIDTH = 120;

export default function GanttView({ onSelectProject }) {
  const { projects } = useStore();
  const allDates = projects.flatMap(p=>[new Date(p.start_date),new Date(p.end_date)]);
  const minDate = startOfMonth(min(allDates));
  const maxDate = endOfMonth(max(allDates));
  const months = eachMonthOfInterval({ start:minDate, end:maxDate });
  const totalDays = differenceInDays(maxDate, minDate) + 1;
  const totalWidth = months.length * MONTH_WIDTH;
  const dayToX = (date) => (differenceInDays(typeof date==="string"?new Date(date):date, minDate) / totalDays) * totalWidth;
  const today = new Date();
  const todayX = dayToX(today);
  const showToday = today >= minDate && today <= maxDate;

  return (
    <div className="page-content">
      <div style={{ fontSize:16, fontWeight:600, color:"var(--text-primary)", marginBottom:4 }}>Timeline progetti</div>
      <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:20 }}>
        {format(minDate,"MMM yyyy",{locale:it})} → {format(maxDate,"MMM yyyy",{locale:it})}
      </div>

      <div className="flex-center gap-16 mb-16" style={{ fontSize:11, flexWrap:"wrap" }}>
        <span style={{ fontSize:10, textTransform:"uppercase", letterSpacing:"0.1em", color:"var(--text-muted)" }}>Legenda:</span>
        {[{ color:"var(--blue)", label:"3D Designer" },{ color:"var(--orange)", label:"Production Director" },{ color:"var(--green)", label:"Client" }].map(l=>(
          <div key={l.label} className="flex-center gap-4">
            <div style={{ width:10, height:10, borderRadius:2, background:l.color, opacity:0.7 }} />
            <span style={{ color:"var(--text-secondary)" }}>{l.label}</span>
          </div>
        ))}
        <div className="flex-center gap-4"><div style={{ width:8, height:8, borderRadius:"50%", background:"var(--green)" }} /><span style={{ color:"var(--text-secondary)" }}>Done</span></div>
        <div className="flex-center gap-4"><div style={{ width:8, height:8, borderRadius:"50%", background:"var(--amber)" }} /><span style={{ color:"var(--text-secondary)" }}>Pending</span></div>
        {showToday && <div className="flex-center gap-4"><div style={{ width:1, height:12, background:"var(--red)", opacity:0.7 }} /><span style={{ color:"var(--text-secondary)" }}>Oggi</span></div>}
      </div>

      <div className="gantt-container">
        <div className="gantt-header">
          <div className="gantt-label-col"><div className="gantt-header-label">Progetto</div></div>
          <div className="gantt-timeline-col">
            <div className="gantt-months">
              {months.map(m=>(
                <div key={m.toISOString()} className="gantt-month" style={{ width:MONTH_WIDTH, minWidth:MONTH_WIDTH }}>
                  {format(m,"MMM yy",{locale:it})}
                </div>
              ))}
            </div>
          </div>
        </div>

        {projects.map(project => {
          const barLeft = dayToX(project.start_date);
          const barWidth = Math.max(dayToX(project.end_date) - barLeft, 24);
          return (
            <div key={project.id} className="gantt-row">
              <div className="gantt-row-label" style={{ cursor:"pointer" }} onClick={()=>onSelectProject(project.id)}>
                <div className="gantt-row-name">{project.name.split("—")[0].trim()}</div>
                <div className="gantt-row-id">{project.id} · <span className={`badge ${project.status}`} style={{ fontSize:9, padding:"1px 5px" }}>{project.status}</span></div>
              </div>
              <div className="gantt-row-track" style={{ minWidth:totalWidth }}>
                {showToday && <div className="gantt-today-line" style={{ left:todayX }} />}
                <div className={`gantt-bar ${project.status}`} style={{ left:barLeft, width:barWidth }} onClick={()=>onSelectProject(project.id)} title={`${project.name}: ${project.start_date} → ${project.end_date}`}>
                  {barWidth > 60 ? project.name.split("—")[0].trim() : ""}
                </div>
                {project.milestones.map(ms=>(
                  <div key={ms.id} className={`gantt-milestone-dot ${ms.completed?"done":"pending-dot"}`} style={{ left:dayToX(ms.due_date) }} title={`${ms.label} — ${ms.due_date}`} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop:16 }}>
        <div className="section-title mb-12">Supervisori per progetto</div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Progetto</th>
              <th style={{ color:"var(--blue)" }}>3D Designer</th>
              <th style={{ color:"var(--orange)" }}>Production Director</th>
              <th style={{ color:"var(--green)" }}>Client</th>
            </tr>
          </thead>
          <tbody>
            {projects.map(p=>(
              <tr key={p.id} style={{ cursor:"pointer" }} onClick={()=>onSelectProject(p.id)}>
                <td className="mono text-muted" style={{ fontSize:10 }}>{p.id}</td>
                <td className="text-primary" style={{ fontWeight:500 }}>{p.name}</td>
                <td><div className="chip blue">{p.supervisors.designer_3d}</div></td>
                <td><div className="chip orange">{p.supervisors.production_director}</div></td>
                <td><div className="chip green">{p.supervisors.client}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
