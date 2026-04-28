const { query, insert } = require('../config/database');

const DocumentIngestion = {
  create: async (data) => {
    const sql = `
      INSERT INTO document_ingestions
      (document_id, transformer_id, doc_type, original_filename,
       total_pages, drawing_pages, text_pages, raw_text,
       extracted_tables, classification_result, spec_extracted, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    return insert(sql, [
      data.document_id, data.transformer_id || null, data.doc_type,
      data.original_filename, data.total_pages || 0,
      data.drawing_pages || 0, data.text_pages || 0,
      data.raw_text || null,
      JSON.stringify(data.extracted_tables || []),
      JSON.stringify(data.classification_result || null),
      JSON.stringify(data.spec_extracted || null),
      data.created_by || null,
    ]);
  },
  findByTransformer: async (transformerId) => query('SELECT * FROM document_ingestions WHERE transformer_id = ? ORDER BY created_at DESC', [transformerId]),
};

module.exports = DocumentIngestion;
