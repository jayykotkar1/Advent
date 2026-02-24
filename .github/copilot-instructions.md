# AI Coding Agent Instructions for Instrument Transformer Application

## Project Overview
Full-stack web application for calculating instrument transformer parameters (Power, CT, PT), generating design sheets, and predicting errors via ML.

**Stack:** React 18 (Vite) + Express.js + MySQL + Python Flask  
**Key Ports:** Backend 5001, Frontend 5173, ML Service 5002  
**Database:** `transformer_db` with transformer type polymorphism

---

## Architecture & Data Flow

### Three Transformer Types Pattern
The system supports **POWER**, **CT (Current)**, and **PT (Potential)** transformers as variants of a single data model:

- **POWER**: `rating (kVA)`, `primary_voltage`, `secondary_voltage` → raw material quotations
- **CT**: `voltage_class_kv`, `ct_ratios[]` (JSON array), `burden{}`, `accuracy_class{}` → ML predictions
- **PT**: `primary_voltage`, `secondary_voltage`, `burden_va` → ML predictions

Database table `transformer_specifications` uses `transformer_type ENUM('POWER','CT','PT')` with conditional required fields per type. Always validate transformer type in controller **before** using/assuming fields exist.

### Service Boundaries
1. **[client/src](client/src)** → HTTP calls to `/api/*` endpoints (axios in [client/src/services/api.js](client/src/services/api.js))
2. **[server/routes](server/routes)** → Route handlers (auth, transformers, quotations, admin) 
3. **[server/services](server/services)** → Business logic:
   - `transformerCalculationService.js` - 1200+ lines of Excel-based material quantity formulas
   - `ctDesignCalculationService.js` - CT-specific parameter calculations
4. **[ml-service/app.py](ml-service/app.py)** - Flask API at `:5002` for error predictions (requires loaded `model.pkl`, `scaler.pkl`, `metadata.pkl`)
5. **MySQL** → Persistent storage, connection pooling in [server/config/database.js](server/config/database.js)

### Critical Integration: Material Calculations
Power Transformer workflow:
1. Frontend posts `transformer_rating`, `primaryVoltage`, `secondaryVoltage` to `/api/transformer/calculate`
2. Controller validates & stores in `transformer_specifications`
3. **Service tier** calls `calculateMaterials(specs)` which:
   - Fetches all `raw_material_master` rows from DB
   - Applies **specific Excel formulas per material** (e.g., "Nano Core: 1 unit per 25 kVA")
   - Returns `materials[]` with `quantity`, `unit_price`, `total_price`
4. Response includes `material_subtotal` used by quotation system

**Why this matters for agents:** Material quantity logic is not generic—each of ~50 materials has a hardcoded formula. Verify changes against [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) and [TRANSFORMER_CALCULATION_CORRECTIONS.md](TRANSFORMER_CALCULATION_CORRECTIONS.md).

---

## Critical Workflows & Commands

### Development Startup
```bash
# Terminal 1: Backend
cd server && npm run dev  # Listens on :5001, connects to MySQL

# Terminal 2: Frontend
cd client && npm run dev  # Listens on :5173

# Terminal 3: ML Service (if needed)
cd ml-service && python app.py  # Listens on :5002
```

**Verify before coding:** 
- `mysql -u root -p transformer_db -e "SELECT 1"` (MySQL running, DB exists)
- Check ports free: `lsof -i :5001` `lsof -i :5173`
- Backend logs show: `✅ Database connected successfully`

### Database Migrations
- Schema in [database/schema.sql](database/schema.sql)
- Run: `mysql -u root -p transformer_db < database/schema.sql`
- Key tables: `users`, `transformers`, `predictions`, `raw_material_master`, `transformer_specifications`, `quotations`
- **Do not drop tables during schema updates**—use `ALTER TABLE` for new columns

### Testing Calculations (Power Transformer)
```bash
# From server root:
node -e "
const svc = require('./services/transformerCalculationService.js');
svc.calculateMaterials({
  rating: 100,
  primaryVoltage: 11000,
  secondaryVoltage: 415,
  phase: '3',
  coreType: 'CRGO'
}).then(r => console.log(JSON.stringify(r, null, 2)));
"
```

---

## Project-Specific Conventions

### Form & Validation Pattern
- **Client:** React components conditionally render fields based on `transformer_type` dropdown (e.g., [client/src/pages/TransformerForm.jsx](client/src/pages/TransformerForm.jsx))
- **Server:** Controller validates **all required fields per type before DB insert**. CT with kVA rating = error 400
  ```javascript
  if (transformer_type === 'CT' && payload.transformer_rating) {
    return res.status(400).json({ message: 'CT should NOT have kVA rating' });
  }
  ```

