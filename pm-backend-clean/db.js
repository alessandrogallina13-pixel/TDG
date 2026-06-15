const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data.sqlite");

let db = null;

async function getDb() {
  if (db) return db;
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
    initSchema();
    persist();
  }
  return db;
}

function persist() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function initSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'worker'
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      service TEXT,
      status TEXT DEFAULT 'pending',
      start_date TEXT,
      end_date TEXT
    );
    CREATE TABLE IF NOT EXISTS supervisors (
      project_id TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT,
      PRIMARY KEY (project_id, role)
    );
    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      label TEXT NOT NULL,
      due_date TEXT,
      completed INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      quantity REAL DEFAULT 0,
      unit TEXT DEFAULT 'pz',
      location TEXT,
      status TEXT DEFAULT 'available',
      sort_order INTEGER DEFAULT 0
    );
  `);

  // Seed users
  const bcrypt = require("bcryptjs");
  const supHash = bcrypt.hashSync("supervisor123", 10);
  const workerHash = bcrypt.hashSync("worker123", 10);
  db.run(`INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)`, ["supervisor", supHash, "supervisor"]);
  db.run(`INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)`, ["worker1", workerHash, "worker"]);
  db.run(`INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)`, ["worker2", workerHash, "worker"]);

  // Seed projects
  const projects = [
    { id:"PRJ-001", name:"Valentino Structure — Festival Estivo", description:"Noleggio e montaggio palcoscenico principale per festival musicale outdoor. Struttura modulare 12x8m con copertura, torre luci e backstage.", service:"Festival & Concerti", status:"active", start_date:"2026-06-01", end_date:"2026-07-15" },
    { id:"PRJ-002", name:"Stand Fieristico — Messe Frankfurt", description:"Costruzione stand 80mq per cliente moda al Salone internazionale.", service:"Stand Fieristici", status:"active", start_date:"2026-06-10", end_date:"2026-07-05" },
    { id:"PRJ-003", name:"Mostra Temporanea — Palazzo Ducale", description:"Allestimento spazio espositivo 600mq per mostra d'arte contemporanea.", service:"Mostre & Esibizioni", status:"pending", start_date:"2026-07-20", end_date:"2026-09-10" },
    { id:"PRJ-004", name:"Capodanno — Piazza Municipio", description:"Allestimento evento pubblico per festività di fine anno.", service:"Meeting ed eventi pubblici", status:"pending", start_date:"2026-11-01", end_date:"2027-01-03" },
  ];

  const supervisorData = [
    ["PRJ-001","designer_3d","Marco Ferretti"], ["PRJ-001","production_director","Giulia Rossi"], ["PRJ-001","client","Andrea Valentino"],
    ["PRJ-002","designer_3d","Sofia Bianchi"], ["PRJ-002","production_director","Luca Marini"], ["PRJ-002","client","Chiara Fontana"],
    ["PRJ-003","designer_3d","Marco Ferretti"], ["PRJ-003","production_director","Giulia Rossi"], ["PRJ-003","client","Prof. Elena Mori"],
    ["PRJ-004","designer_3d","Sofia Bianchi"], ["PRJ-004","production_director","Luca Marini"], ["PRJ-004","client","Comune di Treviso"],
  ];

  const milestoneData = [
    ["M1-1","PRJ-001","Sopralluogo & rilievo location","2026-06-05",1,0],
    ["M1-2","PRJ-001","Progetto tecnico approvato","2026-06-18",1,1],
    ["M1-3","PRJ-001","Consegna materiali in loco","2026-07-01",0,2],
    ["M1-4","PRJ-001","Montaggio completato & collaudo","2026-07-10",0,3],
    ["M1-5","PRJ-001","Show days + presidio tecnico","2026-07-13",0,4],
    ["M1-6","PRJ-001","Smontaggio & rientro strutture","2026-07-15",0,5],
    ["M2-1","PRJ-002","Brief creativo & moodboard","2026-06-12",1,0],
    ["M2-2","PRJ-002","Render 3D approvato dal cliente","2026-06-20",1,1],
    ["M2-3","PRJ-002","Produzione elementi custom","2026-06-28",0,2],
    ["M2-4","PRJ-002","Trasporto a Francoforte","2026-07-01",0,3],
    ["M2-5","PRJ-002","Montaggio stand in fiera","2026-07-03",0,4],
    ["M2-6","PRJ-002","Smontaggio post-evento","2026-07-05",0,5],
    ["M3-1","PRJ-003","Sopralluogo curatoriale","2026-07-22",0,0],
    ["M3-2","PRJ-003","Concept scenico approvato","2026-07-30",0,1],
    ["M3-3","PRJ-003","Costruzione elementi custom","2026-08-15",0,2],
    ["M3-4","PRJ-003","Installazione & lighting","2026-08-25",0,3],
    ["M3-5","PRJ-003","Apertura al pubblico","2026-09-01",0,4],
    ["M3-6","PRJ-003","Disallestimento","2026-09-10",0,5],
    ["M4-1","PRJ-004","Gara & aggiudicazione","2026-11-10",0,0],
    ["M4-2","PRJ-004","Sopralluogo & permessi VV.F.","2026-11-25",0,1],
    ["M4-3","PRJ-004","Progettazione layout sicurezza","2026-12-05",0,2],
    ["M4-4","PRJ-004","Montaggio strutture","2026-12-28",0,3],
    ["M4-5","PRJ-004","Presidio evento 31/12","2026-12-31",0,4],
    ["M4-6","PRJ-004","Smontaggio & bonifica","2027-01-03",0,5],
  ];

  const materialData = [
    ["MAT-001","PRJ-001","Tralicci in alluminio 50x50",48,"pz","Magazzino A — Scaffale 3","available",0],
    ["MAT-002","PRJ-001","Piedini regolabili M20",32,"pz","Magazzino A — Scaffale 1","available",1],
    ["MAT-003","PRJ-001","Copertura PVC ignifuga 12x10m",1,"set","Magazzino B — Area grande","low_stock",2],
    ["MAT-004","PRJ-001","Bulloni M12 zincati",240,"pz","Magazzino A — Cassetto 7","available",3],
    ["MAT-005","PRJ-001","Cavi di sicurezza 6mm",18,"mt","Magazzino A — Scaffale 2","available",4],
    ["MAT-006","PRJ-001","Pannelli plywood 18mm antiscivolo",60,"mq","Magazzino C","missing",5],
    ["MAT-007","PRJ-001","Torre americana 290cm",4,"pz","Magazzino B — Zona palchi","available",6],
    ["MAT-008","PRJ-001","Scale di accesso 5 gradini",2,"pz","Magazzino B — Zona palchi","low_stock",7],
    ["MAT-101","PRJ-002","Pareti modulari 100x250cm",24,"pz","Magazzino C — Fondo","available",0],
    ["MAT-102","PRJ-002","Profili alluminio anodizzato",120,"mt","Magazzino A — Scaffale 5","available",1],
    ["MAT-103","PRJ-002","LED strip 5050 bianco caldo",45,"mt","Magazzino D — Elettrico","available",2],
    ["MAT-104","PRJ-002","Vetro satinato 4mm",8,"mq","Magazzino C — Delicati","missing",3],
    ["MAT-105","PRJ-002","Moquette espositiva grigio antracite",80,"mq","Magazzino C","available",4],
    ["MAT-106","PRJ-002","Faretti orientabili GU10",36,"pz","Magazzino D — Elettrico","low_stock",5],
    ["MAT-107","PRJ-002","Pannelli branding stampati",6,"pz","In produzione","missing",6],
    ["MAT-108","PRJ-002","Connettori angolo 90° alluminio",96,"pz","Magazzino A — Cassetto 3","available",7],
    ["MAT-201","PRJ-003","Pareti espositive bianche H250",30,"pz","Magazzino C — Fondo","available",0],
    ["MAT-202","PRJ-003","Faretti museo orientabili 3000K",60,"pz","Magazzino D — Elettrico","low_stock",1],
    ["MAT-203","PRJ-003","Binari elettrici 3 circuiti 2mt",40,"pz","Magazzino D — Elettrico","available",2],
    ["MAT-204","PRJ-003","Supporti opere a parete",120,"pz","Magazzino A — Scaffale 4","available",3],
    ["MAT-205","PRJ-003","Pedane rialzate 200x100cm",8,"pz","Magazzino B","missing",4],
    ["MAT-206","PRJ-003","Segnaletica museo (set)",1,"set","In produzione","missing",5],
    ["MAT-207","PRJ-003","Tasselli fischer per pietra",200,"pz","Magazzino A — Cassetto 2","available",6],
    ["MAT-208","PRJ-003","Cavi elettrici 3x2.5mm",300,"mt","Magazzino D — Elettrico","available",7],
    ["MAT-301","PRJ-004","Tralicci ground support 6mt",8,"pz","Magazzino B — Zona palchi","available",0],
    ["MAT-302","PRJ-004","Recinzioni modulari 2mt",80,"pz","Magazzino B — Area grande","available",1],
    ["MAT-303","PRJ-004","Generatori 60kVA",2,"pz","Noleggio esterno","missing",2],
    ["MAT-304","PRJ-004","Proiettori LED outdoor 200W",24,"pz","Magazzino D — Elettrico","low_stock",3],
    ["MAT-305","PRJ-004","Tendostruttura 10x5m",3,"pz","Magazzino B — Area grande","available",4],
    ["MAT-306","PRJ-004","Cavi anti-inciampo gommati",150,"mt","Magazzino D — Elettrico","available",5],
    ["MAT-307","PRJ-004","Segnaletica sicurezza pubblica",1,"set","In produzione","missing",6],
    ["MAT-308","PRJ-004","Transenne in acciaio",40,"pz","Magazzino B — Area grande","available",7],
  ];

  projects.forEach(p => db.run(`INSERT OR IGNORE INTO projects VALUES (?,?,?,?,?,?,?)`, [p.id,p.name,p.description,p.service,p.status,p.start_date,p.end_date]));
  supervisorData.forEach(r => db.run(`INSERT OR IGNORE INTO supervisors VALUES (?,?,?)`, r));
  milestoneData.forEach(r => db.run(`INSERT OR IGNORE INTO milestones VALUES (?,?,?,?,?,?)`, r));
  materialData.forEach(r => db.run(`INSERT OR IGNORE INTO materials VALUES (?,?,?,?,?,?,?,?)`, r));
}

// Query helpers
function query(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function run(sql, params = []) {
  db.run(sql, params);
  persist();
}

function buildProject(row) {
  const sups = query(`SELECT role, name FROM supervisors WHERE project_id = ?`, [row.id]);
  const supervisors = {};
  sups.forEach(s => { supervisors[s.role] = s.name; });

  const milestones = query(`SELECT * FROM milestones WHERE project_id = ? ORDER BY sort_order`, [row.id])
    .map(m => ({ ...m, completed: m.completed === 1 || m.completed === "1" }));

  const materials = query(`SELECT * FROM materials WHERE project_id = ? ORDER BY sort_order`, [row.id])
    .map(m => ({ ...m, quantity: Number(m.quantity) }));

  return { ...row, supervisors, milestones, materials };
}

module.exports = { getDb, query, run, buildProject, persist };
