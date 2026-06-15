# PM Terminal — Backend

Node.js + Express + SQLite API server for PM Terminal.
Serves both the REST API and the built React frontend.

## Requirements
- Node.js 18+

## Setup

```bash
npm install
```

## Run

```bash
node server.js
```

On first run, the database (`data.sqlite`) is created and seeded with demo data and default users automatically.

## Configuration

Copy `.env.example` to `.env` to customise:

```bash
cp .env.example .env
```

| Variable     | Default                              | Description              |
|--------------|--------------------------------------|--------------------------|
| `PORT`       | `3001`                               | Port the server listens on |
| `JWT_SECRET` | `pm-terminal-secret-change-in-...`  | Secret for JWT signing — **change this in production** |

## Deploying the frontend

After building the frontend (`npm run build` in the frontend folder), copy the output here:

```bash
# Mac/Linux
cp -r ../pm-frontend/dist/* ./public/

# Windows
xcopy /E /Y ..\pm-frontend\dist\ .\public\
```

Then restart the server. It will serve the frontend at the root URL.

## Default accounts

| Username   | Password        | Role       |
|------------|-----------------|------------|
| supervisor | supervisor123   | Supervisor |
| worker1    | worker123       | Worker     |
| worker2    | worker123       | Worker     |

## API reference

### Auth
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | /api/login | Public | Login, returns JWT token |
| GET | /api/me | Any | Returns current user |

### Projects
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | /api/projects | Any | List all projects |
| GET | /api/projects/:id | Any | Get single project |
| PATCH | /api/projects/:id | Supervisor | Update project fields |
| PATCH | /api/projects/:id/supervisors | Supervisor | Update a supervisor name |

### Milestones
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| PATCH | /api/milestones/:id/toggle | **Any** | Toggle completed ✓ |
| PATCH | /api/milestones/:id | Supervisor | Edit label or date |
| POST | /api/projects/:id/milestones | Supervisor | Add milestone |
| DELETE | /api/milestones/:id | Supervisor | Delete milestone |

### Materials
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| PATCH | /api/materials/:id/status | **Any** | Change status only |
| PATCH | /api/materials/:id | Supervisor | Edit any field |
| POST | /api/projects/:id/materials | Supervisor | Add material |
| DELETE | /api/materials/:id | Supervisor | Delete material |

### Users
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| GET | /api/users | Supervisor | List users |
| POST | /api/users | Supervisor | Create user |
| PATCH | /api/users/:id/password | Supervisor | Change password |

## Data

All data is stored in `data.sqlite`. Back this file up regularly.

```bash
# Quick backup
cp data.sqlite data.sqlite.bak-$(date +%Y%m%d)
```

## File structure

```
server.js     — Express app, all routes
db.js         — Database init, seed data, query helpers
public/       — Built frontend (copy dist/ here)
data.sqlite   — SQLite database (auto-created)
```
