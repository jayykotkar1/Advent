# Instrument Transformer Application (Detailed README)

This document provides detailed architecture, dependency, and run instructions for the full stack Instrument Transformer system.

## 1) What this project does

This application supports the full lifecycle for transformer engineering workflows:
- Transformer input and parameter calculations
- Material estimation and quotation generation
- CT/PT prediction support through an ML microservice

Supported transformer types:
- POWER
- CT (Current Transformer)
- PT (Potential Transformer)

## 2) Architecture

### 2.1 Services and responsibilities

1. Frontend (React + Vite)
- Location: `client/`
- Default port: `5173`
- Handles UI forms, validation UX, history, auth state, and quotation pages.

2. Backend API (Node.js + Express)
- Location: `server/`
- Default port: `5001`
- Handles auth, transformer calculations, quotations, admin endpoints, and DB interactions.

3. Database (MySQL)
- Database: `transformer_db`
- Schema scripts: `database/`
- Stores users, transformer specs, materials, quotations, and related records.

4. ML service (Python Flask)
- Location: `ml-service/`
- Default port: `5002`
- Predicts CT/PT phase error and ratio error.
- Uses model artifacts if available; otherwise returns deterministic mock predictions.

### 2.2 Data flow

Typical request flow:
1. User submits transformer input in frontend.
2. Frontend calls backend `/api/*` endpoints.
3. Backend validates payload by `transformer_type`.
4. Backend runs calculation services and persists results in MySQL.
5. For CT/PT prediction workflows, ML service is called.
6. Backend returns computed outputs/materials/quotation data.

### 2.3 Backend API groups

- `/api/auth`
   - register/login/profile/password endpoints
- `/api/transformer`
   - calculate/history/get/delete/design-sheet
- `/api/quotations`
   - calculate-materials and quotation management endpoints
- `/api/admin`
   - users/stats/formulas/admin operations

### 2.4 Calculation services

- `server/services/transformerCalculationService.js`
- `server/services/transformerCalculationService_CORRECTED.js`
- `server/services/ctDesignCalculationService.js`

Use `USE_CORRECTED_CALCULATIONS=true` in backend env to switch to corrected calculation mode.

## 3) Dependency list

### 3.1 System prerequisites

- Node.js (recommended LTS, 18+)
- npm
- MySQL Server (8.x recommended)
- Python (3.10+ recommended)
- pip

### 3.2 Root package (`package.json`)

Dev dependencies:
- `concurrently@^8.2.2`

Scripts:
- `npm run start` → starts server and client
- `npm run dev` → starts server and client in development
- `npm run install:all` → installs backend and frontend dependencies

### 3.3 Frontend dependencies (`client/package.json`)

Runtime:
- `axios@^1.6.2`
- `react@^18.2.0`
- `react-dom@^18.2.0`
- `react-router-dom@^6.21.0`
- `@react-three/fiber@^8.15.12`
- `@react-three/drei@^9.88.17`
- `three@^0.159.0`
- `jspdf@^2.5.1`
- `jspdf-autotable@^3.8.1`
- `react-toastify@^9.1.3`

Dev:
- `@types/react@^18.2.43`
- `@types/react-dom@^18.2.17`
- `@vitejs/plugin-react@^4.2.1`
- `autoprefixer@^10.4.16`
- `eslint@^8.55.0`
- `eslint-plugin-react@^7.33.2`
- `eslint-plugin-react-hooks@^4.6.0`
- `eslint-plugin-react-refresh@^0.4.5`
- `postcss@^8.4.32`
- `tailwindcss@^3.3.6`
- `vite@^5.0.8`

### 3.4 Backend dependencies (`server/package.json`)

Runtime:
- `bcryptjs@^2.4.3`
- `cors@^2.8.5`
- `dotenv@^16.3.1`
- `express@^4.18.2`
- `express-validator@^7.0.1`
- `jsonwebtoken@^9.0.2`
- `mysql2@^3.6.5`
- `axios@^1.6.2`

Dev:
- `nodemon@^3.0.2`

### 3.5 ML dependencies (`ml-service/requirements.txt`)

- `flask`
- `flask-cors`
- `numpy`
- `pandas`
- `scikit-learn`
- `joblib`

## 4) Environment configuration

### 4.1 Backend env (`server/.env`)

Create `server/.env` and set:

```env
PORT=5001
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=transformer_db

JWT_SECRET=replace_with_strong_secret
JWT_EXPIRES_IN=30d

USE_CORRECTED_CALCULATIONS=true
```

### 4.2 Frontend env (`client/.env`)

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5001/api
```

### 4.3 ML service env (optional)

```env
PORT=5002
```

Optional model artifacts in `ml-service/`:
- `model.pkl`
- `scaler.pkl`
- `metadata.pkl`

If artifacts are missing, ML service falls back to deterministic mock predictions.

## 5) Database setup

Run from project root:

```bash
mysql -u root -p transformer_db < database/schema.sql
```

Optional schema updates:

```bash
mysql -u root -p transformer_db < database/schema_update_transformer_types.sql
mysql -u root -p transformer_db < database/enable_corrected_calculations.sql
```

## 6) How to run

### 6.1 Install dependencies

Option A (quick):

```bash
npm run install:all
```

Option B (manual):

```bash
cd server && npm install
cd ../client && npm install
cd ../ml-service && pip install -r requirements.txt
```

### 6.2 Start all services

Terminal 1 (backend):

```bash
cd server
npm run dev
```

Terminal 2 (frontend):

```bash
cd client
npm run dev
```

Terminal 3 (ML service, recommended for CT/PT predictions):

```bash
cd ml-service
python app.py
```

Service URLs:
- Frontend: `http://localhost:5173`
- Backend API root: `http://localhost:5001/api`
- Backend health: `http://localhost:5001/api/health`
- ML health: `http://localhost:5002/health`

### 6.3 Alternative run from project root

```bash
npm run dev
```

(Runs backend and frontend concurrently.)

## 7) Verification checklist

1. Backend logs show DB connection success.
2. `GET /api/health` returns healthy response.
3. Frontend can register/login and access protected API.
4. ML service `/health` responds correctly.

## 8) Troubleshooting

- DB errors: verify MySQL service and backend DB credentials.
- 401 issues: verify JWT token storage and `JWT_SECRET`.
- Frontend API errors: verify `VITE_API_URL` and backend port.
- No model files: fallback prediction behavior is expected.
- Wrong calculations: verify `USE_CORRECTED_CALCULATIONS` in backend env.

