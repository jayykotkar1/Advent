# Transformer Specification System

A comprehensive system for calculating transformer specifications, quotations, and raw material requirements.

## 🎯 Features

- **Three Transformer Types Supported:**
  - ⚡ Power Transformer
  - 🔄 Current Transformer (CT)
  - 📊 Potential Transformer (PT)

- **Engineering-Based Calculations:**
  - Physics-based formulas from first principles
  - Industry-standard design equations
  - Accurate material quantity estimations

- **Quotation Management:**
  - Detailed bill of materials
  - Cost calculations with margins
  - PDF and CSV export

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Advent
   ```

2. **Install dependencies**
   ```bash
   # Backend
   cd server
   npm install

   # Frontend
   cd ../client
   npm install
   ```

3. **Configure environment**
   ```bash
   # Backend - Edit server/.env
   cp server/.env.example server/.env
   # Set your MySQL password and enable corrected calculations
   USE_CORRECTED_CALCULATIONS=true
   ```

4. **Setup database**
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/schema_update_transformer_types.sql
   mysql -u root -p < database/enable_corrected_calculations.sql
   ```

5. **Start application**
   ```bash
   # Terminal 1 - Backend
   cd server
   npm run dev

   # Terminal 2 - Frontend
   cd client
   npm run dev
   ```

6. **Open browser**
   ```
   http://localhost:5173
   ```

## 📐 Engineering Calculations

This system uses **corrected engineering-based formulas** for accurate material estimation:

### Core Steel Weight
```
Core Area (cm²) = √(kVA / K)  where K = 5.5
Weight = Volume × Density × Stacking Factor
```

### Copper Weight
```
Current (A) = Power (VA) / Voltage (V)
Conductor Area (mm²) = Current / Current Density (3 A/mm²)
Length = Turns × Mean Turn Length × Phases
Weight = Length × Area × Density
```

### Oil Volume
```
Oil = (Active Part Volume) × (Void Fill + Cooling Factor) × Expansion
```

### Tank Steel
```
Weight = Surface Area × Thickness × Density × Reinforcement Factor
```

For detailed engineering formulas, see `TRANSFORMER_CALCULATION_CORRECTIONS.md`.

## 📚 Documentation

- **[START_HERE.md](START_HERE.md)** - Quick start guide
- **[PROJECT_COMPLETION.md](PROJECT_COMPLETION.md)** - Project overview
- **[TRANSFORMER_CALCULATION_CORRECTIONS.md](TRANSFORMER_CALCULATION_CORRECTIONS.md)** - Engineering formulas
- **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - API reference
- **[TESTING_CHECKLIST.md](TESTING_CHECKLIST.md)** - Testing procedures

## 🔧 Configuration

### Enable Corrected Calculations

In `server/.env`:
```env
USE_CORRECTED_CALCULATIONS=true
```

This enables physics-based calculations instead of Excel-style multipliers.

## 🧪 Testing

Run the complete test suite:
```bash
npm test
```

For manual testing, see `TESTING_CHECKLIST.md`.

## 📊 Example Results

**100 kVA Power Transformer:**
- Core Steel: ~125 kg CRGO
- Copper: ~45 kg total
- Oil: ~180 liters
- Tank Steel: ~85 kg
- **Total Weight: ~435 kg**

**33kV CT (600/5A):**
- Core Steel: Based on voltage class
- Copper: Based on ratio and burden
- Oil: Based on cooling requirements
- Complete BOM with all materials

## 🛠️ Technology Stack

**Backend:**
- Node.js + Express
- MySQL database
- Engineering calculation engine

**Frontend:**
- React + Vite
- Tailwind CSS
- PDF/CSV export

**ML Service (Optional):**
- Python Flask
- scikit-learn
- Error prediction model

## 📝 License

Proprietary - All rights reserved

## 👥 Support

For questions or issues, contact the development team.

---

**Status:** ✅ Production Ready  
**Version:** 2.0.0 (Corrected Calculations)  
**Last Updated:** January 2026

