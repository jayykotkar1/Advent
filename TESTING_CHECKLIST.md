# 🧪 Testing Checklist - Transformer Specification Form

## Pre-Testing Setup

### 1. Database Setup
- [ ] Run database migration script
  ```bash
  mysql -u root -p transformer_db < database/schema_update_transformer_types.sql
  ```
- [ ] Verify columns were added:
  ```sql
  SHOW COLUMNS FROM transformer_specifications LIKE '%transformer_type%';
  SHOW COLUMNS FROM transformer_specifications LIKE '%ct_ratios%';
  ```

### 2. Backend Setup
- [ ] Backend server is running on correct port
- [ ] No console errors on server start
- [ ] Environment variables (.env) are set correctly
- [ ] Database connection is working

### 3. Frontend Setup
- [ ] Frontend dev server is running
- [ ] No compilation errors
- [ ] Browser console is clear of errors
- [ ] Authentication is working (logged in)

---

## 🔹 Test 1: Power Transformer

### Test Case 1.1: Basic Power Transformer (100 kVA)
- [ ] Navigate to transformer form
- [ ] Verify dropdown shows "Power Transformer" as default
- [ ] Fill fields:
  - Rating: 100
  - Primary Voltage: 11000
  - Secondary Voltage: 415
  - Frequency: 50 Hz
  - Phase: Three Phase
  - Core Type: CRGO
  - Winding Type: Copper
- [ ] Click submit
- [ ] Verify success toast message appears
- [ ] Verify redirect to result page
- [ ] Check database:
  ```sql
  SELECT * FROM transformer_specifications 
  WHERE transformer_type = 'POWER' 
  ORDER BY created_at DESC LIMIT 1;
  ```

### Test Case 1.2: Power Transformer Validation
- [ ] Select "Power Transformer"
- [ ] Try to submit with empty Rating field
- [ ] Verify error message appears
- [ ] Try to submit with empty Primary Voltage
- [ ] Verify error message appears
- [ ] Fill all required fields
- [ ] Verify form submits successfully

**Expected Results:**
- ✅ Power transformer saves with kVA rating
- ✅ Primary and secondary voltages stored correctly
- ✅ transformer_type = 'POWER' in database
- ✅ Validation prevents incomplete submissions

---

## 🔹 Test 2: Current Transformer (CT)

### Test Case 2.1: 33kV CT with Multiple Ratios (As Per Requirements)
- [ ] Select "Current Transformer (CT)" from dropdown
- [ ] Verify form changes to CT fields
- [ ] Verify Rating (kVA) field is NOT visible
- [ ] Fill basic fields:
  - Voltage Class: 33
  - Frequency: 50 Hz
  - Phase: Single Phase
  - Core Type: CRGO
  - Cooling Type: Oil Cooled
  - Installation: Outdoor

- [ ] Add three CT ratios:
  1. Primary: 600, Secondary: 5
  2. Click "+ Add Ratio"
  3. Primary: 300, Secondary: 5
  4. Click "+ Add Ratio"
  5. Primary: 150, Secondary: 5

- [ ] Verify each ratio shows calculated value (e.g., "120:1")

- [ ] Fill Burden:
  - Metering Burden: 30
  - Protection Burden: 30

- [ ] Fill Accuracy Class:
  - Metering: 0.5
  - Protection: 5P10

- [ ] Click submit
- [ ] Verify success message
- [ ] Check database:
  ```sql
  SELECT 
    id,
    transformer_type,
    voltage_class_kv,
    ct_ratios,
    burden,
    accuracy_class,
    cooling_type,
    installation_type
  FROM transformer_specifications 
  WHERE transformer_type = 'CT' 
  ORDER BY created_at DESC LIMIT 1;
  ```

- [ ] Verify JSON fields are properly formatted:
  - ct_ratios is an array of objects
  - burden is an object with metering_va and protection_va
  - accuracy_class is an object with metering and protection

### Test Case 2.2: CT Validation - No kVA Allowed
- [ ] Select "Current Transformer (CT)"
- [ ] Open browser dev tools → Network tab
- [ ] Fill form with all required fields
- [ ] In browser console, try to add transformer_rating to payload
- [ ] Submit form
- [ ] Verify backend rejects it with appropriate error

**Alternative method:**
- Check that there's no way to enter kVA in the UI
- [ ] Verify no "Transformer Rating" field visible for CT

### Test Case 2.3: CT Dynamic Ratio Management
- [ ] Select CT type
- [ ] Verify one ratio input exists by default
- [ ] Click "+ Add Ratio"
- [ ] Verify second ratio input appears
- [ ] Fill both ratios
- [ ] Click "×" button on second ratio
- [ ] Verify second ratio is removed
- [ ] Try to remove the only remaining ratio
- [ ] Verify you cannot remove the last ratio (button disabled or not present)

