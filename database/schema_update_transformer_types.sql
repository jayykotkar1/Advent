-- =====================================================
-- ALTER STATEMENTS TO UPGRADE transformer_specifications
-- FOR POWER, CT, AND PT SUPPORT
-- =====================================================

USE transformer_db;

-- Check if transformer_type column exists, if not add it
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'transformer_type');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN transformer_type ENUM(''POWER'', ''CT'', ''PT'') NOT NULL DEFAULT ''POWER'' COMMENT ''Type of transformer'' AFTER id',
    'SELECT ''transformer_type column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add voltage_class_kv if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'voltage_class_kv');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN voltage_class_kv DECIMAL(10, 2) COMMENT ''Voltage class in kV (CT/PT)'' AFTER winding_type',
    'SELECT ''voltage_class_kv column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add cooling_type if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'cooling_type');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN cooling_type ENUM(''Oil Cooled'', ''Dry'', ''SF6'', ''Air'') COMMENT ''Cooling type'' AFTER voltage_class_kv',
    'SELECT ''cooling_type column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add installation_type if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'installation_type');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN installation_type ENUM(''Indoor'', ''Outdoor'') COMMENT ''Installation type'' AFTER cooling_type',
    'SELECT ''installation_type column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add ct_ratios if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'ct_ratios');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN ct_ratios JSON COMMENT ''Array of CT ratios [{primary_current, secondary_current}]'' AFTER installation_type',
    'SELECT ''ct_ratios column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add burden if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'burden');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN burden JSON COMMENT ''Burden values {metering_va: number, protection_va: number}'' AFTER ct_ratios',
    'SELECT ''burden column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add accuracy_class if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND column_name = 'accuracy_class');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD COLUMN accuracy_class JSON COMMENT ''Accuracy class {metering: string, protection: string}'' AFTER burden',
    'SELECT ''accuracy_class column already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Add index on transformer_type if it doesn't exist
SET @exist := (SELECT COUNT(*) FROM information_schema.statistics 
    WHERE table_schema = 'transformer_db' 
    AND table_name = 'transformer_specifications' 
    AND index_name = 'idx_transformer_type');

SET @sqlstmt := IF(@exist = 0, 
    'ALTER TABLE transformer_specifications ADD INDEX idx_transformer_type (transformer_type)',
    'SELECT ''idx_transformer_type already exists'' AS message');

PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SELECT 'Database schema updated successfully for Power, CT, and PT transformers!' AS status;
