-- Instrument Transformer Database Schema
-- Database: transformer_db

-- Create database
CREATE DATABASE IF NOT EXISTS transformer_db;
USE transformer_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Transformers table
CREATE TABLE IF NOT EXISTS transformers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('CT', 'PT') NOT NULL,
    input_parameters JSON NOT NULL,
    calculated_parameters JSON NOT NULL,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Predictions table
CREATE TABLE IF NOT EXISTS predictions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transformer_id INT NOT NULL,
    phase_error DECIMAL(10, 6),
    ratio_error DECIMAL(10, 6),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (transformer_id) REFERENCES transformers(id) ON DELETE CASCADE
);

-- Transformer formulas table (for admin)
CREATE TABLE IF NOT EXISTS formulas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transformer_type ENUM('CT', 'PT') NOT NULL,
    formula_name VARCHAR(100) NOT NULL,
    formula_expression TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- =====================================================
-- TRANSFORMER QUOTATION SYSTEM TABLES
-- =====================================================

-- Raw Material Master Table
-- Stores all raw materials with their units and default formulas
CREATE TABLE IF NOT EXISTS raw_material_master (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    material_name VARCHAR(200) NOT NULL UNIQUE,
    unit VARCHAR(50) NOT NULL,
    default_unit_price DECIMAL(10, 2) DEFAULT 0.00,
    formula_description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Transformer Specifications Table
-- Stores transformer specifications for quotations
-- Supports Power Transformer, CT (Current Transformer), and PT (Potential Transformer)
CREATE TABLE IF NOT EXISTS transformer_specifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transformer_type ENUM('POWER', 'CT', 'PT') NOT NULL DEFAULT 'POWER' COMMENT 'Type of transformer',
    
    -- Common fields (used for Power Transformer and PT)
    transformer_rating DECIMAL(10, 2) COMMENT 'kVA rating (Power Transformer only)',
    primary_voltage DECIMAL(10, 2) COMMENT 'Primary voltage in Volts',
    secondary_voltage DECIMAL(10, 2) COMMENT 'Secondary voltage in Volts',
    
    -- Common specifications
    frequency INT DEFAULT 50 COMMENT 'Frequency in Hz',
    phase ENUM('1', '3') NOT NULL DEFAULT '1',
    core_type ENUM('Nano', 'CRGO') NOT NULL DEFAULT 'CRGO',
    winding_type VARCHAR(100),
    
    -- CT-specific fields
    voltage_class_kv DECIMAL(10, 2) COMMENT 'Voltage class in kV (CT/PT)',
    cooling_type ENUM('Oil Cooled', 'Dry', 'SF6', 'Air') COMMENT 'Cooling type',
    installation_type ENUM('Indoor', 'Outdoor') COMMENT 'Installation type',
    
    -- CT-specific JSON fields
    ct_ratios JSON COMMENT 'Array of CT ratios [{primaryCurrent, secondaryCurrent}]',
    burden JSON COMMENT 'Burden values {metering: VA, protection: VA}',
    accuracy_class JSON COMMENT 'Accuracy class {metering: string, protection: string}',
    
    -- PT-specific fields
    voltage_ratio DECIMAL(10, 4) COMMENT 'Primary/Secondary voltage ratio (PT)',
    burden_va DECIMAL(10, 2) COMMENT 'Burden in VA (PT)',
    accuracy_class_pt VARCHAR(50) COMMENT 'Accuracy class (PT)',
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_transformer_type (transformer_type),
    INDEX idx_created_at (created_at)
);

-- =====================================================
-- ALTER TABLE STATEMENTS FOR EXISTING DATABASES
-- Run these if the table already exists without transformer_type
-- =====================================================

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN transformer_type ENUM('POWER', 'CT', 'PT') NOT NULL DEFAULT 'POWER' AFTER id;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN voltage_class_kv DECIMAL(10, 2) COMMENT 'Voltage class in kV' AFTER winding_type;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN cooling_type ENUM('Oil Cooled', 'Dry', 'SF6', 'Air') COMMENT 'Cooling type' AFTER voltage_class_kv;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN installation_type ENUM('Indoor', 'Outdoor') COMMENT 'Installation type' AFTER cooling_type;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN ct_ratios JSON COMMENT 'Array of CT ratios' AFTER installation_type;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN burden JSON COMMENT 'Burden values' AFTER ct_ratios;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN accuracy_class JSON COMMENT 'Accuracy class' AFTER burden;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN voltage_ratio DECIMAL(10, 4) COMMENT 'Primary/Secondary voltage ratio (PT)' AFTER accuracy_class;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN burden_va DECIMAL(10, 2) COMMENT 'Burden in VA (PT)' AFTER voltage_ratio;

