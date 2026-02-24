# 🔌 API Documentation - Transformer Specification

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints require Bearer token authentication:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 📍 POST /transformer/calculate

Save a new transformer specification (Power, CT, or PT)

### Request Headers
```
Content-Type: application/json
Authorization: Bearer YOUR_JWT_TOKEN
```

### Request Body Schemas

#### 🔹 Power Transformer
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

**Required Fields:**
- `transformer_type`: Must be "POWER"
- `transformer_rating`: Number (kVA rating)
- `primary_voltage`: Number (volts)
- `secondary_voltage`: Number (volts)

**Optional Fields:**
- `frequency_hz`: Number, default 50
- `phase`: String ("Single Phase" or "Three Phase")
- `core_type`: String ("Nano" or "CRGO")
- `winding_type`: String

---

#### 🔹 Current Transformer (CT)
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
    {
      "primary_current": 600,
      "secondary_current": 5
    },
    {
      "primary_current": 300,
      "secondary_current": 5
    },
    {
      "primary_current": 150,
      "secondary_current": 5
    }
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

**Required Fields:**
- `transformer_type`: Must be "CT"
- `voltage_class_kv`: Number (voltage class in kV)
- `ct_ratios`: Array of objects (at least one)
  - Each object must have `primary_current` and `secondary_current`
- `burden`: Object with `metering_va` and `protection_va`
- `accuracy_class`: Object with `metering` and `protection`

**Important:** CT must NOT have `transformer_rating` field!

**Optional Fields:**
- `frequency_hz`: Number, default 50
- `phase`: String
- `core_type`: String
- `cooling_type`: "Oil Cooled", "Dry", "SF6", or "Air"
- `installation_type`: "Indoor" or "Outdoor"

---

#### 🔹 Potential Transformer (PT)
```json
{
  "transformer_type": "PT",
  "primary_voltage": 11000,
  "secondary_voltage": 110,
  "voltage_ratio": 100,
  "burden_va": 10,
  "accuracy_class_pt": "0.5",
  "frequency_hz": 50,
  "phase": "Single Phase",
  "core_type": "CRGO",
  "cooling_type": "Oil Cooled"
}
```

**Required Fields:**
- `transformer_type`: Must be "PT"
- `primary_voltage`: Number (volts)
- `secondary_voltage`: Number (volts)
- `burden_va`: Number (burden in VA)

**Optional Fields:**
- `voltage_ratio`: Number (auto-calculated if not provided)
- `accuracy_class_pt`: String ("0.1", "0.2", "0.5", "1.0", "3.0")
- `frequency_hz`: Number, default 50
- `phase`: String
- `core_type`: String
- `cooling_type`: String

---

### Success Response

**Status Code:** `200 OK`

```json
{
  "success": true,
  "message": "Transformer specification saved successfully",
  "data": {
    "id": 123,
    "transformer_type": "CT",
    "voltage_class_kv": 33,
    "frequency_hz": 50,
    "phase": "Single Phase",
    "core_type": "CRGO",
    "cooling_type": "Oil Cooled",
    "installation_type": "Outdoor",
    "ct_ratios": [
      {
        "primary_current": 600,
        "secondary_current": 5
      },
      {
        "primary_current": 300,
        "secondary_current": 5
      },
      {
        "primary_current": 150,
        "secondary_current": 5
      }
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
}
```

---

### Error Responses

#### Invalid Transformer Type
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "Invalid transformer type. Must be POWER, CT, or PT"
}
```

#### CT with kVA Rating (Not Allowed)
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "Current Transformer (CT) should NOT have transformer_rating (kVA)"
}
```

#### Missing Required Fields - Power
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "Power Transformer requires: transformer_rating, primary_voltage, secondary_voltage"
}
```

#### Missing CT Ratios
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "CT requires at least one ct_ratio"
}
```

#### Missing CT Burden
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "CT requires burden with metering_va and protection_va"
}
```

#### Missing CT Accuracy Class
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "CT requires accuracy_class with metering and protection"
}
```

#### Missing PT Fields
**Status Code:** `400 Bad Request`
```json
{
  "success": false,
  "message": "PT requires: primary_voltage, secondary_voltage, burden_va"
}
```

#### Server Error
**Status Code:** `500 Internal Server Error`
```json
{
  "success": false,
  "message": "Error saving transformer specification",
  "error": "Detailed error message"
}
```

#### Unauthorized
**Status Code:** `401 Unauthorized`
```json
{
  "success": false,
  "message": "No token provided" 
}
```

---

## 📝 Example Usage

### Using cURL

#### Save Power Transformer
```bash
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "transformer_type": "POWER",
    "transformer_rating": 100,
    "primary_voltage": 11000,
    "secondary_voltage": 415,
    "frequency_hz": 50,
    "phase": "Three Phase",
    "core_type": "CRGO",
    "winding_type": "Copper"
  }'
```

