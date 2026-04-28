-- =====================================================
-- RAW MATERIAL MASTER DATA WITH PRICES
-- Update these prices according to Bihar BOQ Ali Sir.xlsx
-- =====================================================

-- Core Materials
INSERT INTO raw_material_master (category, material_name, unit, default_unit_price, formula_description, sort_order) VALUES
('Core Materials', 'Nano Core (M) 115x145x50 mm', 'pcs', 500.00, '1 unit per 25 kVA', 1),
('Core Materials', 'CRGO Core (P) 110x210x70 mm', 'pcs', 650.00, '1 unit per 30 kVA', 2);

-- Winding Materials
INSERT INTO raw_material_master (category, material_name, unit, default_unit_price, formula_description, sort_order) VALUES
('Winding Materials', 'Sec. Copper Wire 17 SWG x 2', 'kg', 800.00, 'kVA × 0.15 × phase_factor', 10),
('Winding Materials', '190 sqmm Copper Rope', 'kg', 850.00, 'Based on current capacity', 11),
('Winding Materials', '40x5 Copper Strip', 'kg', 820.00, 'kVA × 0.02 × voltage_factor', 12),
('Winding Materials', '16mm Epoxy Molded Copper Rod', 'pcs', 150.00, 'Terminal rods based on size', 13);

-- Wires & Insulation
INSERT INTO raw_material_master (category, material_name, unit, default_unit_price, formula_description, sort_order) VALUES