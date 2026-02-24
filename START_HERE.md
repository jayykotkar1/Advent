# 🎯 START HERE - Transformer Specification System

## Welcome! 👋

This project has been **successfully upgraded** to support three types of transformers:
- ⚡ Power Transformer
- 🔄 Current Transformer (CT) 
- 📊 Potential Transformer (PT)

---

## 🚀 Quick Start (For First-Time Setup)

### Option 1: Automated Setup (Recommended)
```bash
./setup.sh
```

### Option 2: Manual Setup

**1. Install Dependencies**
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

**2. Configure Environment**
```bash
# Backend - Edit server/.env
DB_PASSWORD=your_mysql_password
JWT_SECRET=your_secret_key

# Frontend - Edit client/.env (should be fine as-is)
VITE_API_URL=http://localhost:5000/api
```

**3. Set Up Database**
```bash
mysql -u root -p transformer_db < database/schema.sql
mysql -u root -p transformer_db < database/schema_update_transformer_types.sql
```

**4. Start Application**
```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm run dev
```

**5. Open Browser**
```
http://localhost:5173
```

---

## 📚 Documentation Guide

### 👨‍💻 For Developers
Read in this order:
1. **[PROJECT_COMPLETION.md](PROJECT_COMPLETION.md)** - Overall summary
2. **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** - Technical details
3. **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - API reference

### 🧪 For Testers
Read in this order:
1. **[TESTING_CHECKLIST.md](TESTING_CHECKLIST.md)** - Complete test procedures
2. **[QUICK_START_GUIDE.md](QUICK_START_GUIDE.md)** - How to use the form

### 👥 For End Users
Read this:
- **[QUICK_START_GUIDE.md](QUICK_START_GUIDE.md)** - User guide for the form

### 🚀 For DevOps/Deployment
Read in this order:
1. **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** - Deployment instructions
2. **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - API reference

---

## 🎯 What's New?

### NEW: Transformer Type Selector
At the top of the form, you'll now see a dropdown to select:
- Power Transformer
- Current Transformer (CT)
- Potential Transformer (PT)

The form changes based on your selection!

### NEW: Power Transformer Support
- Transformer Rating (kVA)
- Primary/Secondary Voltage
- Standard transformer fields

### NEW: Enhanced CT Support
- **NO kVA rating** (validation ensures this!)
- Voltage Class (in kV)
- **Multiple CT Ratios** with "+ Add Ratio" button
- Separate Metering and Protection Burden
- Separate Metering and Protection Accuracy Class
- Cooling Type & Installation Type

### NEW: PT Support
- Primary/Secondary Voltage
- Auto-calculated Voltage Ratio
- Burden (VA)
- Accuracy Class
- Cooling Type

---

## ✅ Verification Checklist

Before using the system, verify:

- [ ] MySQL is running
- [ ] Database `transformer_db` exists
- [ ] Both schema files have been run
- [ ] server/.env is configured
- [ ] Backend starts without errors (port 5000)
- [ ] Frontend starts without errors (port 5173)
- [ ] You can access http://localhost:5173

---

## 🔍 Quick Test

1. Register/Login to the system
2. Navigate to Transformer Form
3. Select "Current Transformer (CT)"
4. Fill in:
   - Voltage Class: 33 kV
   - Add ratio: 600A / 5A
   - Metering Burden: 30 VA
   - Protection Burden: 30 VA
   - Metering Class: 0.5
   - Protection Class: 5P10
5. Submit
6. Check database:
   ```sql
   SELECT * FROM transformer_specifications 
   WHERE transformer_type = 'CT' 
   ORDER BY created_at DESC LIMIT 1;
   ```

**Expected:** CT saved with JSON fields properly formatted!

---

## ⚠️ Important Notes

### For Current Transformer (CT):
- ❌ **DO NOT** enter kVA rating - CTs don't have kVA ratings!
- ✅ **DO** enter Voltage Class in kV
- ✅ **DO** add at least one CT ratio
- ✅ **DO** fill both burden values
- ✅ **DO** fill both accuracy classes

The system will **reject** CT submissions with kVA ratings!

---

## 🆘 Troubleshooting

### Backend won't start?
- Check MySQL is running: `mysql -u root -p -e "SHOW DATABASES;"`
- Verify database exists
- Check server/.env credentials
- Check port 5000 is free: `lsof -i :5000`

### Frontend won't start?
- Clear node_modules: `rm -rf node_modules && npm install`
- Check port 5173 is free
- Verify VITE_API_URL in client/.env

### Form validation errors?
- Check all required fields are filled (marked with *)
- For CT: ensure at least one ratio is added
- For CT: ensure both burden fields are filled
- For CT: ensure both accuracy class fields are filled

### Database errors?
- Verify schema update was run:
  ```sql
  SHOW COLUMNS FROM transformer_specifications LIKE '%transformer_type%';
  ```
- Should return the transformer_type column

---

## 📊 Sample Data

### 33kV CT (As Per Requirements)
```json
{
  "transformer_type": "CT",
  "voltage_class_kv": 33,
  "frequency_hz": 50,
  "phase": "Single Phase",
  "core_type": "CRGO",
  "cooling_type": "Oil Cooled",
  "installation_type": "Outdoor",
  "ct_ratios": [
    { "primary_current": 600, "secondary_current": 5 },
    { "primary_current": 300, "secondary_current": 5 },
    { "primary_current": 150, "secondary_current": 5 }
  ],
  "burden": {
    "metering_va": 30,
    "protection_va": 30
  },
  "accuracy_class": {
    "metering": "0.5",
    "protection": "5P10"
  }
}
```

### 100 kVA Power Transformer
```json
{
  "transformer_type": "POWER",
  "transformer_rating": 100,
  "primary_voltage": 11000,
  "secondary_voltage": 415,
  "frequency_hz": 50,
  "phase": "Three Phase",
  "core_type": "CRGO",
  "winding_type": "Copper"
}
```

---

## 🎓 Learn More

### Video Tutorials (If Available)
- [ ] Coming soon...

### API Testing
Use the provided curl commands in [API_DOCUMENTATION.md](API_DOCUMENTATION.md)

### Code Structure
```
client/src/pages/TransformerForm.jsx  - Main form component
server/controllers/transformerController.js  - API logic
database/schema_update_transformer_types.sql  - Database schema
```

---

## 📞 Need Help?

1. **Check Documentation:**
   - Start with PROJECT_COMPLETION.md for overview
   - Check QUICK_START_GUIDE.md for usage help
   - Review API_DOCUMENTATION.md for API details

2. **Check Logs:**
   - Backend: Terminal where `npm run dev` is running
   - Frontend: Browser Console (F12)
   - Database: MySQL error log

3. **Common Issues:**
   - See DEPLOYMENT_GUIDE.md Troubleshooting section

---

## 🎉 You're Ready!

Everything is set up and documented. Follow the Quick Start steps above and you'll be up and running in minutes!

**Good luck with your transformer specifications! ⚡🔄📊**

---

## 📋 File Overview

| File | Purpose |
|------|---------|
| START_HERE.md | This file - Quick start guide |
| PROJECT_COMPLETION.md | Project summary and status |
| IMPLEMENTATION_SUMMARY.md | Technical implementation details |
| QUICK_START_GUIDE.md | User guide for using the form |
| TESTING_CHECKLIST.md | Complete testing procedures |
| API_DOCUMENTATION.md | API endpoints and examples |
| DEPLOYMENT_GUIDE.md | Production deployment guide |
| setup.sh | Automated setup script |

**Start with this file, then check PROJECT_COMPLETION.md for details!**
