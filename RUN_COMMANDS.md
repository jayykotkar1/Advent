# 🚀 RUN PROJECT - Step by Step Commands

## Quick Start Commands

### Step 1: Verify Database Setup
```bash
# Navigate to project root
cd /Users/omkarbhaskarshinde/VSCODE/Advent

# Verify the database is set up correctly (you'll be prompted for MySQL password)
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; DESCRIBE transformer_specifications;"
```

**Note:** If the table doesn't exist, run:
```bash
mysql -u root -p -P 5001 -h localhost transformer_db < database/schema.sql
```

### Step 2: Install Backend Dependencies (if not already installed)
```bash
cd server
npm install
```

### Step 3: Install Frontend Dependencies (if not already installed)
```bash
cd ../client
npm install
```

### Step 4: Start Backend Server
```bash
# From project root, open Terminal 1
cd /Users/omkarbhaskarshinde/VSCODE/Advent/server
npm run dev
```
**Expected Output:**
```
Server running on port 5001
✅ Database connected successfully
```

### Step 5: Start Frontend Development Server
```bash
# Open Terminal 2
cd /Users/omkarbhaskarshinde/VSCODE/Advent/client
npm run dev
```
**Expected Output:**
```
VITE v4.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### Step 6: Open Browser
```
http://localhost:5173
```

---

## Automated Setup (Alternative)

Run the setup script:
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent
./setup.sh
```

---

## Verification Commands

### Check if MySQL is Running
```bash
mysql -u root -p -P 5001 -h localhost -e "SHOW DATABASES;"
```

### Verify Database Schema
```bash
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; SHOW COLUMNS FROM transformer_specifications LIKE '%transformer_type%';"
```

### Verify All Transformer Types are Supported
```bash
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; SELECT COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_NAME='transformer_specifications' AND COLUMN_NAME='transformer_type';"
```

### Check if Ports are Free
```bash
# Check if port 5001 is free (backend)
lsof -i :5001

# Check if port 5173 is free (frontend)
lsof -i :5173

# Check if MySQL port 5001 is in use
lsof -i :5001
```

---

## Troubleshooting

### If Backend Fails to Start
1. Check MySQL is running on port 5001: `lsof -i :5001`
2. Verify database credentials in `server/.env` (DB_PORT=5001)
3. Ensure backend port 5001 is available
4. Check MySQL connection: `mysql -u root -p -P 5001 -h localhost`

### If Frontend Fails to Start
1. Clear node_modules: `rm -rf node_modules && npm install`
2. Ensure port 5173 is available
3. Check `client/.env` for correct API URL

---

**Ready to run!** 🚀
