# ReverseDocs

ReverseDocs is a documentation improvement platform that tracks where readers get stuck while following setup guides.

## Project Objective

The goal of ReverseDocs is to help documentation authors identify friction points in technical setup guides by observing where readers pause, struggle, or drop off, enabling data-driven improvements to developer documentation.

## Technology Stack

### Frontend
- React (JSX)
- Vite
- React Router DOM
- Axios
- Tailwind CSS (`@tailwindcss/vite`)
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB Atlas & Mongoose
- dotenv
- cors

## Current Folder Structure

```text
ReverseDocs/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   │   └── HomePage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   │   └── errorMiddleware.js
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── index.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js (v18 or higher recommended)
- npm
- A MongoDB Atlas cluster (or local MongoDB connection string)

## Installation

Install dependencies for both the backend and frontend separately:

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

## Environment Variable Setup

Copy the example environment files and fill in your values. Never commit `.env` files.

### Backend (`backend/.env`)

```bash
cp backend/.env.example backend/.env
```

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GROQ_API_KEY=your_groq_api_key
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)

```bash
cp frontend/.env.example frontend/.env
```

```env
VITE_API_URL=http://localhost:5000/api
```

## Startup Commands

### Backend

```bash
cd backend
# Development (with nodemon)
npm run dev

# Production
npm start
```

### Frontend

```bash
cd frontend
# Development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

## Local Development URLs

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

## Current Implementation Status

**Phase 1 (Project Setup) only:**
- Project scaffolding and folder structure for `frontend` and `backend` are complete.
- Basic Express server with CORS, JSON parsing, centralized error handling, not-found handler, MongoDB connection helper (`config/db.js`), and `GET /api/health` endpoint is implemented.
- Basic React + Vite + Tailwind CSS + React Router + Axios placeholder homepage is implemented.
- Authentication, database models, guide management, reader sessions, analytics, and AI integration are **not** implemented yet and are planned for later phases.
# ReverseDocs
