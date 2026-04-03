-- Migration to enable corrected calculations

USE transformer_db;

-- Add a settings table to track which calculation method is active
CREATE TABLE IF NOT EXISTS system_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert calculation method setting
INSERT INTO system_settings (setting_key, setting_value, description)
VALUES (
    'calculation_method',
    'corrected',
    'Calculation method: original (Excel-based) or corrected (Engineering-based)'
)
ON DUPLICATE KEY UPDATE
    setting_value = 'corrected',
    updated_at = CURRENT_TIMESTAMP;

SELECT 'Corrected calculations enabled!' as message;