-- ALTER TABLE transformer_specifications 
-- ADD COLUMN accuracy_class_pt VARCHAR(50) COMMENT 'Accuracy class (PT)' AFTER burden_va;

-- ALTER TABLE transformer_specifications 
-- ADD INDEX idx_transformer_type (transformer_type);

-- Quotations Table
-- Main quotation records
CREATE TABLE IF NOT EXISTS quotations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quotation_number VARCHAR(50) NOT NULL UNIQUE,
    specification_id INT NOT NULL,
    customer_name VARCHAR(200),
    customer_email VARCHAR(200),
    material_subtotal DECIMAL(12, 2) DEFAULT 0.00,
    electricity_charges DECIMAL(10, 2) DEFAULT 0.00,
    paint_charges DECIMAL(10, 2) DEFAULT 0.00,
    labour_charges DECIMAL(10, 2) DEFAULT 0.00,
    overheads DECIMAL(10, 2) DEFAULT 0.00,
    margin_percent DECIMAL(5, 2) DEFAULT 0.00,
    margin_amount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(12, 2) DEFAULT 0.00,
    notes TEXT,
    status ENUM('draft', 'final', 'approved', 'rejected') DEFAULT 'draft',
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (specification_id) REFERENCES transformer_specifications(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Quotation Materials Table
-- Line items for each quotation
CREATE TABLE IF NOT EXISTS quotation_materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quotation_id INT NOT NULL,
    material_id INT NOT NULL,
    material_name VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL,
    quantity DECIMAL(10, 4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES raw_material_master(id)
);

-- Quotation History Table
-- Track quotation changes
CREATE TABLE IF NOT EXISTS quotation_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    quotation_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    changes JSON,
    performed_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
);

-- Sample data for formulas
INSERT INTO formulas (transformer_type, formula_name, formula_expression, description) VALUES
('CT', 'current_ratio', 'Ip/Is', 'Current Ratio = Primary Current / Secondary Current'),
('CT', 'phase_error', '(Ip*Np - Is*Ns)/(Ip*Np) * 100', 'Phase Error Calculation'),
('CT', 'ratio_error', '((Ip/Is) - (Np/Ns)) / (Np/Ns) * 100', 'Ratio Error Calculation'),
('PT', 'voltage_ratio', 'Vp/Vs', 'Voltage Ratio = Primary Voltage / Secondary Voltage'),
('PT', 'phase_error', '(Vp*Np - Vs*Ns)/(Vp*Np) * 100', 'Phase Error Calculation'),
('PT', 'ratio_error', '((Vp/Vs) - (Np/Ns)) / (Np/Ns) * 100', 'Ratio Error Calculation');

-- =====================================================
-- INSERT RAW MATERIAL MASTER DATA
-- All 65 materials with their units and formulas
-- =====================================================

INSERT INTO raw_material_master (category, material_name, unit, default_unit_price, formula_description, sort_order) VALUES
-- CORE & WINDING
('Core & Winding', 'Nano Core (M) 115x145x50 mm', 'pcs', 2000.00, 'Based on kVA rating: 1 unit per 25 kVA, min 1 unit', 1),
('Core & Winding', 'CRGO Core (P) 110x210x70 mm', 'pcs', 210.00, 'Based on kVA rating: 1 unit per 30 kVA, min 1 unit', 2),
('Core & Winding', 'Sec. Copper Wire 17 SWG x 2', 'kg', 1100.00, 'Length = kVA * 0.15 kg, Diameter depends on current', 3),
('Core & Winding', '190 sqmm Copper Rope', 'meters', 1100.00, 'Length based on winding turns: kVA * 0.5 meters', 4),
('Core & Winding', '40x5 Copper Strip', 'kg', 1050.00, 'Weight = (kVA * 0.02) kg for high current applications', 5),
('Core & Winding', '16mm Epoxy Molded Copper Rod', 'pcs', 600.00, 'Quantity based on terminal count: 4-12 pcs depending on size', 6),