#### Save 33kV CT
```bash
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "transformer_type": "CT",
    "voltage_class_kv": 33,
    "frequency_hz": 50,
    "phase": "Single Phase",
    "core_type": "CRGO",
    "cooling_type": "Oil Cooled",
    "installation_type": "Outdoor",
    "ct_ratios": [
      {"primary_current": 600, "secondary_current": 5},
      {"primary_current": 300, "secondary_current": 5},
      {"primary_current": 150, "secondary_current": 5}
    ],
    "burden": {
      "metering_va": 30,
      "protection_va": 30
    },
    "accuracy_class": {
      "metering": "0.5",
      "protection": "5P10"
    }
  }'
```

#### Save PT
```bash
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "transformer_type": "PT",
    "primary_voltage": 11000,
    "secondary_voltage": 110,
    "voltage_ratio": 100,
    "burden_va": 10,
    "accuracy_class_pt": "0.5",
    "frequency_hz": 50,
    "phase": "Single Phase",
    "core_type": "CRGO",
    "cooling_type": "Oil Cooled"
  }'
```

---

### Using JavaScript (Axios)

```javascript
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';
const token = localStorage.getItem('token');

// Save CT Specification
const saveCT = async () => {
  try {
    const response = await axios.post(
      `${API_URL}/transformer/calculate`,
      {
        transformer_type: 'CT',
        voltage_class_kv: 33,
        frequency_hz: 50,
        phase: 'Single Phase',
        core_type: 'CRGO',
        cooling_type: 'Oil Cooled',
        installation_type: 'Outdoor',
        ct_ratios: [
          { primary_current: 600, secondary_current: 5 },
          { primary_current: 300, secondary_current: 5 },
          { primary_current: 150, secondary_current: 5 }
        ],
        burden: {
          metering_va: 30,
          protection_va: 30
        },
        accuracy_class: {
          metering: '0.5',
          protection: '5P10'
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      }
    );
    
    console.log('Success:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
    throw error;
  }
};
```

---

## 🔐 Authentication

To get a token, first login:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "yourpassword"
  }'
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "user@example.com",
    "role": "user"
  }
}
```

Use the `token` value in subsequent requests.

---

## 📊 Validation Rules Summary

| Field | Power | CT | PT | Notes |
|-------|-------|----|----|-------|
| `transformer_rating` | ✅ Required | ❌ NOT ALLOWED | ❌ - | CT must NOT have this |
| `primary_voltage` | ✅ Required | ❌ - | ✅ Required | |
| `secondary_voltage` | ✅ Required | ❌ - | ✅ Required | |
| `voltage_class_kv` | ❌ - | ✅ Required | Optional | In kV |
| `ct_ratios` | ❌ - | ✅ Required (≥1) | ❌ - | Array of objects |
| `burden` (object) | ❌ - | ✅ Required | ❌ - | metering_va & protection_va |
| `burden_va` (number) | ❌ - | ❌ - | ✅ Required | Single value |
| `accuracy_class` (object) | ❌ - | ✅ Required | ❌ - | metering & protection |
| `accuracy_class_pt` (string) | ❌ - | ❌ - | Optional | Single value |
| `cooling_type` | Optional | Optional | Optional | |
| `installation_type` | Optional | Optional | ❌ - | Usually for CT |

---

## 🗄️ Database Schema

The data is stored in `transformer_specifications` table:

```sql
CREATE TABLE transformer_specifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transformer_type ENUM('POWER', 'CT', 'PT') NOT NULL,
    
    -- Power Transformer fields
    transformer_rating DECIMAL(10, 2),
    primary_voltage DECIMAL(10, 2),
    secondary_voltage DECIMAL(10, 2),
    winding_type VARCHAR(100),
    
    -- Common fields
    frequency INT DEFAULT 50,
    phase ENUM('1', '3') NOT NULL DEFAULT '1',
    core_type ENUM('Nano', 'CRGO'),
    
    -- CT/PT fields
    voltage_class_kv DECIMAL(10, 2),
    cooling_type ENUM('Oil Cooled', 'Dry', 'SF6', 'Air'),
    installation_type ENUM('Indoor', 'Outdoor'),
    
    -- CT-specific JSON fields
    ct_ratios JSON,
    burden JSON,
    accuracy_class JSON,
    
    -- PT-specific fields
    voltage_ratio DECIMAL(10, 4),
    burden_va DECIMAL(10, 2),
    accuracy_class_pt VARCHAR(50),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## 📞 Support

For API issues:
- Check server logs: `cd server && npm run dev`
- Verify database connection
- Check authentication token is valid
- Review request payload matches schema

---

**Last Updated:** January 8, 2026  
**API Version:** 1.0  
**Backend:** Node.js + Express + MySQL