### Test Case 2.4: CT Required Fields Validation
- [ ] Select CT
- [ ] Leave Voltage Class empty, try to submit
- [ ] Verify error: "Please enter Voltage Class for CT"
- [ ] Fill Voltage Class, leave ratio empty
- [ ] Verify error: "Please add at least one CT ratio"
- [ ] Fill ratio, leave burden empty
- [ ] Verify error: "Please fill both Metering and Protection Burden for CT"

**Expected Results:**
- ✅ CT saves WITHOUT kVA rating
- ✅ CT ratios saved as JSON array
- ✅ Burden saved as JSON object
- ✅ Accuracy class saved as JSON object
- ✅ Backend validates and rejects CT with kVA
- ✅ At least one CT ratio is required
- ✅ All validations work correctly

---

## 🔹 Test 3: Potential Transformer (PT)

### Test Case 3.1: Basic PT (11kV/110V)
- [ ] Select "Potential Transformer (PT)"
- [ ] Verify form shows PT-specific fields
- [ ] Fill fields:
  - Primary Voltage: 11000
  - Secondary Voltage: 110
  - Burden (VA): 10
  - Accuracy Class: 0.5
  - Frequency: 50 Hz
  - Phase: Single Phase
  - Core Type: CRGO
  - Cooling Type: Oil Cooled

- [ ] Verify voltage ratio displays (should show "100:1")
- [ ] Click submit
- [ ] Verify success message
- [ ] Check database:
  ```sql
  SELECT * FROM transformer_specifications 
  WHERE transformer_type = 'PT' 
  ORDER BY created_at DESC LIMIT 1;
  ```

### Test Case 3.2: PT Validation
- [ ] Select PT
- [ ] Try to submit with empty Primary Voltage
- [ ] Verify error message
- [ ] Fill Primary Voltage, leave Secondary empty
- [ ] Verify error message
- [ ] Fill voltages, leave Burden empty
- [ ] Verify error message
- [ ] Fill all required fields
- [ ] Verify submission succeeds

**Expected Results:**
- ✅ PT saves with voltage ratio calculated
- ✅ Burden saved as burden_va (single value)
- ✅ Accuracy class saved as string (accuracy_class_pt)
- ✅ transformer_type = 'PT' in database
- ✅ All validations work

---

## 🔹 Test 4: Form Switching

### Test Case 4.1: Switch Between Types
- [ ] Start with "Power Transformer"
- [ ] Fill some fields (Rating: 100, Primary: 11000)
- [ ] Switch dropdown to "Current Transformer (CT)"
- [ ] Verify form updates to show CT fields
- [ ] Verify Power-specific fields disappear
- [ ] Switch to "Potential Transformer (PT)"
- [ ] Verify PT fields appear
- [ ] Switch back to "Power Transformer"
- [ ] Verify Power fields reappear

### Test Case 4.2: Data Persistence When Switching
- [ ] Select "Power Transformer"
- [ ] Enter Primary Voltage: 11000
- [ ] Enter Frequency: 50 Hz
- [ ] Switch to "PT"
- [ ] Verify Primary Voltage and Frequency are preserved
- [ ] Switch back to "Power"
- [ ] Verify data is still there

**Expected Results:**
- ✅ Form updates immediately when type changes
- ✅ Correct fields show for each type
- ✅ Common fields (frequency, phase, etc.) preserve values

---

## 🔹 Test 5: UI/UX

### Test Case 5.1: Visual Design
- [ ] Check that dropdown is highlighted (blue background)
- [ ] Verify icons/emojis display for each type (⚡🔄📊)
- [ ] Verify required fields have red asterisk (*)
- [ ] Check that "+ Add Ratio" button is green
- [ ] Verify remove button (×) is red
- [ ] Check form is responsive (resize browser window)

### Test Case 5.2: Help Text
- [ ] Select "Power Transformer"
- [ ] Verify right-side info box shows Power info
- [ ] Select "CT"
- [ ] Verify info changes to CT information
- [ ] Select "PT"
- [ ] Verify info changes to PT information
- [ ] Check that "Quick Tips" section displays

### Test Case 5.3: Loading States
- [ ] Fill a form completely
- [ ] Click submit
- [ ] Verify button shows "Saving Specification..." with spinner
- [ ] Verify button is disabled during submission
- [ ] After success, verify toast notification appears

**Expected Results:**
- ✅ Professional, clean UI
- ✅ Clear visual hierarchy
- ✅ Helpful info for users
- ✅ Smooth loading states

---

## 🔹 Test 6: Backend Validation

### Test Case 6.1: Direct API Test (Using Postman/curl)

**Test CT without kVA (Should succeed):**
```bash
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "transformer_type": "CT",
    "voltage_class_kv": 33,
    "frequency_hz": 50,
    "phase": "Single Phase",
    "core_type": "CRGO",
    "cooling_type": "Oil Cooled",
    "installation_type": "Outdoor",
    "ct_ratios": [
      {"primary_current": 600, "secondary_current": 5}
    ],
    "burden": {"metering_va": 30, "protection_va": 30},
    "accuracy_class": {"metering": "0.5", "protection": "5P10"}
  }'
```
- [ ] Verify 200 OK response
- [ ] Verify data saved in database