-- WIRES & INSULATION
('Wires & Insulation', '1.5 sqmm Flexible Wire (Red)', 'meters', 15.00, 'Control wiring: 5 meters per kVA', 7),
('Wires & Insulation', '1.5 sqmm Flexible Wire (Yellow)', 'meters', 15.00, 'Control wiring: 5 meters per kVA', 8),
('Wires & Insulation', '1.5 sqmm Flexible Wire (Blue)', 'meters', 15.00, 'Control wiring: 5 meters per kVA', 9),
('Wires & Insulation', 'Cotton Tape 1''', 'rolls', 25.00, 'Insulation wrapping: 2 rolls per 25 kVA', 10),
('Wires & Insulation', 'Crape Paper 3 mil x 2.5 mm', 'kg', 290.00, 'Layer insulation: 0.5 kg per 10 kVA', 11),
('Wires & Insulation', 'Press Paper 20 Mil', 'sheets', 210.00, 'Barrier insulation: 1 sheet per 50 kVA', 12),
('Wires & Insulation', 'Polyester Paper 10 Mil', 'kg', 210.00, 'High voltage insulation: 0.3 kg per 10 kVA', 13),
('Wires & Insulation', 'Polyester Film 2 mil x 25 mm', 'rolls', 220.00, 'Tape winding: 1 roll per 100 kVA', 14),
('Wires & Insulation', 'Teflon Tape', 'rolls', 18.00, 'High temp insulation: 1 roll per 50 kVA', 15),
('Wires & Insulation', 'Cello Tape 3/4''', 'rolls', 10.00, 'General taping: 3 rolls per transformer', 16),
('Wires & Insulation', 'PVA Gum', 'kg', 20.00, 'Adhesive for paper bonding: 0.5 kg per transformer', 17),
('Wires & Insulation', 'Polygrip Solution', 'ltr', 320.00, 'Sealing compound: 1 liter per transformer', 18),
('Wires & Insulation', 'PC Sheet 3mm', 'sheets', 110.00, 'Barriers: 2 sheets per transformer', 19),
('Wires & Insulation', 'Silicon Sleeve 3mm', 'meters', 12.00, 'Wire insulation: 10 meters per transformer', 20),
('Wires & Insulation', 'Silicon Sleeve 5mm', 'meters', 19.00, 'Wire insulation: 8 meters per transformer', 21),
('Wires & Insulation', '3 mm Nylon Rope', 'meters', 172.00, 'Tying winding: 15 meters per transformer', 22),
('Wires & Insulation', 'Silicon Sealant', 'pcs', 160.00, 'Sealing: 2 tubes per transformer', 23),

-- BUSHINGS & TERMINALS
('Bushings & Terminals', '33 KV Porcelain Bushing', 'pcs', 2400.00, 'High voltage primary: 3-6 pcs depending on configuration', 24),
('Bushings & Terminals', 'Secondary Terminal', 'pcs', 45.00, 'Low voltage terminals: 4-12 pcs', 25),
('Bushings & Terminals', 'Terminal Connector', 'pcs', 500.00, 'Connection hardware: 6-20 pcs', 26),
('Bushings & Terminals', 'Pri. Tag (1P1, 1P2, 2P1, 2P2)', 'pcs', 4.00, 'Primary marking tags: 4 pcs', 27),
('Bushings & Terminals', 'Sec. Tag (1S1, 1S2, 2S1, 3S1, 3S2)', 'pcs', 2.00, 'Secondary marking tags: 5 pcs', 28),

-- LUGS & CONNECTORS
('Lugs & Connectors', '2.5 sqmm x M6 Copper Lug', 'pcs', 2.00, 'Control wire termination: 20-50 pcs', 29),
('Lugs & Connectors', '4.6 sqmm x M12 Copper Lug', 'pcs', 4.50, 'HV cable termination: 6-12 pcs', 30),
('Lugs & Connectors', '4.6 sqmm x M6 Copper Lug', 'pcs', 3.00, 'LV cable termination: 8-16 pcs', 31),
('Lugs & Connectors', '190 sqmm x M16 Copper Lug', 'pcs', 200.00, 'Main cable termination: 4-8 pcs', 32),

-- GASKETS, O-RINGS & WASHERS
('Gaskets & Washers', 'RC70C Cork Washer 220x290x6 mm', 'pcs', 120.00, 'Tank gasket: 2 pcs per transformer', 33),
('Gaskets & Washers', 'RC70C Cork Washer 90x158x8 mm', 'pcs', 60.00, 'Dome gasket: 1-2 pcs', 34),
('Gaskets & Washers', 'RC70C Bottom Tank Washer', 'pcs', 110.00, 'Bottom tank seal: 1 pc', 35),
('Gaskets & Washers', '5mm Viton O-Ring', 'pcs', 26.00, 'Sealing rings: 4-8 pcs', 36),
('Gaskets & Washers', 'M10x22x4mm Viton Washer', 'pcs', 22.00, 'Bolt sealing: 20-50 pcs', 37),

