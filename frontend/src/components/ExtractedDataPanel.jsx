export default function ExtractedDataPanel({ data }) {
  if (!data) return null;

  if (data.error) {
    return (
      <div className="panel panel--error">
        <h3>⚠️ Error</h3>
        <p>{data.error}</p>
      </div>
    );
  }

  const assembly = data.assembly || {};
  const info = data.drawing_info || {};
  const components = data.components || [];
  const windings = data.winding_details || [];
  const envelope = assembly.overall_envelope || {};

  return (
    <div className="panel">
      <h3 className="panel-title">Extracted Data</h3>

      {/* Drawing Info */}
      <section className="panel-section">
        <h4>Drawing Info</h4>
        <table className="panel-table">
          <tbody>
            {info.title && <Row label="Title" value={info.title} />}
            {info.company && <Row label="Company" value={info.company} />}
            {info.equipment_type && <Row label="Type" value={info.equipment_type} />}
            {info.voltage_rating && <Row label="Voltage" value={info.voltage_rating} />}
            {info.ratio && <Row label="Ratio" value={info.ratio} />}
            {info.accuracy_class && <Row label="Accuracy" value={info.accuracy_class} />}
            {info.burden && <Row label="Burden" value={info.burden} />}
            {info.drawing_number && <Row label="DRG No." value={info.drawing_number} />}
          </tbody>
        </table>
      </section>

      {/* Overall Dimensions */}
      {(envelope.total_height || envelope.total_width) && (
        <section className="panel-section">
          <h4>Overall Dimensions</h4>
          <div className="panel-dims">
            {envelope.total_height > 0 && <Dim label="H" value={envelope.total_height} />}
            {envelope.total_width > 0 && <Dim label="W" value={envelope.total_width} />}
            {envelope.total_depth > 0 && <Dim label="D" value={envelope.total_depth} />}
          </div>
        </section>
      )}

      {/* Components */}
      {components.length > 0 && (
        <section className="panel-section">
          <h4>Components ({components.length})</h4>
          <div className="panel-components">
            {components.map((c, i) => (
              <div key={i} className="panel-component">
                <span className="panel-component-name">{c.name}</span>
                <span className="panel-component-feat">{c.feature_type}</span>
                {c.quantity > 1 && <span className="panel-component-qty">×{c.quantity}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Windings */}
      {windings.length > 0 && (
        <section className="panel-section">
          <h4>Winding Details</h4>
          <table className="panel-table">
            <tbody>
              {windings.map((w, i) => (
                <Row key={i} label={w.type} value={`${w.wire_spec} — ${w.turns}`} />
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <tr>
      <td className="panel-label">{label}</td>
      <td className="panel-value">{value}</td>
    </tr>
  );
}

function Dim({ label, value }) {
  return (
    <div className="panel-dim">
      <span className="panel-dim-label">{label}</span>
      <span className="panel-dim-value">{value}</span>
      <span className="panel-dim-unit">mm</span>
    </div>
  );
}
