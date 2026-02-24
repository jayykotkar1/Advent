# Transformer Specification Form Upgrade - TODO List

## Phase 1: Database Updates
- [x] 1.1 Update `transformer_specifications` table schema
- [x] 1.2 Add ALTER TABLE statements for existing databases

## Phase 2: Backend Updates
- [ ] 2.1 Update `quotationController.js` validation and processing
- [ ] 2.2 Update `Quotation.js` model for new fields
- [ ] 2.3 Update `transformerCalculationService.js` for CT/PT logic

## Phase 3: Frontend Updates
- [ ] 3.1 Add transformer type dropdown to Quotation.jsx
- [ ] 3.2 Implement Power Transformer form fields
- [ ] 3.3 Implement CT-specific form with dynamic ratios
- [ ] 3.4 Implement PT-specific form
- [ ] 3.5 Add validation and error messages
- [ ] 3.6 Update API service for new payload structure

## Phase 4: Testing & Validation
- [ ] 4.1 Test Power Transformer form submission
- [ ] 4.2 Test CT form with multiple ratios
- [ ] 4.3 Test PT form submission
- [ ] 4.4 Verify backend validation

## Sample Payloads
### Power Transformer:
```json
{
  "transformer_type": "POWER",
  "rating": 100,
  "primaryVoltage": 11000,
  "secondaryVoltage": 415,
  "frequency": 50,
  "phase": "3",
  "coreType": "CRGO",
  "windingType": "Copper"
}
```

### CT (33kV example):
```json
{
  "transformer_type": "CT",
  "voltageClass": 33,
  "frequency": 50,
  "phase": "1",
  "coreType": "CRGO",
  "coolingType": "Oil Cooled",
  "installation": "Outdoor",
  "ct_ratios": [
    {"primaryCurrent": 600, "secondaryCurrent": 5},
    {"primaryCurrent": 300, "secondaryCurrent": 5},
    {"primaryCurrent": 150, "secondaryCurrent": 5}
  ],
  "burden": {
    "metering": 30,
    "protection": 30
  },
  "accuracy_class": {
    "metering": "0.5",
    "protection": "5P10"
  }
}
```

### PT:
```json
{
  "transformer_type": "PT",
  "primaryVoltage": 33000,
  "secondaryVoltage": 110,
  "burden": 30,
  "accuracyClass": "0.5",
  "frequency": 50,
  "phase": "3",
  "coreType": "CRGO",
  "coolingType": "Oil Cooled"
}
```

