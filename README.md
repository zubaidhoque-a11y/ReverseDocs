# ReverseDocs

ReverseDocs is a documentation improvement platform intended to help authors find friction in technical setup guides and improve the reader experience.

## Technology stack

- **Frontend:** React, Vite, React Router, Axios, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express, Mongoose, MongoDB Atlas
- **Configuration and middleware:** dotenv, CORS, Helmet

## Project structure

```text
ReverseDocs/
├── backend/
│   ├── src/
│   │   ├── config/env.js
│   │   ├── controllers/
│   │   ├── db/db.js
│   │   ├── middlewares/
│   │   │   ├── errorHandler.js
│   │   │   └── notFound.js
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── app.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── services/api.js
│   └── package.json
└── .gitignore
```

## Requirements

- Node.js 18 or newer and npm
- A MongoDB Atlas cluster, or another MongoDB deployment reachable by the backend

## Setup

Install dependencies in each project:

```bash
cd backend
npm install
cd ../frontend
npm install
cd ..
```

### Backend environment

Create `backend/.env` from the tracked example if you do not already have a local environment file:

```bash
cp backend/.env.example backend/.env
```

Set the following values in `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; defaults to `5001` |
| `NODE_ENV` | `development`, `test`, or `production` |
| `MONGODB_URI` | MongoDB connection string; required |
| `JWT_SECRET` | Secret reserved for future token use; required and at least 32 characters |
| `GROQ_API_KEY` | Optional; reserved for future AI integration |
| `CLIENT_URL` | Allowed frontend origin; defaults to `http://localhost:5173` |

Do not commit `backend/.env` or expose its values. `.env.example` contains placeholders only.

### MongoDB Atlas

1. Create a MongoDB Atlas project and cluster.
2. In **Database Access**, create a database user and password.
3. In **Network Access**, allow the IP address of the machine running the backend.
4. Choose **Connect → Drivers**, copy the connection string, and set it as `MONGODB_URI` in `backend/.env`. Replace the database-user, password, and database-name placeholders. URL-encode special characters in the username or password.
5. Keep the connection string private. The backend requires a successful MongoDB connection before it starts listening.

### Frontend environment

The frontend example points to the local backend:

```env
VITE_API_URL=http://localhost:5001/api
```

Optionally copy it to `frontend/.env`:

```bash
cp frontend/.env.example frontend/.env
```

## Run locally

Start the backend from `backend/`:

```bash
cd backend
npm run dev
```

`server.js` is the backend entry point. It validates environment configuration, connects to MongoDB, and then starts the HTTP server. For production mode, use `npm start`.

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

The frontend is served at `http://localhost:5173`; the backend listens at `http://localhost:5001` by default.

## Running with Docker

### Prerequisites

- Docker Desktop with Docker Compose available.

### Configure the backend environment

Create `backend/.env` from the existing example:

```bash
cp backend/.env.example backend/.env
```

Set `MONGODB_URI` to your MongoDB Atlas connection string and `JWT_SECRET` to a private value of at least 32 characters. The existing environment names are `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, and `CLIENT_URL`. Docker Compose sets `NODE_ENV` to `production`; `GROQ_API_KEY` is optional. Do not put secret values in this README or commit `backend/.env`.

### Build and start

From the repository root, run:

```bash
docker compose up --build
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The backend health check is available at [http://localhost:5001/api/health](http://localhost:5001/api/health).

Stop the services from the repository root with:

```bash
docker compose down
```

MongoDB Atlas remains the external database; it is not containerized by Docker Compose.

## API health check

The implemented health endpoint is:

```text
GET http://localhost:5001/api/health
```

It returns HTTP 200 when the API process is running. The server only starts after a successful MongoDB connection.

## Development status

The backend currently provides its modular application/server setup, MongoDB connection, security and error middleware, and health check. The frontend is a React/Vite scaffold with a placeholder homepage and API client.

Authentication, guide management, analytics, reader-session tracking, and Groq AI integration are **planned, not implemented**. The `GROQ_API_KEY` is optional and is not required for startup.
