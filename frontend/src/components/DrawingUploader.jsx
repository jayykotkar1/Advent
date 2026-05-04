import { useCallback, useState } from 'react';

export default function DrawingUploader({ onResult, onLoading }) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');

  const handleUpload = useCallback(async (file) => {
    if (!file) return;

    setFileName(file.name);
    onLoading(true);

    const formData = new FormData();
    formData.append('drawing', file);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || result.error || 'Extraction failed');
      }

      onResult(result.data || result);
    } catch (err) {
      console.error('Upload failed:', err);
      onResult({ error: err.message });
    } finally {
      onLoading(false);
    }
  }, [onResult, onLoading]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  }, [handleUpload]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragActive(false);
  }, []);

  const handleFileInput = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
  }, [handleUpload]);

  return (
    <div
      className={`uploader ${dragActive ? 'uploader--active' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="uploader-icon">📄</div>
      <h3>Upload Engineering Drawing</h3>
      <p>Drag & drop or click to browse</p>
      <p className="uploader-formats">JPEG, PNG, TIFF, BMP, PDF</p>

      <input
        id="file-upload"
        type="file"
        accept=".jpg,.jpeg,.png,.tiff,.tif,.bmp,.pdf"
        onChange={handleFileInput}
        hidden
      />
      <label htmlFor="file-upload" className="uploader-btn">
        Choose File
      </label>

      {fileName && <p className="uploader-filename">{fileName}</p>}
    </div>
  );
}
