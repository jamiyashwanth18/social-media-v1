# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `029861b` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Social media - v1 is a generated full-stack scaffold: a FastAPI backend and a Vite + React 19 single-page frontend in one repository. The frontend is a fully approved, generated UI that currently runs against seeded sample data rather than live API calls. The backend has no approved architecture yet beyond a health check and a bcrypt/JWT-based sign-in (app/auth.py), with every other route generated as a typed stub returning a 'not_implemented' placeholder so the OpenAPI contract exists before handlers are written. SQLAlchemy models and Alembic migrations define the schema, which the app applies automatically on startup; SQLite is the zero-config default and PostgreSQL 16 is the approved/production database.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the frontend, Vite 6 / React 19 toolchain)
- Python 3.12 (matches backend/Dockerfile's base image)
- pip
- PostgreSQL 16 (required for backend tests and the approved stack; SQLite is used by default for local dev)
- Docker and Docker Compose (optional, to run the Postgres database via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository and cd into it.
2. Copy .env.example to .env and fill in any required values.
3. cd backend
4. pip install -r requirements.txt
5. (optional) Start a local Postgres with `docker compose up db` from the repo root and set DATABASE_URL to point at it; otherwise the backend defaults to a local SQLite file (sqlite:///./app.db).
6. Run `uvicorn app.main:app --reload` once to apply Alembic migrations and seed initial users on startup (see app/main.py and app/seed.py).
7. In a separate terminal, cd frontend
8. npm install
9. npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding users on startup. |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA (frontend/). |
| frontend build | `npm run build` | Bundles the frontend for production; does not typecheck. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| start database | `docker compose up db` | Starts the Postgres 16 container defined in docker-compose.yml. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI spec and regenerates frontend/src/api/schema.ts from it. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | FastAPI service: app code, Alembic migrations, scripts, and tests. |
| `backend/app` | Application package: main.py entrypoint, database.py engine/session, models.py, schemas.py, auth.py, api_model.py, seed.py, routers/. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts (alembic/versions/). |
| `backend/scripts` | Utility scripts: export_openapi.py (OpenAPI export) and smoke.py. |
| `backend/tests` | Pytest suite: unit/ and integration/ tests, plus shared conftest.py fixtures. |
| `frontend/` | Vite + React 19 SPA: approved generated UI screens running on seeded sample data. |
| `frontend/src` | Application source: api/ client and generated schema, blocks/ UI components, lib/ helpers (api.ts, ui.tsx, icons.tsx, navigate.ts), main.tsx entrypoint. |
| `frontend/e2e` | Playwright end-to-end specs and support helpers. |
| `.devcontainer/` | Dev container configuration for a consistent local development environment. |
| `.quorq/` | Quorq AI SDLC platform metadata (handoff.json). |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every Pydantic model extends ApiModel (app/api_model.py), which serializes to camelCase JSON regardless of the Python field names.
- Backend routes are generated per architecture component, one router per component, each route a typed stub (StubResponse) until implemented.
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never via SQLAlchemy create_all.
- Backend session access is via the get_db() dependency, one SQLAlchemy session per request.
- Frontend API calls go exclusively through the generated client in src/api/client.ts (from npm run gen:api), not raw fetch.
- Frontend code style is enforced by ESLint (flat config) and Prettier (.prettierrc); backend style by ruff (ruff.toml).
- Frontend component tests live beside the components they cover and run under Vitest with jsdom; Playwright e2e specs live separately in frontend/e2e.
- Session auth token is stored in localStorage and sent as a bearer token ahead of the shared project bearer (src/lib/api.ts).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend unit/integration tests | `pytest` | Runs backend/tests (unit + integration) against PostgreSQL; see TESTING.md for required setup. Writes a JUnit report to reports/junit/pytest.xml. |
| backend lint | `ruff check .` | Lints the backend codebase per backend/ruff.toml. |
| backend format check | `ruff format .` | Formats/reformats backend Python code. |
| frontend unit tests | `npm run test` | Runs Vitest component tests in src/, with coverage and JUnit output to reports/junit/vitest.xml. |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit (not run by build). |
| frontend lint | `npm run lint` | Runs ESLint across the frontend app; gated by the platform during development. |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e; builds/serves the app locally unless E2E_BASE_URL is set. Requires `npm run test:e2e:install` first to fetch Chromium. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (as shipped); the app runs Alembic migrations on startup and requires both. |
| pytest fails or behaves unexpectedly on the default SQLite database. | Point DATABASE_URL at a running PostgreSQL 16 instance before running pytest, per TESTING.md; SQLite is only the local-dev default. |
| Frontend calls to the API are blocked by CORS in the browser. | Set ALLOWED_ORIGINS (comma-separated) to include the frontend's origin; it defaults to http://localhost:5173 and http://127.0.0.1:5173 only. |
| Playwright e2e tests fail to launch a browser. | Run `npm run test:e2e:install` once to install the Chromium browser before `npm run test:e2e`. |
| `npm run build` succeeds but the app has type errors. | Run `npm run typecheck` (tsc --noEmit) separately, since build does not typecheck. |
<!-- sdlc:auto:end troubleshooting -->
