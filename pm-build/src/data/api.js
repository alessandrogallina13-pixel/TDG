// Always use relative URLs — requests go to whatever server served this page.
// This means the frontend works on any machine without rebuilding.
const BASE = "";

function getToken() {
  return localStorage.getItem("pm_token");
}

async function req(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  let data;
  try {
    data = await res.json();
  } catch {
    throw new Error("Server non raggiungibile");
  }

  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  login:   (username, password) => req("POST", "/api/login", { username, password }),
  me:      ()                   => req("GET",  "/api/me"),

  getProjects:      ()                => req("GET",   "/api/projects"),
  getProject:       (id)              => req("GET",   `/api/projects/${id}`),
  updateProject:    (id, patch)       => req("PATCH", `/api/projects/${id}`, patch),
  updateSupervisor: (pid, role, name) => req("PATCH", `/api/projects/${pid}/supervisors`, { role, name }),

  toggleMilestone:  (id)       => req("PATCH",  `/api/milestones/${id}/toggle`),
  updateMilestone:  (id, patch) => req("PATCH",  `/api/milestones/${id}`, patch),
  addMilestone:     (pid, data) => req("POST",   `/api/projects/${pid}/milestones`, data),
  deleteMilestone:  (id)        => req("DELETE", `/api/milestones/${id}`),

  updateMaterialStatus: (id, status) => req("PATCH",  `/api/materials/${id}/status`, { status }),
  updateMaterial:       (id, patch)  => req("PATCH",  `/api/materials/${id}`, patch),
  addMaterial:          (pid, data)  => req("POST",   `/api/projects/${pid}/materials`, data),
  deleteMaterial:       (id)         => req("DELETE", `/api/materials/${id}`),

  getUsers:       ()         => req("GET",   "/api/users"),
  createUser:     (data)     => req("POST",  "/api/users", data),
  changePassword: (id, pass) => req("PATCH", `/api/users/${id}/password`, { password: pass }),
};