-- FASTENERS & HARDWARE
('Fasteners', 'M30x80 (C1 C2 Terminal)', 'pcs', 520.00, 'Terminal bolts: 4-8 pcs', 38),
('Fasteners', 'M16 Brass Nut', 'pcs', 18.00, 'Hardware: 20-40 pcs', 39),
('Fasteners', 'M16 Brass Washer (17x32x0.5 mm)', 'pcs', 8.00, 'Hardware: 20-40 pcs', 40),
('Fasteners', 'M10x35 mm Hex Bolt M.S', 'pcs', 3.20, 'Tank assembly: 30-60 pcs', 41),
('Fasteners', 'M10x25 mm Hex Bolt', 'pcs', 2.50, 'General assembly: 40-80 pcs', 42),
('Fasteners', 'M10 Nut M.S', 'pcs', 1.20, 'General assembly: 50-100 pcs', 43),
('Fasteners', 'M10 Spring Washer M.S', 'pcs', 0.70, 'Locking: 50-100 pcs', 44),
('Fasteners', 'M6 Spring Washer', 'pcs', 0.20, 'Locking: 30-60 pcs', 45),
('Fasteners', 'M6x20x2 mm Washer M.S', 'pcs', 0.50, 'General: 40-80 pcs', 46),
('Fasteners', '1/4 Nut M.S', 'pcs', 0.60, 'General assembly: 20-40 pcs', 47),
('Fasteners', '1/4 x 3/4 Bolt M.S', 'pcs', 1.00, 'General assembly: 20-40 pcs', 48),
('Fasteners', '1/2'' Nut M.S', 'pcs', 2.40, 'Tank bolts: 15-30 pcs', 49),
('Fasteners', '1/2'' Spring Washer M.S', 'pcs', 0.90, 'Tank locking: 15-30 pcs', 50),
('Fasteners', '11x20x2 mm Plain Washer M.S', 'pcs', 0.50, 'General: 40-80 pcs', 51),
('Fasteners', '11x25x2 mm Plain Washer M.S', 'pcs', 0.60, 'General: 30-60 pcs', 52),
('Fasteners', '13x32x2 mm Washer M.S', 'pcs', 1.60, 'Tank assembly: 30-50 pcs', 53),
('Fasteners', '17x32x2 mm Washer M.S', 'pcs', 2.50, 'Tank assembly: 20-40 pcs', 54),
('Fasteners', 'MS Washer M18x73 mm', 'pcs', 10.00, 'Tank base: 4-8 pcs', 55),

-- TANK & ACCESSORIES
('Tank & Accessories', 'Tank', 'pcs', 100.00, 'Main tank: 1 pc per transformer', 56),
('Tank & Accessories', 'Dome', 'pcs', 200.00, 'Conservator dome: 1 pc', 57),
('Tank & Accessories', 'Brass P.R.D', 'pcs', 58.00, 'Pressure relief device: 1-2 pcs', 58),
('Tank & Accessories', 'Nitrogen Valve', 'pcs', 80.00, 'Inert gas valve: 1 pc', 59),
('Tank & Accessories', 'Oil Level Indicator', 'pcs', 50.00, 'Sight glass: 1 pc', 60),
('Tank & Accessories', '3/4'' Plug', 'pcs', 22.00, 'Drain plug: 1-2 pcs', 61),
('Tank & Accessories', '3/4'' MS Cap', 'pcs', 32.00, 'Filling cap: 1 pc', 62),
('Tank & Accessories', 'Rivet', 'pcs', 1.00, 'Tank assembly: 100-200 pcs', 63),
('Tank & Accessories', 'AL Name Plate', 'pcs', 70.00, 'Identification plate: 1 pc', 64),

-- OIL & CONSUMABLES
('Oil & Consumables', 'EHV Grade Transformer Oil', 'ltr', 65.00, 'Oil filling: kVA * 0.5 liters, min 100 liters', 65);

-- Indexes for better performance
CREATE INDEX idx_transformers_type ON transformers(type);
CREATE INDEX idx_transformers_created_by ON transformers(created_by);
CREATE INDEX idx_predictions_transformer_id ON predictions(transformer_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_quotations_number ON quotations(quotation_number);
CREATE INDEX idx_quotations_created_by ON quotations(created_by);
CREATE INDEX idx_quotations_status ON quotations(status);
CREATE INDEX idx_quotation_materials_quotation_id ON quotation_materials(quotation_id);
CREATE INDEX idx_raw_material_master_category ON raw_material_master(category);
CREATE INDEX idx_raw_material_master_active ON raw_material_master(is_active);

