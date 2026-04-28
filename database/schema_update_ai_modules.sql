-- Schema update: AI Automation Modules

ALTER TABLE transformers
    ADD COLUMN IF NOT EXISTS model_3d_url VARCHAR(512) DEFAULT NULL
        COMMENT 'Path to generated GLB file from cad-service',
    ADD COLUMN IF NOT EXISTS model_thumbnail_url VARCHAR(512) DEFAULT NULL
        COMMENT 'Path to rendered PNG thumbnail',
    ADD COLUMN IF NOT EXISTS canonical_spec JSON DEFAULT NULL
        COMMENT 'Full canonical spec JSON from spec_extractor',
    ADD COLUMN IF NOT EXISTS dimensions_extracted JSON DEFAULT NULL
        COMMENT 'Physical dimensions extracted from drawing';

CREATE TABLE IF NOT EXISTS document_ingestions (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    document_id   VARCHAR(64) NOT NULL,
    transformer_id INT DEFAULT NULL,
    doc_type      ENUM('drawing', 'gtp', 'po', 'combined') NOT NULL,
    original_filename VARCHAR(255),
    total_pages   INT DEFAULT 0,
    drawing_pages INT DEFAULT 0,
    text_pages    INT DEFAULT 0,
    raw_text      LONGTEXT,
    extracted_tables JSON,
    classification_result JSON,
    spec_extracted JSON,
    created_by    INT DEFAULT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_document_id (document_id),
    INDEX idx_transformer_id (transformer_id),
    INDEX idx_created_by (created_by),
    FOREIGN KEY (transformer_id) REFERENCES transformers(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    ingestion_id    INT DEFAULT NULL,
    transformer_id  INT DEFAULT NULL,
    order_number    VARCHAR(100),
    quantity        INT DEFAULT 1,
    unit_price      DECIMAL(15, 2) DEFAULT NULL,
    total_value     DECIMAL(15, 2) DEFAULT NULL,
    gst_percent     DECIMAL(5, 2) DEFAULT 18.00,
    delivery_days   INT DEFAULT NULL,
    warranty_months INT DEFAULT 12,
    po_raw_json     JSON,
    bom_excel_path  VARCHAR(512) DEFAULT NULL,
    created_by      INT DEFAULT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_order_number (order_number),
    INDEX idx_transformer_id (transformer_id),
    FOREIGN KEY (transformer_id) REFERENCES transformers(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS boq_generations (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    transformer_id  INT DEFAULT NULL,
    quotation_id    INT DEFAULT NULL,
    source          ENUM('manual', 'auto_gtp', 'auto_drawing') DEFAULT 'manual',
    spec_snapshot   JSON,
    materials_json  JSON,
    generated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    generated_by    INT DEFAULT NULL,
    FOREIGN KEY (transformer_id) REFERENCES transformers(id) ON DELETE SET NULL
);
