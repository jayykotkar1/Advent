import { useState } from 'react';
import DrawingUploader from './components/DrawingUploader';
import ModelViewer from './components/ModelViewer';
import ExtractedDataPanel from './components/ExtractedDataPanel';
import './App.css';

function App() {
  const [cadData, setCadData] = useState(null);
  const [modelUrl, setModelUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleResult = (data) => {
    setCadData(data);

    if (data?.model_url && !data.error) {
      setModelUrl(data.model_url);
    } else {
      setModelUrl(null);
    }
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <span className="header-logo">⚡</span>
          <h1>Advent Engineer</h1>
        </div>
        <p className="header-subtitle">Engineering Drawing → 3D Model</p>
      </header>

      {/* Main Content */}
      <main className="main">
        {/* Left Sidebar: Upload + Data */}
        <aside className="sidebar">
          <DrawingUploader onResult={handleResult} onLoading={setLoading} />

          {loading && (
            <div className="loading-bar">
              <div className="loading-bar-fill" />
              <p>Processing drawing...</p>
            </div>
          )}

          <ExtractedDataPanel data={cadData} />
        </aside>

        {/* Center: 3D Viewer */}
        <section className="viewer">
          <ModelViewer modelUrl={modelUrl} cadData={cadData} />
        </section>
      </main>
    </div>
  );
}

export default App;
