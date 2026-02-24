# 🔌 Port Configuration Guide

## Current Port Setup

### ⚠️ IMPORTANT: Port Conflict Warning

Your current configuration has **MySQL and Backend API both using port 5001**, which will cause a conflict.

### Current Configuration

| Service | Port | Status | Notes |
|---------|------|--------|-------|
| **MySQL Database** | 5001 | ✅ Running | Your MySQL server |
| **Backend API Server** | 5001 | ⚠️ CONFLICT | Same as MySQL! |
| **Frontend (Vite)** | 5173 | ✅ OK | Development server |
| **ML Service** | 5002 | ✅ OK | Python ML service |

---

## 🛠️ Recommended Solutions

### Option 1: Keep MySQL on 5001, Move Backend API (RECOMMENDED)

This is the **recommended approach** as it requires minimal changes.

#### Step 1: Update Backend Port
Edit `server/.env`:
```env
PORT=5002
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5001          # MySQL port stays 5001
DB_USER=root
DB_PASSWORD=Hariom@5515
DB_NAME=transformer_db
JWT_SECRET=supersecretjwtkey123
JWT_EXPIRES_IN=30d
ML_SERVICE_URL=http://localhost:5003    # Move ML to 5003
FRONTEND_URL=http://localhost:5173
```

#### Step 2: Update Frontend API URL
Edit `client/.env`:
```env
VITE_API_URL=http://localhost:5002/api
```

#### Step 3: Update ML Service Port (Optional)
Edit `ml-service/app.py` to run on port 5003:
```python
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5003, debug=True)
```

**Final Port Map:**
- MySQL: 5001
- Backend API: 5002
- ML Service: 5003
- Frontend: 5173

---

### Option 2: Move MySQL Back to Standard Port 3306

Use the standard MySQL port (3306) and keep your backend on 5001.

#### Step 1: Change MySQL Port to 3306
You'll need to reconfigure your MySQL server to run on port 3306 (standard MySQL port).

On macOS, edit MySQL configuration:
```bash
# Find MySQL config
sudo nano /etc/my.cnf
# OR
sudo nano /usr/local/etc/my.cnf

# Change port to 3306
[mysqld]
port = 3306
```

Restart MySQL:
```bash
# Using Homebrew
brew services restart mysql

# OR using system service
sudo /usr/local/mysql/support-files/mysql.server restart
```

#### Step 2: Update Backend Configuration
Edit `server/.env`:
```env
PORT=5001
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306          # Changed to standard MySQL port
DB_USER=root
DB_PASSWORD=Hariom@5515
DB_NAME=transformer_db
JWT_SECRET=supersecretjwtkey123
JWT_EXPIRES_IN=30d
ML_SERVICE_URL=http://localhost:5002
FRONTEND_URL=http://localhost:5173
```

**Final Port Map:**
- MySQL: 3306 (standard)
- Backend API: 5001
- ML Service: 5002
- Frontend: 5173

---

## 🧪 Verify Your Configuration

### Check Which Ports Are In Use

```bash
# Check all services on port 5001
lsof -i :5001

# Check MySQL
lsof -i :3306

# Check backend API
lsof -i :5002

# Check frontend
lsof -i :5173

# Check ML service
lsof -i :5002
```

### Test MySQL Connection

```bash
# Connect to MySQL on port 5001
mysql -u root -p -P 5001 -h localhost

# Or on standard port
mysql -u root -p -P 3306 -h localhost

# Verify database exists
mysql -u root -p -P 5001 -h localhost -e "SHOW DATABASES;"
```

### Test Backend API

```bash
# Start backend (make sure MySQL is running first!)
cd server
npm run dev

# In another terminal, test the API
curl http://localhost:5002/api/health
# OR if you kept it on 5001
curl http://localhost:5001/api/health
```

### Test Frontend

```bash
cd client
npm run dev

# Open browser to http://localhost:5173
```

---

## 📋 Current File Status

### ✅ Already Configured

These files are already set with your current ports:

1. **server/.env**
   - `PORT=5001` (Backend API)
   - `DB_PORT=5001` (MySQL)

2. **client/.env**
   - `VITE_API_URL=http://localhost:5001/api`

3. **server/config/database.js**
   - Uses `process.env.DB_PORT` (defaults to 3306 if not set)

### ⚠️ Needs Attention

You need to decide which solution to implement and update accordingly.

---

## 🚀 Quick Fix Commands

### If You Choose Option 1 (Move Backend to 5002)

```bash
# Stop any running services
# Kill processes on port 5001
lsof -ti:5001 | xargs kill -9

# Update server/.env
cd /Users/omkarbhaskarshinde/VSCODE/Advent
echo "PORT=5002" > server/.env.tmp
cat server/.env | grep -v "^PORT=" >> server/.env.tmp
mv server/.env.tmp server/.env

# Update client/.env
echo "VITE_API_URL=http://localhost:5002/api" > client/.env

# Restart services
cd server && npm run dev &
cd ../client && npm run dev
```

### If You Choose Option 2 (Standard MySQL Port 3306)

```bash
# Update MySQL configuration (manual step)
# Then update server/.env
cd /Users/omkarbhaskarshinde/VSCODE/Advent
cat > server/.env << 'EOF'
PORT=5001
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=Hariom@5515
DB_NAME=transformer_db
JWT_SECRET=supersecretjwtkey123
JWT_EXPIRES_IN=30d
ML_SERVICE_URL=http://localhost:5002
FRONTEND_URL=http://localhost:5173
EOF

# Client .env stays the same
# Restart MySQL and services
```

---

## 📞 Support

If you encounter issues:
1. Check all ports are free before starting services
2. Ensure MySQL is running before starting backend
3. Check firewall settings if services can't connect
4. Verify .env files are loaded correctly (restart terminals)

---

**Choose your solution and follow the steps above!** 🎯
