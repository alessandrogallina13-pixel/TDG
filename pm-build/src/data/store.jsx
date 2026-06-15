import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { api } from "./api";

export const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [projects, setProjects]   = useState([]);
  const [user, setUser]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState(null);
  const [serverError, setServerError] = useState(false);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 2600);
  }, []);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const login = useCallback(async (username, password) => {
    const data = await api.login(username, password);
    localStorage.setItem("pm_token", data.token);
    setUser(data.user);
    setServerError(false);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("pm_token");
    setUser(null);
    setProjects([]);
  }, []);

  const isSupervisor = user?.role === "supervisor";

  // ── Load projects ─────────────────────────────────────────────────────────
  const loadProjects = useCallback(async () => {
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (e) {
      showToast("Errore caricamento progetti", "error");
    }
  }, [showToast]);

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem("pm_token");
    if (!token) { setLoading(false); return; }
    api.me()
      .then(d => { setUser(d.user); return api.getProjects(); })
      .then(data => { setProjects(data); setServerError(false); })
      .catch(() => {
        // Token expired or server unreachable
        localStorage.removeItem("pm_token");
      })
      .finally(() => setLoading(false));
  }, []);

  // ── Project mutations ─────────────────────────────────────────────────────
  const updateProjectStatus = useCallback(async (projectId, status) => {
    await api.updateProject(projectId, { status });
    setProjects(ps => ps.map(p => p.id === projectId ? { ...p, status } : p));
    showToast("Stato progetto aggiornato");
  }, [showToast]);

  const updateProjectField = useCallback(async (projectId, field, value) => {
    await api.updateProject(projectId, { [field]: value });
    setProjects(ps => ps.map(p => p.id === projectId ? { ...p, [field]: value } : p));
    showToast("Campo aggiornato");
  }, [showToast]);

  const updateSupervisor = useCallback(async (projectId, role, name) => {
    await api.updateSupervisor(projectId, role, name);
    setProjects(ps => ps.map(p =>
      p.id === projectId ? { ...p, supervisors: { ...p.supervisors, [role]: name } } : p
    ));
    showToast("Supervisore aggiornato");
  }, [showToast]);

  // ── Milestone mutations ───────────────────────────────────────────────────
  const toggleMilestone = useCallback(async (projectId, milestoneId) => {
    const { completed } = await api.toggleMilestone(milestoneId);
    setProjects(ps => ps.map(p =>
      p.id === projectId
        ? { ...p, milestones: p.milestones.map(m => m.id === milestoneId ? { ...m, completed } : m) }
        : p
    ));
    showToast(completed ? "Milestone completata ✓" : "Milestone riaperta");
  }, [showToast]);

  const updateMilestoneField = useCallback(async (projectId, milestoneId, field, value) => {
    await api.updateMilestone(milestoneId, { [field]: value });
    setProjects(ps => ps.map(p =>
      p.id === projectId
        ? { ...p, milestones: p.milestones.map(m => m.id === milestoneId ? { ...m, [field]: value } : m) }
        : p
    ));
  }, []);

  const addMilestone = useCallback(async (projectId) => {
    const ms = await api.addMilestone(projectId, {});
    setProjects(ps => ps.map(p =>
      p.id === projectId ? { ...p, milestones: [...p.milestones, { ...ms, completed: false }] } : p
    ));
    showToast("Milestone aggiunta");
    return ms.id;
  }, [showToast]);

  const deleteMilestone = useCallback(async (projectId, milestoneId) => {
    await api.deleteMilestone(milestoneId);
    setProjects(ps => ps.map(p =>
      p.id === projectId ? { ...p, milestones: p.milestones.filter(m => m.id !== milestoneId) } : p
    ));
    showToast("Milestone eliminata", "warn");
  }, [showToast]);

  // ── Material mutations ────────────────────────────────────────────────────
  const updateMaterial = useCallback(async (projectId, materialId, field, value) => {
    const patch = { [field]: field === "quantity" ? Number(value) || 0 : value };
    if (field === "status") {
      await api.updateMaterialStatus(materialId, value);
    } else {
      await api.updateMaterial(materialId, patch);
    }
    setProjects(ps => ps.map(p =>
      p.id === projectId
        ? { ...p, materials: p.materials.map(m => m.id === materialId ? { ...m, ...patch } : m) }
        : p
    ));
  }, []);

  const commitMaterial = useCallback(() => showToast("Materiale salvato"), [showToast]);

  const addMaterial = useCallback(async (projectId) => {
    const mat = await api.addMaterial(projectId, {});
    setProjects(ps => ps.map(p =>
      p.id === projectId ? { ...p, materials: [...p.materials, { ...mat, quantity: Number(mat.quantity) }] } : p
    ));
    showToast("Materiale aggiunto");
    return mat.id;
  }, [showToast]);

  const deleteMaterial = useCallback(async (projectId, materialId) => {
    await api.deleteMaterial(materialId);
    setProjects(ps => ps.map(p =>
      p.id === projectId ? { ...p, materials: p.materials.filter(m => m.id !== materialId) } : p
    ));
    showToast("Materiale eliminato", "warn");
  }, [showToast]);

  // ── Derived helpers ───────────────────────────────────────────────────────
  const getMaterialStats = useCallback((project) => {
    const total   = project.materials.length;
    const missing = project.materials.filter(m => m.status === "missing").length;
    const low     = project.materials.filter(m => m.status === "low_stock").length;
    const ok      = project.materials.filter(m => m.status === "available").length;
    return { total, missing, low, ok };
  }, []);

  const getGlobalAlerts = useCallback(() => {
    const alerts = [];
    const today  = new Date();
    projects.forEach(project => {
      project.milestones.forEach(ms => {
        if (!ms.completed) {
          const due      = new Date(ms.due_date);
          const daysLeft = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
          if (daysLeft >= 0 && daysLeft <= 7)
            alerts.push({ type: "deadline", project: project.name, projectId: project.id, label: ms.label, daysLeft, due_date: ms.due_date });
        }
      });
      project.materials.forEach(mat => {
        if (mat.status === "missing")   alerts.push({ type: "missing",   project: project.name, projectId: project.id, material: mat.name });
        if (mat.status === "low_stock") alerts.push({ type: "low_stock", project: project.name, projectId: project.id, material: mat.name });
      });
      ["designer_3d", "production_director", "client"].forEach(role => {
        if (!project.supervisors[role]) alerts.push({ type: "unassigned", project: project.name, projectId: project.id, role });
      });
    });
    return alerts;
  }, [projects]);

  return (
    <StoreContext.Provider value={{
      projects, user, loading, toast, isSupervisor, serverError,
      login, logout, loadProjects,
      updateProjectStatus, updateProjectField, updateSupervisor,
      toggleMilestone, updateMilestoneField, addMilestone, deleteMilestone,
      updateMaterial, commitMaterial, addMaterial, deleteMaterial,
      getMaterialStats, getGlobalAlerts,
      getProjectById: (id) => projects.find(p => p.id === id),
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
