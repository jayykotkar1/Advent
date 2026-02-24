# 🎯 QUICK START - Run Project Now!

## Option 1: Automated Startup (Recommended) 🚀

Run this single command:
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent
./start.sh
```

This will:
1. Check MySQL is running
2. Verify database exists
3. Apply schema updates (if needed)
4. Start backend server (new terminal tab)
5. Start frontend server (new terminal tab)
6. Open browser automatically

---

## Option 2: Manual Startup 📝

### Terminal 1 - Backend Server:
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent/server
npm run dev
```
Wait for: `Server running on port 5001` ✅
**Note:** MySQL must be running on port 5001 first!

### Terminal 2 - Frontend Server:
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent/client
npm run dev
```
Wait for: `Local: http://localhost:5173/` ✅

### Browser:
Open: http://localhost:5173

---

## First Time Setup? 🔧

### 1. Apply Database Schema Update (Required!)
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent
# Verify table exists first
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; DESCRIBE transformer_specifications;"
```

**Note:** Your database is already set up! The `transformer_specifications` table already has support for Power, CT, and PT transformers.

### 2. Verify Schema Applied:
```bash
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; SHOW COLUMNS FROM transformer_specifications LIKE '%transformer_type%';"
```
Should show the `transformer_type` column ✅

---

## Quick Test After Startup 🧪

1. **Register/Login** at http://localhost:5173
2. **Navigate to Transformer Form**
3. **Select "Current Transformer (CT)"** from dropdown
4. **Fill in:**
   - Voltage Class: 33 kV
   - Add ratio: 600A / 5A
   - Metering Burden: 30 VA
   - Protection Burden: 30 VA
   - Metering Class: 0.5
   - Protection Class: 5P10
5. **Submit** and verify success! 🎉

---

## Troubleshooting 🔍

### Backend won't start?
```bash
# Check MySQL is running on port 5001
mysql -u root -p -P 5001 -h localhost -e "SELECT 1"

# Check port 5001 is free (or see what's using it)
lsof -i :5001

# Verify .env file
cat server/.env | grep -E "DB_|PORT="
```

**Important:** If both MySQL and your backend try to use port 5001, see `PORT_CONFIGURATION.md` for solutions!

### Frontend won't start?
```bash
# Check port 5173 is free
lsof -i :5173

# Reinstall dependencies if needed
cd client
rm -rf node_modules
npm install
```

### Database issues?
```bash
# Check database exists
mysql -u root -p -P 5001 -h localhost -e "SHOW DATABASES LIKE 'transformer_db';"

# Check transformer_specifications table structure
mysql -u root -p -P 5001 -h localhost -e "USE transformer_db; DESCRIBE transformer_specifications;"
```

---

## Stop the Application 🛑

1. Press `Ctrl+C` in both terminal tabs (backend and frontend)
2. Or close the terminal tabs

---

## What You'll See 👀

### Backend Terminal:
```
Server running on port 5001
✅ Database connected successfully
```

### Frontend Terminal:
```
VITE v4.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### Browser:
- Login page at http://localhost:5173
- After login: Dashboard with navigation
- Click "Transformer Form" to see the new features!

---

## 🎉 You're Ready!

**Choose your method:**
- 🚀 **Fast:** Run `./start.sh`
- 📝 **Manual:** Follow Terminal 1 & 2 steps above

**Then:**
- 🌐 Open http://localhost:5173
- 📚 Read QUICK_START_GUIDE.md for using the form
- ✅ Test all three transformer types (Power, CT, PT)

**Good luck! ⚡🔄📊**
