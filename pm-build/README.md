# PM Terminal — Frontend

React + Vite frontend for the PM Terminal project management system.

## Requirements
- Node.js 18+

## Setup

```bash
npm install
```

## Development (with live reload)

Make sure the backend is running first, then:

```bash
npm run dev
```

Open http://localhost:5173 — API calls are proxied to the backend automatically.

## Production build

```bash
# Set your server's IP in .env
echo "VITE_API_URL=http://192.168.1.42:3001" > .env

# Build
npm run build

# Copy output into the backend
cp -r dist/* ../pm-backend/public/    # Mac/Linux
# xcopy /E /Y dist\ ..\pm-backend\public\    # Windows
```

## Project structure

```
src/
  main.jsx              — entry point
  App.jsx               — root component, routing, auth gate
  index.css             — global styles and design tokens
  data/
    api.js              — all API calls to the backend
    store.jsx           — React context, all state and mutations
  components/
    LoginScreen.jsx     — login form
    Sidebar.jsx         — navigation + user info
    Dashboard.jsx       — project overview grid
    ProjectDetail.jsx   — single project, milestones, materials
    GanttView.jsx       — horizontal timeline
    MaterialsPanel.jsx  — global materials inventory
    AlertsView.jsx      — deadlines, missing materials, alerts
```
