# ReverseDocs Backend

ReverseDocs is an Express API for authoring technical guides, anonymous reader sessions and feedback, guide analytics, and author-reviewed AI suggestions.

## Technology

- Node.js and Express
- MongoDB with Mongoose
- JWT authentication for author operations
- Groq for AI-assisted step suggestions
- Jest, Supertest, and MongoDB Memory Server for API tests

## Requirements

- Node.js 20.19 or later
- npm
- A MongoDB URI for local development
- A Groq API key when using AI suggestion generation

## Installation and configuration

From the repository root:

```sh
cd backend
npm install
cp .env.example .env
```

Set the values in `backend/.env` for your own environment. The example file contains placeholders only.

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | HTTP port; defaults to `5001`. |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. |
| `MONGODB_URI` | Yes | MongoDB connection URI for the server process. |
| `JWT_SECRET` | Yes | JWT signing secret; must be at least 32 characters. |
| `GROQ_API_KEY` | For AI suggestions | Groq credential, read only when a suggestion is generated. |
| `CLIENT_URL` | No | Allowed browser origin; defaults to `http://localhost:5173`. |

Do not commit `.env` or paste credentials into source code, examples, requests, or logs.

## Running the server

```sh
npm run dev
```

For a normal start:

```sh
npm start
```

`server.js` loads and validates the environment, connects to MongoDB, and starts the HTTP server. `src/app.js` exports the Express app separately so tests can exercise routes without starting the production server entry point.

## Running tests

```sh
npm test
npm run test:watch
```

The Jest setup starts a local MongoDB Memory Server replica set, connects Mongoose only to that temporary instance, clears collections after each test, then disconnects and stops the replica set. The test setup removes any inherited `MONGODB_URI` before creating the in-memory URI. Groq calls are mocked; tests never make paid requests.

The first test run may download a compatible MongoDB server binary into the local cache.

## Structure

```text
backend/
  server.js
  jest.config.js
  tests/
    api.test.js
    setup.js
  src/
    app.js
    config/
      env.js
    controllers/
    db/
      db.js
    middlewares/
    models/
    routes/
    services/
      ai.service.js
    utils/
      readerSessionToken.js
      redactSensitiveText.js
    validators/
```

## Architecture

`server.js` owns process startup, database connection, and graceful shutdown. `app.js` configures security and parsing middleware, mounts the API routers, then installs 404 and error handlers. Routers map paths to controllers; controllers validate input, enforce ownership or reader-session capabilities, and coordinate Mongoose models. The AI service prepares and redacts prompt content, calls Groq, and validates its response.

Author operations use JWTs. Reading guides and creating reader sessions remain anonymous. Session completion and reader-event submission use the session-specific `x-session-token` capability returned when a session is created. See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for all route contracts.