**Test CT with kVA (Should FAIL):**
```bash
curl -X POST http://localhost:5000/api/transformer/calculate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "transformer_type": "CT",
    "transformer_rating": 100,
    "voltage_class_kv": 33,
    ...
  }'
```
- [ ] Verify 400 Bad Request
- [ ] Verify error message: "CT should NOT have transformer_rating (kVA)"

### Test Case 6.2: Missing Required Fields
**CT without ratios:**
- [ ] Send CT payload without ct_ratios
- [ ] Verify error: "CT requires at least one ct_ratio"

**CT without burden:**
- [ ] Send CT payload without burden
- [ ] Verify error: "CT requires burden with metering_va and protection_va"

**Power without rating:**
- [ ] Send POWER payload without transformer_rating
- [ ] Verify error: "Power Transformer requires: transformer_rating, primary_voltage, secondary_voltage"

**Expected Results:**
- ✅ Backend properly validates all inputs
- ✅ CT with kVA is rejected
- ✅ Missing required fields are caught
- ✅ Helpful error messages returned

---

## 🔹 Test 7: Database Integrity

### Test Case 7.1: Check Data Types
```sql
-- After submitting various transformers
SELECT 
  transformer_type,
  transformer_rating,
  voltage_class_kv,
  JSON_VALID(ct_ratios) as ct_ratios_valid,
  JSON_VALID(burden) as burden_valid,
  JSON_VALID(accuracy_class) as accuracy_class_valid
FROM transformer_specifications;
```
- [ ] All JSON fields should return 1 (valid)
- [ ] transformer_type should be POWER, CT, or PT
- [ ] POWER should have transformer_rating, CT should NOT

### Test Case 7.2: JSON Structure
```sql
SELECT 
  id,
  transformer_type,
  ct_ratios,
  JSON_EXTRACT(ct_ratios, '$[0].primary_current') as first_ratio_primary,
  JSON_EXTRACT(burden, '$.metering_va') as metering_burden,
  JSON_EXTRACT(accuracy_class, '$.metering') as metering_class
FROM transformer_specifications
WHERE transformer_type = 'CT';
```
- [ ] Verify JSON extraction works
- [ ] Verify values are correct

**Expected Results:**
- ✅ All data types correct
- ✅ JSON fields properly formatted
- ✅ Data retrievable via JSON functions

---

## 🔹 Test 8: Edge Cases

### Test Case 8.1: Very Large Values
- [ ] Enter Rating: 100000 kVA
- [ ] Enter Primary Current: 10000 A
- [ ] Verify form accepts and saves correctly

### Test Case 8.2: Decimal Values
- [ ] Enter Voltage Class: 0.66 kV
- [ ] Enter Burden: 7.5 VA
- [ ] Verify decimals are preserved

### Test Case 8.3: Special Characters in Text Fields
- [ ] Enter Winding Type: "Copper (High Grade)"
- [ ] Verify saves without issues

### Test Case 8.4: Maximum CT Ratios
- [ ] Add 10+ CT ratios
- [ ] Verify all save correctly
- [ ] Check database JSON array has all entries

**Expected Results:**
- ✅ Form handles edge cases gracefully
- ✅ No crashes or data loss
- ✅ All data types handled correctly

---

## 📊 Summary Checklist

### Critical Tests (Must Pass)
- [ ] Power Transformer saves with kVA rating
- [ ] CT saves WITHOUT kVA rating
- [ ] CT backend validation rejects kVA
- [ ] CT saves multiple ratios as JSON
- [ ] CT burden and accuracy save as JSON objects
- [ ] PT saves with voltage ratio and burden
- [ ] All required field validations work
- [ ] Form switching works smoothly

### Important Tests (Should Pass)
- [ ] UI displays correctly for each type
- [ ] Help text updates appropriately
- [ ] Loading states work
- [ ] Toast notifications appear
- [ ] Database data types are correct
- [ ] JSON fields are valid and readable

### Nice-to-Have Tests (Optional)
- [ ] Form is responsive on mobile
- [ ] Edge cases handled
- [ ] Very large datasets work
- [ ] Multiple rapid submissions handled

---

## 🐛 Bug Tracking

Found issues? Document here:

| Test Case | Issue | Severity | Status |
|-----------|-------|----------|--------|
| | | | |
| | | | |

Severity levels: 🔴 Critical | 🟡 High | 🟢 Medium | ⚪ Low

---

## ✅ Sign-off

- [ ] All critical tests passed
- [ ] All important tests passed
- [ ] Database schema verified
- [ ] Backend validation confirmed
- [ ] Frontend UI acceptable
- [ ] Ready for production / user acceptance testing

**Tested by:** _________________  
**Date:** _________________  
**Environment:** Development / Staging / Production  
**Browser:** Chrome / Firefox / Safari / Edge  
**Version:** _________________

---

**Status:** ⏳ In Progress | ✅ Complete | ❌ Failed
