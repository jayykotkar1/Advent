# 🚀 Deployment Guide - Transformer Specification System

## Overview
This guide walks you through deploying the upgraded transformer specification system that supports Power Transformers, Current Transformers (CT), and Potential Transformers (PT).

---

## Prerequisites

- Node.js v14+ installed
- MySQL 5.7+ or MySQL 8.0+ installed
- npm or yarn package manager
- Git (for version control)

---

## 📦 Installation Steps

### 1. Clone/Navigate to Project
```bash
cd /Users/omkarbhaskarshinde/VSCODE/Advent
```

### 2. Install Backend Dependencies
```bash
cd server
npm install
```

**Key Dependencies:**
- express
- mysql2
- jsonwebtoken
- bcryptjs
- cors
- dotenv

### 3. Install Frontend Dependencies
```bash
cd ../client
npm install
```

**Key Dependencies:**
- react
- react-router-dom
- axios
- tailwindcss
- vite
- react-toastify

---

## 🗄️ Database Setup

### Step 1: Create Database
```bash
mysql -u root -p
```

```sql
CREATE DATABASE IF NOT EXISTS transformer_db;
USE transformer_db;
```

### Step 2: Run Initial Schema
```bash
mysql -u root -p transformer_db < database/schema.sql
```

### Step 3: Apply Transformer Type Updates
```bash
mysql -u root -p transformer_db < database/schema_update_transformer_types.sql
```

### Step 4: Verify Schema
```sql
USE transformer_db;

-- Check if new columns exist
SHOW COLUMNS FROM transformer_specifications;

-- Should see these new columns:
-- transformer_type, voltage_class_kv, cooling_type, installation_type,
-- ct_ratios, burden, accuracy_class, voltage_ratio, burden_va, accuracy_class_pt
```

---

## ⚙️ Configuration

### Backend Configuration

Create `.env` file in `server/` directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=transformer_db

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=30d

# ML Service (if applicable)
ML_SERVICE_URL=http://localhost:8000

# CORS Configuration
CLIENT_URL=http://localhost:5173
```

**Important:** Change `JWT_SECRET` in production!

### Frontend Configuration

Create `.env` file in `client/` directory:

```env
# API Configuration
VITE_API_URL=http://localhost:5000/api

# App Configuration
VITE_APP_NAME=Transformer Specification System
```

---

## 🏃 Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

Expected output:
```
Server running on port 5000
Database connected successfully
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

Expected output:
```
  VITE v4.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Production Mode

**Backend:**
```bash
cd server
npm start
```

**Frontend (Build):**
```bash
cd client
npm run build
```

This creates a `dist/` folder with optimized production files.

---

## 🧪 Testing the Deployment

### 1. Test Backend Health
```bash
curl http://localhost:5000/api/health
```

### 2. Test Database Connection
```bash
# In MySQL
SELECT COUNT(*) FROM transformer_specifications;
```

### 3. Test Frontend
- Open browser: `http://localhost:5173`
- Login/Register
- Navigate to Transformer Form
- Test all three transformer types

### 4. Test API Endpoints
```bash
# Get auth token first
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  | jq -r '.token')

# Test Power Transformer
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "transformer_type": "POWER",
    "transformer_rating": 100,
    "primary_voltage": 11000,
    "secondary_voltage": 415,
    "frequency_hz": 50,
    "phase": "Three Phase",
    "core_type": "CRGO"
  }'

# Test CT
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "transformer_type": "CT",
    "voltage_class_kv": 33,
    "frequency_hz": 50,
    "phase": "Single Phase",
    "core_type": "CRGO",
    "cooling_type": "Oil Cooled",
    "installation_type": "Outdoor",
    "ct_ratios": [{"primary_current": 600, "secondary_current": 5}],
    "burden": {"metering_va": 30, "protection_va": 30},
    "accuracy_class": {"metering": "0.5", "protection": "5P10"}
  }'
```

---

## 🔒 Security Considerations

### 1. Change Default Secrets
```bash
# Generate strong JWT secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Update `.env` with generated secret.

### 2. Database Security
```sql
-- Create dedicated database user
CREATE USER 'transformer_app'@'localhost' IDENTIFIED BY 'strong_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON transformer_db.* TO 'transformer_app'@'localhost';
FLUSH PRIVILEGES;
```

Update `.env`:
```env
DB_USER=transformer_app
DB_PASSWORD=strong_password
```

### 3. Enable HTTPS (Production)
- Use reverse proxy (Nginx/Apache)
- Install SSL certificate (Let's Encrypt)
- Update CORS settings

### 4. Rate Limiting
Consider adding rate limiting middleware:
```bash
cd server
npm install express-rate-limit
```

---

## 🌐 Production Deployment

### Option 1: Traditional Server (VPS/Dedicated)

**Backend:**
```bash
# Install PM2 for process management
npm install -g pm2

# Start backend
cd server
pm2 start server.js --name transformer-api

# Save PM2 configuration
pm2 save
pm2 startup
```

**Frontend:**
```bash
# Build frontend
cd client
npm run build