### JSON Storage for Complex Data
CT/PT use **JSON columns** in MySQL for variable-length arrays:
- `ct_ratios`: `[{primaryCurrent, secondaryCurrent}, ...]`
- `burden`: `{metering_va, protection_va}`
- `accuracy_class`: `{metering, protection}`

When querying: Check if value is string (from DB) vs parsed object, use `typeof X === 'string' ? JSON.parse(X) : X`.

### Material Calculation Overrides
Environment variable `USE_CORRECTED_CALCULATIONS=true` switches to [transformerCalculationService_CORRECTED.js](server/services/transformerCalculationService_CORRECTED.js). Default uses original service.

### ML Model Artifacts
ML service requires three pickle files in [ml-service/](ml-service/):
- `model.pkl` - trained sklearn model
- `scaler.pkl` - StandardScaler fitted on training data
- `metadata.pkl` - feature names & order

If missing, service returns **mock deterministic predictions** (doesn't fail). Log: `⚠️ Model not found, using deterministic mock predictions`

### Authentication
- JWT tokens issued by `/api/auth/login`, expected in `Authorization: Bearer <token>` header
- Middleware in [server/middleware/auth.js](server/middleware/auth.js) verifies token before protected routes
- Role-based: User (default) vs Admin (access /api/admin)

---

## Common Pitfalls & Solutions

| Issue | Cause | Fix |
|-------|-------|-----|
| "CT requires kVA rating" error | Using Power calc logic on CT | Check `transformer_type` in payload before assuming fields |
| Material quantities all 0 | `raw_material_master` empty or formula returns 0 | Verify materials inserted: `SELECT COUNT(*) FROM raw_material_master WHERE is_active=1` |
| ML predictions fail silently | model.pkl not loaded | Check `ml-service/` has `model.pkl`; test with `curl http://localhost:5002/predict` |
| Form fields missing for CT | Client not checking transformer_type state | Ensure state updates trigger re-render of conditional fields |
| Database charset errors | MySQL encoding mismatch | Use `utf8mb4` in schema, verify: `SHOW CREATE TABLE transformer_specifications` |

---

## Key Files Reference

| Purpose | File(s) |
|---------|---------|
| Form types & validation | [client/src/pages/TransformerForm.jsx](client/src/pages/TransformerForm.jsx), [server/controllers/transformerController.js](server/controllers/transformerController.js#L17) |
| Material formulas | [server/services/transformerCalculationService.js](server/services/transformerCalculationService.js#L130) (1200+ lines, switch statement by material name) |
| CT calculations | [server/services/ctDesignCalculationService.js](server/services/ctDesignCalculationService.js) |
| Database schema | [database/schema.sql](database/schema.sql) |
| API routes | [server/routes/transformers.js](server/routes/transformers.js), [server/routes/quotations.js](server/routes/quotations.js) |
| ML service | [ml-service/app.py](ml-service/app.py) |
| Documentation | [README.md](README.md), [API_DOCUMENTATION.md](API_DOCUMENTATION.md), [QUICK_START_GUIDE.md](QUICK_START_GUIDE.md) |

---

## Debugging Tips

1. **Check logs in order:**
   - Browser console (React errors)
   - Backend terminal (Express logs, DB errors)
   - ML service terminal (Flask/model errors)

2. **Verify connectivity:**
   ```bash
   # Backend to DB
   curl http://localhost:5001/api/health

   # Backend to ML service (from server code)
   curl http://localhost:5002/predict

   # Frontend to backend
   curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:5001/api/auth/me
   ```

3. **Isolate calculation issues:**
   - Extract inputs from DB: `SELECT input_parameters FROM transformer_specifications WHERE id=X`
   - Re-run through calculation service in isolation (see Testing section above)

4. **Frontend state debugging:**
   - Check React DevTools for `AuthContext` state & `transformer_type` in component state
   - Use Network tab to inspect request/response payloads to `/api/transformer/calculate`

---

## When to Read Multiple Files

- **Adding a new material type:** Read both [transformerCalculationService.js](server/services/transformerCalculationService.js) (formula logic) and [database/schema.sql](database/schema.sql) (raw_material_master structure)
- **Implementing new transformer type:** Touch [client/src/pages/TransformerForm.jsx](client/src/pages/TransformerForm.jsx) (UI), [server/controllers/transformerController.js](server/controllers/transformerController.js) (validation), [database/schema.sql](database/schema.sql) (new fields), service layer, and [ml-service/app.py](ml-service/app.py) (if ML-dependent)
- **Debugging quotation generation failures:** Check [server/controllers/quotationController.js](server/controllers/quotationController.js), calculation service, and PDF export logic together
