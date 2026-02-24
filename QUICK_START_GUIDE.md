# Quick Start Guide - Transformer Specification Form

## 🎯 How to Use the Updated Form

### Step 1: Select Transformer Type
At the top of the form, you'll see a blue-highlighted dropdown:
```
Transformer Type: [Power Transformer ▼]
```

**Three options:**
1. **Power Transformer** ⚡ - For voltage transformation and power distribution
2. **Current Transformer (CT)** 🔄 - For current measurement and protection
3. **Potential Transformer (PT)** 📊 - For voltage measurement and metering

---

## 📋 Form Fields by Type

### 🔹 Power Transformer
Fill these fields:
- **Transformer Rating (kVA)** * - e.g., 100, 500, 1000
- **Primary Voltage (V)** * - e.g., 11000, 33000
- **Secondary Voltage (V)** * - e.g., 415, 230
- **Frequency (Hz)** - 50 or 60
- **Phase** - Single Phase or Three Phase
- **Core Type** - Nano or CRGO
- **Winding Type** - Copper, Aluminum, etc.

**Example:** 100 kVA, 11kV/415V, 50Hz, 3-Phase Distribution Transformer

---

### 🔹 Current Transformer (CT)
**Important:** CT does NOT use kVA rating!

Fill these fields:
- **Voltage Class (kV)** * - e.g., 0.66, 11, 33, 132, 220
- **Frequency (Hz)** - 50 or 60
- **Phase** - Usually Single Phase for CT
- **Core Type** - Nano or CRGO
- **Cooling Type** - Oil Cooled, Dry, SF6, or Air
- **Installation** - Indoor or Outdoor

**CT Ratios:** (Can add multiple)
- **Primary Current (A)** * - e.g., 600, 300, 150
- **Secondary Current (A)** * - Usually 5A or 1A
- Click "+ Add Ratio" to add more ratios

**Burden:** (CT secondary load)
- **Metering Burden (VA)** * - e.g., 30
- **Protection Burden (VA)** * - e.g., 30

**Accuracy Class:**
- **Metering Class** * - 0.1, 0.2, 0.5, or 1.0 (lower = more accurate)
- **Protection Class** * - 5P10, 5P20, 10P10, or 10P20

**Example:** 33kV Outdoor Oil-Cooled CT with ratios 600/5A, 300/5A, 150/5A

---

### 🔹 Potential Transformer (PT)
Fill these fields:
- **Primary Voltage (V)** * - e.g., 11000, 33000
- **Secondary Voltage (V)** * - Usually 110V or 63.5V
- **Burden (VA)** * - e.g., 10, 25, 50
- **Accuracy Class** - 0.1, 0.2, 0.5, 1.0, or 3.0
- **Frequency (Hz)** - 50 or 60
- **Phase** - Single Phase or Three Phase
- **Core Type** - Nano or CRGO
- **Cooling Type** - Oil Cooled, Dry, SF6, or Air

**Note:** The form will automatically calculate and show the Voltage Ratio

**Example:** 11kV/110V PT with 10VA burden and 0.5 accuracy class

---

## 🎨 Form Features

### ✅ Real-time Validation
- Required fields are marked with a red asterisk (*)
- Form won't submit until all required fields are filled
- Helpful error messages guide you

### 📊 Auto-Calculations
- **Power Transformer:** No auto-calculation (direct input)
- **CT:** Shows ratio like "120:1" below each CT ratio input
- **PT:** Shows voltage ratio like "100:1" below voltage inputs

### ➕ Dynamic Inputs (CT only)
- Start with one CT ratio
- Click "+ Add Ratio" to add more
- Click "×" button to remove extra ratios
- Must have at least one ratio

### 💡 Help Text
- Each transformer type shows helpful info on the right side
- Tips and best practices displayed below the info box

---

## 🚀 Submit the Form

1. Fill all required fields (marked with *)
2. Click the blue "Save [Type] Specification" button
3. Wait for success message
4. You'll be redirected to the results page

---

## ⚠️ Important Notes

### For Current Transformer (CT):
- ❌ Do NOT enter transformer rating (kVA) - CTs don't have kVA ratings
- ✅ Always specify voltage class in kV
- ✅ Must add at least one CT ratio
- ✅ Both burden values (metering & protection) are required
- ✅ Both accuracy classes (metering & protection) are required
- ⚠️ **Safety:** Never open-circuit a CT secondary in real life!

### For Power Transformer:
- ✅ Transformer rating (kVA) is mandatory
- ✅ Both primary and secondary voltages required

### For Potential Transformer (PT):
- ✅ Primary and secondary voltages required
- ✅ Burden (VA) is required
- ℹ️ Secondary voltage is usually 110V or 63.5V

---

## 📊 Example Values

### 33kV Distribution System CT:
```
Type: Current Transformer (CT)
Voltage Class: 33 kV
Phase: Single Phase
Core: CRGO
Cooling: Oil Cooled
Installation: Outdoor

Ratios:
  - 600A / 5A (120:1)
  - 300A / 5A (60:1)
  - 150A / 5A (30:1)

Burden:
  - Metering: 30 VA
  - Protection: 30 VA

Accuracy:
  - Metering: 0.5
  - Protection: 5P10
```

### 100 kVA Distribution Transformer:
```
Type: Power Transformer
Rating: 100 kVA
Primary: 11000 V (11kV)
Secondary: 415 V
Frequency: 50 Hz
Phase: Three Phase
Core: CRGO
Winding: Copper
```

### 11kV Metering PT:
```
Type: Potential Transformer (PT)
Primary: 11000 V
Secondary: 110 V
Ratio: 100:1
Burden: 10 VA
Accuracy: 0.5
Frequency: 50 Hz
Phase: Single Phase
Core: CRGO
Cooling: Oil Cooled
```

---

## 🆘 Troubleshooting

**Form won't submit?**
- Check all fields marked with * are filled
- For CT: Make sure you have at least one ratio with both currents filled
- For CT: Both burden values must be filled
- Check console (F12) for detailed error messages

**Wrong transformer type selected?**
- Simply change the dropdown at the top - the form will update automatically
- Your partially filled data will be preserved where fields overlap

**Need to add more CT ratios?**
- Click the green "+ Add Ratio" button
- You can add as many as needed (common: 3-5 ratios)

---

## 📞 Support

For technical issues:
1. Check the browser console (F12 → Console tab)
2. Check server logs for backend errors
3. Refer to IMPLEMENTATION_SUMMARY.md for technical details

---

**Happy specifying! 🎉**