# Serve with Nginx
sudo cp -r dist/* /var/www/transformer-app/
```

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/transformer-app;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Option 2: Docker Deployment

**Create `Dockerfile` in server:**
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

**Create `docker-compose.yml`:**
```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: transformer_db
    volumes:
      - mysql_data:/var/lib/mysql
      - ./database:/docker-entrypoint-initdb.d
    ports:
      - "3306:3306"

  backend:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      DB_HOST: mysql
      DB_USER: root
      DB_PASSWORD: rootpassword
      DB_NAME: transformer_db
    depends_on:
      - mysql

  frontend:
    build: ./client
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mysql_data:
```

**Deploy:**
```bash
docker-compose up -d
```

---

## 📊 Monitoring & Logs

### View Backend Logs
```bash
# Development
cd server
npm run dev

# Production (PM2)
pm2 logs transformer-api
```

### View Frontend Build Logs
```bash
cd client
npm run build -- --debug
```

### Monitor Database
```sql
-- Check recent specifications
SELECT 
    transformer_type,
    COUNT(*) as count,
    MAX(created_at) as last_entry
FROM transformer_specifications
GROUP BY transformer_type;

-- Monitor table size
SELECT 
    table_name,
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS "Size (MB)"
FROM information_schema.TABLES
WHERE table_schema = 'transformer_db';
```

---

## 🔄 Backup & Recovery

### Database Backup
```bash
# Full backup
mysqldump -u root -p transformer_db > backup_$(date +%Y%m%d).sql

# Backup only transformer_specifications table
mysqldump -u root -p transformer_db transformer_specifications > transformer_specs_backup.sql
```

### Restore from Backup
```bash
mysql -u root -p transformer_db < backup_20260108.sql
```

### Automated Backups (Cron)
```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * mysqldump -u root -pYOUR_PASSWORD transformer_db > /backups/transformer_$(date +\%Y\%m\%d).sql
```

---

## 🐛 Troubleshooting

### Issue: Backend won't start
**Check:**
1. MySQL is running: `sudo systemctl status mysql`
2. Database exists: `mysql -u root -p -e "SHOW DATABASES;"`
3. Correct credentials in `.env`
4. Port 5000 is available: `lsof -i :5000`

### Issue: Frontend can't connect to backend
**Check:**
1. Backend is running: `curl http://localhost:5000/api/health`
2. CORS is configured correctly
3. `VITE_API_URL` in frontend `.env` is correct
4. Browser console for errors (F12)

### Issue: Database schema errors
**Solution:**
```bash
# Re-run migrations
mysql -u root -p transformer_db < database/schema_update_transformer_types.sql

# Verify columns
mysql -u root -p -e "USE transformer_db; SHOW COLUMNS FROM transformer_specifications;"
```

### Issue: CT validation errors
**Check:**
- CT payload does NOT include `transformer_rating`
- `ct_ratios` is an array with at least one entry
- `burden` object has both `metering_va` and `protection_va`
- `accuracy_class` object has both `metering` and `protection`

---

## ✅ Deployment Checklist

### Pre-Deployment
- [ ] All tests passed (see TESTING_CHECKLIST.md)
- [ ] Database schema updated
- [ ] Environment variables configured
- [ ] Security settings reviewed
- [ ] Backups configured

### Deployment
- [ ] Database migrated successfully
- [ ] Backend started without errors
- [ ] Frontend built successfully
- [ ] All API endpoints responding
- [ ] Authentication working

### Post-Deployment
- [ ] Smoke tests passed
- [ ] Monitoring configured
- [ ] Logs are accessible
- [ ] Backup verified
- [ ] Documentation updated

---

## 📞 Support & Maintenance

### Regular Maintenance Tasks

**Weekly:**
- Check error logs
- Monitor database size
- Review system performance

**Monthly:**
- Update dependencies: `npm audit fix`
- Review and archive old data
- Test backup restoration

**Quarterly:**
- Security audit
- Performance optimization
- Documentation review

### Getting Help

1. Check documentation files:
   - IMPLEMENTATION_SUMMARY.md
   - QUICK_START_GUIDE.md
   - TESTING_CHECKLIST.md
   - API_DOCUMENTATION.md

2. Check logs:
   - Backend: `pm2 logs` or console output
   - Frontend: Browser console (F12)
   - Database: MySQL error log

3. Common issues documented in troubleshooting section above

---

## 🎯 Performance Optimization

### Database Indexing
```sql
-- Ensure indexes exist
CREATE INDEX idx_transformer_type ON transformer_specifications(transformer_type);
CREATE INDEX idx_created_at ON transformer_specifications(created_at);
CREATE INDEX idx_voltage_class ON transformer_specifications(voltage_class_kv);
```

### Backend Optimization
- Enable gzip compression
- Implement caching (Redis)
- Use connection pooling for database

### Frontend Optimization
- Code splitting already enabled (Vite)
- Lazy load routes
- Optimize images and assets

---

**Deployment Status:** ✅ Ready for Production  
**Last Updated:** January 8, 2026  
**Version:** 1.0.0
