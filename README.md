# TaskFlow — Task Management Application

A full-stack task management app with real-time WebSocket updates, JWT auth, and a polished dark UI.

## Project Structure

```
taskflow/
├── backend/          # Node.js + Express REST API + WebSocket
│   ├── middleware/   # JWT auth middleware
│   ├── models/       # In-memory data store
│   ├── routes/       # auth.js, tasks.js
│   └── server.js
└── frontend/         # React SPA
    └── src/
        ├── components/  # TaskModal, Toast
        ├── context/     # AuthContext
        ├── hooks/       # useApi (axios), useWebSocket
        └── pages/       # AuthPage, Dashboard
```

## Quick Start

### 1. Backend

```bash
cd backend
npm install
npm start         # runs on http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm start         # runs on http://localhost:3000
```

### Demo Account
- Email: `demo@taskflow.app`
- Password: `demo1234`

## Features

- **JWT Authentication** — Register & login; token stored in localStorage
- **CRUD Tasks** — Create, read, update, delete with filtering by status/priority and text search
- **Real-time WebSocket** — Live task updates pushed via `ws://localhost:4000/ws`
- **Stats Dashboard** — Todo / In-Progress / Done / High Priority counts
- **Task Fields** — Title, description, status, priority, due date (with overdue indicator), tags
- **Responsive Design** — Mobile sidebar drawer, responsive stat grid
- **Toast Notifications** — Success/error/info feedback

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me          (auth)

GET    /api/tasks            (auth) ?status=&priority=&search=
POST   /api/tasks            (auth)
GET    /api/tasks/:id        (auth)
PUT    /api/tasks/:id        (auth)
DELETE /api/tasks/:id        (auth)
GET    /api/tasks/meta/stats (auth)
```

## WebSocket Events

Connect: `ws://localhost:4000/ws?token=<jwt>`

| Event | Payload |
|-------|---------|
| `connected` | `{ userId }` |
| `task:created` | task object |
| `task:updated` | task object |
| `task:deleted` | `{ id }` |

## Environment Variables

### Backend
| Variable | Default |
|----------|---------|
| PORT | 4000 |
| JWT_SECRET | taskflow-secret-key-2024 |

### Frontend (`.env`)
| Variable | Default |
|----------|---------|
| REACT_APP_API_URL | http://localhost:4000 |
| REACT_APP_WS_URL | ws://localhost:4000/ws |

> **Note:** Data is stored in memory and resets on server restart. For production, replace `backend/models/store.js` with a real database (MongoDB, PostgreSQL, etc.).
