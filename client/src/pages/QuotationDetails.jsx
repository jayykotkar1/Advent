import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { quotationAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';

const QuotationDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [quotation, setQuotation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuotation();
  }, [id]);

  const fetchQuotation = async () => {
    console.log('Fetching quotation with ID:', id);
    setLoading(true);
    try {
      const response = await quotationAPI.getQuotation(id);
      console.log('Quotation response:', response.data);
      setQuotation(response.data.data);
      console.log('Quotation set:', response.data.data);
    } catch (error) {
      console.error('Error fetching quotation:', error);
      const message = error.response?.data?.message || 'Failed to load quotation';
      toast.error(message);
      if (error.response?.status === 404 || error.response?.status === 403) {
        setTimeout(() => navigate('/history'), 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!quotation) {
      toast.error('No quotation data available');
      return;
    }

    if (!quotation.quotation_number) {
      toast.error('Invalid quotation data: missing quotation number');
      console.error('Quotation data:', quotation);
      return;
    }

    try {
      const doc = new jsPDF();
      let yPos = 20;

    // Header
    doc.setFontSize(20);
    doc.setTextColor(37, 99, 235);
    doc.text('TRANSFORMER QUOTATION', 105, yPos, { align: 'center' });
    yPos += 10;

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Quotation Number: ${quotation.quotation_number}`, 105, yPos, { align: 'center' });
    yPos += 5;
    doc.text(`Date: ${new Date(quotation.created_at).toLocaleDateString()}`, 105, yPos, { align: 'center' });
    yPos += 15;

    // Customer Information
    if (quotation.customer_name || quotation.customer_email) {
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text('Customer Information', 14, yPos);
      yPos += 7;

      doc.setFontSize(10);
      if (quotation.customer_name) {
        doc.text(`Name: ${quotation.customer_name}`, 14, yPos);
        yPos += 5;
      }
      if (quotation.customer_email) {
        doc.text(`Email: ${quotation.customer_email}`, 14, yPos);
        yPos += 5;
      }
      yPos += 5;
    }

    // Transformer Specifications
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('Transformer Specifications', 14, yPos);
    yPos += 7;

    const specData = [];
    const transformerType = quotation.transformer_type || 'POWER';
    
    specData.push(['Type', transformerType]);
    
    if (transformerType === 'POWER') {
      specData.push(['Rating', `${quotation.transformer_rating || 'N/A'} kVA`]);
      specData.push(['Primary Voltage', `${quotation.primary_voltage || 'N/A'} V`]);
      specData.push(['Secondary Voltage', `${quotation.secondary_voltage || 'N/A'} V`]);
      specData.push(['Phase', quotation.phase === '1' ? 'Single Phase' : 'Three Phase']);
      specData.push(['Frequency', `${quotation.frequency || 50} Hz`]);
      specData.push(['Core Type', quotation.core_type || 'CRGO']);
      if (quotation.winding_type) specData.push(['Winding Type', quotation.winding_type]);
    } else if (transformerType === 'CT') {
      specData.push(['Voltage Class', `${quotation.voltage_class_kv || 'N/A'} kV`]);
      specData.push(['Cooling Type', quotation.cooling_type || 'N/A']);
      specData.push(['Installation', quotation.installation_type || 'N/A']);
      specData.push(['Phase', quotation.phase === '1' ? 'Single Phase' : 'Three Phase']);
      specData.push(['Frequency', `${quotation.frequency || 50} Hz`]);
      specData.push(['Core Type', quotation.core_type || 'CRGO']);
      
      // CT Ratios
      if (quotation.ct_ratios) {
        try {
          const ratios = Array.isArray(quotation.ct_ratios) 
            ? quotation.ct_ratios 
            : (typeof quotation.ct_ratios === 'string' ? JSON.parse(quotation.ct_ratios) : []);
          if (Array.isArray(ratios) && ratios.length > 0) {
            const ratioStr = ratios.map(r => 
              `${r.primaryCurrent || r.primary_current}A/${r.secondaryCurrent || r.secondary_current}A`
            ).join(', ');
            specData.push(['CT Ratios', ratioStr]);
          }
        } catch (e) {
          console.error('Error parsing CT ratios:', e);
        }
      }
      
      // Burden
      if (quotation.burden) {
        try {
          const burden = typeof quotation.burden === 'object' 
            ? quotation.burden 
            : (typeof quotation.burden === 'string' ? JSON.parse(quotation.burden) : {});
          specData.push(['Metering Burden', `${burden.metering || burden.metering_va || 'N/A'} VA`]);
          specData.push(['Protection Burden', `${burden.protection || burden.protection_va || 'N/A'} VA`]);
        } catch (e) {
          console.error('Error parsing burden:', e);
        }
      }
      
      // Accuracy Class
      if (quotation.accuracy_class) {
        try {
          const accuracy = typeof quotation.accuracy_class === 'object' 
            ? quotation.accuracy_class 
            : (typeof quotation.accuracy_class === 'string' ? JSON.parse(quotation.accuracy_class) : {});
          specData.push(['Metering Accuracy', accuracy.metering || 'N/A']);
          specData.push(['Protection Accuracy', accuracy.protection || 'N/A']);
        } catch (e) {
          console.error('Error parsing accuracy class:', e);
        }
      }
    } else if (transformerType === 'PT') {
      specData.push(['Primary Voltage', `${quotation.primary_voltage || 'N/A'} V`]);
      specData.push(['Secondary Voltage', `${quotation.secondary_voltage || 'N/A'} V`]);
      specData.push(['Voltage Ratio', quotation.voltage_ratio || 'N/A']);
      specData.push(['Burden', `${quotation.burden_va || 'N/A'} VA`]);
      specData.push(['Accuracy Class', quotation.accuracy_class_pt || 'N/A']);
      specData.push(['Cooling Type', quotation.cooling_type || 'N/A']);
      specData.push(['Phase', quotation.phase === '1' ? 'Single Phase' : 'Three Phase']);
      specData.push(['Frequency', `${quotation.frequency || 50} Hz`]);
      specData.push(['Core Type', quotation.core_type || 'CRGO']);
    }

    doc.autoTable({
      startY: yPos,
      head: [['Parameter', 'Value']],
      body: specData,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // Materials
    if (quotation.materials && quotation.materials.length > 0) {
      doc.setFontSize(12);
      doc.text('Bill of Materials', 14, yPos);
      yPos += 7;

      const materialData = quotation.materials.map(m => [
        m.material_name,
        m.category,
        parseFloat(m.quantity).toFixed(4),
        m.unit,
        `₹${parseFloat(m.unit_price).toFixed(2)}`,
        `₹${parseFloat(m.total_price).toFixed(2)}`
      ]);

      doc.autoTable({
        startY: yPos,
        head: [['Material', 'Category', 'Quantity', 'Unit', 'Unit Price', 'Total']],
        body: materialData,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235] },
        styles: { fontSize: 8 },
        columnStyles: {
          2: { halign: 'right' },
          4: { halign: 'right' },
          5: { halign: 'right' }
        }
      });

      yPos = doc.lastAutoTable.finalY + 10;
    }

    // Cost Summary
    doc.setFontSize(12);
    doc.text('Cost Summary', 14, yPos);
    yPos += 7;

    const costData = [
      ['Material Subtotal', `₹${parseFloat(quotation.material_subtotal || 0).toFixed(2)}`],
      ['Electricity Charges', `₹${parseFloat(quotation.electricity_charges || 0).toFixed(2)}`],
      ['Paint Charges', `₹${parseFloat(quotation.paint_charges || 0).toFixed(2)}`],
      ['Labour Charges', `₹${parseFloat(quotation.labour_charges || 0).toFixed(2)}`],
      ['Overheads', `₹${parseFloat(quotation.overheads || 0).toFixed(2)}`],
      ['Margin (' + (quotation.margin_percent || 0) + '%)', `₹${parseFloat(quotation.margin_amount || 0).toFixed(2)}`],
      ['Total Amount', `₹${parseFloat(quotation.total_amount || 0).toFixed(2)}`]
    ];

    doc.autoTable({
      startY: yPos,
      head: [['Item', 'Amount']],
      body: costData,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 },
      columnStyles: {
        1: { halign: 'right', fontStyle: 'bold' }
      }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // Notes
    if (quotation.notes) {
      if (yPos > 250) {
        doc.addPage();
        yPos = 20;
      }
      doc.setFontSize(12);
      doc.text('Notes', 14, yPos);
      yPos += 7;
      doc.setFontSize(9);
      const splitNotes = doc.splitTextToSize(quotation.notes, 180);
      doc.text(splitNotes, 14, yPos);
    }

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Page ${i} of ${pageCount}`,
        105,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    }

    // Save
    doc.save(`Quotation_${quotation.quotation_number}.pdf`);
    toast.success('PDF downloaded successfully!');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please check console for details.');
    }
  };

  const downloadCSV = () => {
    if (!quotation || !quotation.materials) return;

    let csv = 'Material Name,Category,Quantity,Unit,Unit Price,Total Price\n';
    
    quotation.materials.forEach(m => {
      csv += `"${m.material_name}","${m.category}",${m.quantity},"${m.unit}",${m.unit_price},${m.total_price}\n`;
    });

    csv += '\n';
    csv += 'Cost Summary\n';
    csv += `Material Subtotal,${quotation.material_subtotal || 0}\n`;
    csv += `Electricity Charges,${quotation.electricity_charges || 0}\n`;
    csv += `Paint Charges,${quotation.paint_charges || 0}\n`;
    csv += `Labour Charges,${quotation.labour_charges || 0}\n`;
    csv += `Overheads,${quotation.overheads || 0}\n`;
    csv += `Margin (${quotation.margin_percent || 0}%),${quotation.margin_amount || 0}\n`;
    csv += `Total Amount,${quotation.total_amount || 0}\n`;

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Quotation_${quotation.quotation_number}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('CSV downloaded successfully!');
  };

  if (loading) {
    return <Loading />;
  }

  if (!quotation) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Quotation Not Found</h2>
        <Link to="/history" className="btn btn-primary">
          Back to History
        </Link>
      </div>
    );
  }

  const transformerType = quotation.transformer_type || 'POWER';

  // Group materials by category
  const groupedMaterials = {};
  if (quotation.materials) {
    quotation.materials.forEach(material => {
      if (!groupedMaterials[material.category]) {
        groupedMaterials[material.category] = [];
      }
      groupedMaterials[material.category].push(material);
    });
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Quotation Details</h1>
          <p className="text-gray-600 mt-1">{quotation.quotation_number}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={downloadPDF} className="btn btn-primary text-sm">
            📄 Download PDF
          </button>
          <button onClick={downloadCSV} className="btn btn-secondary text-sm">
            📊 Download CSV
          </button>
          <button
            onClick={() => navigate('/3d-models')}
            className="btn bg-purple-600 hover:bg-purple-700 text-white text-sm"
          >
            🔮 3D View
          </button>
          <Link to="/history" className="btn btn-secondary text-sm">
            ← Back
          </Link>
        </div>
      </div>

      {/* Status and Info Card */}
      <div className="card mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div>
              <span className="text-sm text-gray-600">Status</span>
              <div className="mt-1">
                <span className={`badge ${
                  quotation.status === 'draft' ? 'bg-gray-500' :
                  quotation.status === 'sent' ? 'bg-blue-500' :
                  quotation.status === 'approved' ? 'bg-green-500' :
                  'bg-red-500'
                } text-white`}>
                  {quotation.status?.toUpperCase()}
                </span>
              </div>
            </div>
            <div>
              <span className="text-sm text-gray-600">Transformer Type</span>
              <div className="mt-1">
                <span className={`badge ${
                  transformerType === 'POWER' ? 'bg-yellow-500' :
                  transformerType === 'CT' ? 'badge-ct' :
                  'badge-pt'
                } text-white`}>
                  {transformerType === 'CT' ? '🔄' : transformerType === 'PT' ? '📊' : '⚡'} {transformerType}
                </span>
              </div>
            </div>
            <div>
              <span className="text-sm text-gray-600">Created</span>
              <div className="mt-1 font-medium">{new Date(quotation.created_at).toLocaleDateString()}</div>
            </div>
            <div>
              <span className="text-sm text-gray-600">Total Amount</span>
              <div className="mt-1 text-xl font-bold text-primary-600">
                ₹{parseFloat(quotation.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Information */}
      {(quotation.customer_name || quotation.customer_email) && (
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Customer Information</h2>
          <div className="grid grid-cols-2 gap-4">
            {quotation.customer_name && (
              <div>
                <span className="text-sm text-gray-600">Name</span>
                <div className="font-medium">{quotation.customer_name}</div>
              </div>
            )}
            {quotation.customer_email && (
              <div>
                <span className="text-sm text-gray-600">Email</span>
                <div className="font-medium">{quotation.customer_email}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transformer Specifications */}
      <div className="card mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Transformer Specifications</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {transformerType === 'POWER' && (
            <>
              <div>
                <span className="text-sm text-gray-600">Rating</span>
                <div className="font-medium">{quotation.transformer_rating || 'N/A'} kVA</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Primary Voltage</span>
                <div className="font-medium">{quotation.primary_voltage || 'N/A'} V</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Secondary Voltage</span>
                <div className="font-medium">{quotation.secondary_voltage || 'N/A'} V</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Phase</span>
                <div className="font-medium">{quotation.phase === '1' ? 'Single Phase' : 'Three Phase'}</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Frequency</span>
                <div className="font-medium">{quotation.frequency || 50} Hz</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Core Type</span>
                <div className="font-medium">{quotation.core_type || 'CRGO'}</div>
              </div>
              {quotation.winding_type && (
                <div className="md:col-span-3">
                  <span className="text-sm text-gray-600">Winding Type</span>
                  <div className="font-medium">{quotation.winding_type}</div>
                </div>
              )}
            </>
          )}
          
          {transformerType === 'CT' && (
            <>
              <div>
                <span className="text-sm text-gray-600">Voltage Class</span>
                <div className="font-medium">{quotation.voltage_class_kv || 'N/A'} kV</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Cooling Type</span>
                <div className="font-medium">{quotation.cooling_type || 'N/A'}</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Installation</span>
                <div className="font-medium">{quotation.installation_type || 'N/A'}</div>
              </div>
              <div className="md:col-span-3">
                <span className="text-sm text-gray-600">CT Ratios</span>
                <div className="font-medium">
                  {quotation.ct_ratios && (() => {
                    try {
                      const ratios = typeof quotation.ct_ratios === 'string' 
                        ? JSON.parse(quotation.ct_ratios) 
                        : quotation.ct_ratios;
                      return Array.isArray(ratios) 
                        ? ratios.map((r, i) => (
                            <span key={i} className="inline-block bg-gray-100 px-2 py-1 rounded mr-2">
                              {r.primaryCurrent || r.primary_current}A → {r.secondaryCurrent || r.secondary_current}A
                            </span>
                          ))
                        : 'N/A';
                    } catch (e) {
                      return 'N/A';
                    }
                  })()}
                </div>
              </div>
              {quotation.burden && (
                <>
                  <div>
                    <span className="text-sm text-gray-600">Metering Burden</span>
                    <div className="font-medium">
                      {(() => {
                        try {
                          const burden = typeof quotation.burden === 'string' 
                            ? JSON.parse(quotation.burden) 
                            : quotation.burden;
                          return `${burden.metering || burden.metering_va || 'N/A'} VA`;
                        } catch (e) {
                          return 'N/A';
                        }
                      })()}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Protection Burden</span>
                    <div className="font-medium">
                      {(() => {
                        try {
                          const burden = typeof quotation.burden === 'string' 
                            ? JSON.parse(quotation.burden) 
                            : quotation.burden;
                          return `${burden.protection || burden.protection_va || 'N/A'} VA`;
                        } catch (e) {
                          return 'N/A';
                        }
                      })()}
                    </div>
                  </div>
                </>
              )}
              {quotation.accuracy_class && (
                <>
                  <div>
                    <span className="text-sm text-gray-600">Metering Accuracy</span>
                    <div className="font-medium">
                      {(() => {
                        try {
                          const accuracy = typeof quotation.accuracy_class === 'string' 
                            ? JSON.parse(quotation.accuracy_class) 
                            : quotation.accuracy_class;
                          return accuracy.metering || 'N/A';
                        } catch (e) {
                          return 'N/A';
                        }
                      })()}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Protection Accuracy</span>
                    <div className="font-medium">
                      {(() => {
                        try {
                          const accuracy = typeof quotation.accuracy_class === 'string' 
                            ? JSON.parse(quotation.accuracy_class) 
                            : quotation.accuracy_class;
                          return accuracy.protection || 'N/A';
                        } catch (e) {
                          return 'N/A';
                        }
                      })()}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
          
          {transformerType === 'PT' && (
            <>
              <div>
                <span className="text-sm text-gray-600">Primary Voltage</span>
                <div className="font-medium">{quotation.primary_voltage || 'N/A'} V</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Secondary Voltage</span>
                <div className="font-medium">{quotation.secondary_voltage || 'N/A'} V</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Voltage Ratio</span>
                <div className="font-medium">{quotation.voltage_ratio || 'N/A'}</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Burden</span>
                <div className="font-medium">{quotation.burden_va || 'N/A'} VA</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Accuracy Class</span>
                <div className="font-medium">{quotation.accuracy_class_pt || 'N/A'}</div>
              </div>
              <div>
                <span className="text-sm text-gray-600">Cooling Type</span>
                <div className="font-medium">{quotation.cooling_type || 'N/A'}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3D Transformer Model Visualization */}
      <div className="card mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">🎨 3D Transformer Model</h2>
        <p className="text-sm text-gray-600 mb-4">Interactive 3D visualization - Use mouse to rotate and zoom</p>
        <div className="bg-gradient-to-b from-blue-50 to-white rounded-lg p-4" style={{ minHeight: '600px' }}>
          {(() => {
            try {
              const dimensionsData = transformerType === 'CT'
                ? (() => {
                    const ratios = typeof quotation.ct_ratios === 'string' 
                      ? JSON.parse(quotation.ct_ratios) 
                      : quotation.ct_ratios;
                    const firstRatio = Array.isArray(ratios) ? ratios[0] : null;
                    return {
                      primary_current: firstRatio?.primaryCurrent || firstRatio?.primary_current || 100,
                      secondary_current: firstRatio?.secondaryCurrent || firstRatio?.secondary_current || 5,
                    };
                  })()
                : transformerType === 'PT'
                ? {
                    primary_voltage: quotation.primary_voltage || 11000,
                    secondary_voltage: quotation.secondary_voltage || 110,
                  }
                : {
                    rating: quotation.transformer_rating || 100,
                    primary_voltage: quotation.primary_voltage || 11000,
                    secondary_voltage: quotation.secondary_voltage || 415,
                  };
              
              console.log('Rendering TransformerModel with:', { type: transformerType, dimensions: dimensionsData });
              
              return <TransformerModel type={transformerType} dimensions={dimensionsData} />;
            } catch (error) {
              console.error('Error rendering 3D model:', error);
              return (
                <div className="text-center py-12">
                  <p className="text-red-600">Unable to load 3D visualization</p>
                  <p className="text-sm text-gray-500 mt-2">{error.message}</p>
                </div>
              );
            }
          })()}
        </div>
      </div>

      {/* Materials */}
      {quotation.materials && quotation.materials.length > 0 && (
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Bill of Materials</h2>
          
          {Object.entries(groupedMaterials).map(([category, materials]) => (
            <div key={category} className="mb-6">
              <h3 className="text-lg font-medium text-gray-700 mb-3 border-b pb-2">
                {category} <span className="text-sm text-gray-500">({materials.length} items)</span>
              </h3>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Material Name</th>
                      <th className="text-right">Quantity</th>
                      <th>Unit</th>
                      <th className="text-right">Unit Price</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map((material, idx) => (
                      <tr key={idx}>
                        <td>{material.material_name}</td>
                        <td className="text-right font-mono">{parseFloat(material.quantity).toFixed(4)}</td>
                        <td>{material.unit}</td>
                        <td className="text-right">₹{parseFloat(material.unit_price).toFixed(2)}</td>
                        <td className="text-right font-medium">₹{parseFloat(material.total_price).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cost Summary */}
      <div className="card mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Cost Summary</h2>
        <div className="space-y-3">
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Material Subtotal</span>
            <span className="font-medium">₹{parseFloat(quotation.material_subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Electricity Charges</span>
            <span className="font-medium">₹{parseFloat(quotation.electricity_charges || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Paint Charges</span>
            <span className="font-medium">₹{parseFloat(quotation.paint_charges || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Labour Charges</span>
            <span className="font-medium">₹{parseFloat(quotation.labour_charges || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-600">Overheads</span>
            <span className="font-medium">₹{parseFloat(quotation.overheads || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-2 border-t">
            <span className="text-gray-600">Margin ({quotation.margin_percent || 0}%)</span>
            <span className="font-medium">₹{parseFloat(quotation.margin_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between py-3 border-t-2 border-gray-300">
            <span className="text-lg font-semibold">Total Amount</span>
            <span className="text-2xl font-bold text-primary-600">
              ₹{parseFloat(quotation.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {quotation.notes && (
        <div className="card mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Notes</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{quotation.notes}</p>
        </div>
      )}

      {/* History */}
      {quotation.history && quotation.history.length > 0 && (
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Activity History</h2>
          <div className="space-y-3">
            {quotation.history.map((h, idx) => (
              <div key={idx} className="flex items-start space-x-3 pb-3 border-b last:border-0">
                <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-primary-600"></div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <span className="font-medium capitalize">{h.action}</span>
                    <span className="text-sm text-gray-500">{new Date(h.performed_at).toLocaleString()}</span>
                  </div>
                  {h.changes && (
                    <p className="text-sm text-gray-600 mt-1">
                      {typeof h.changes === 'string' ? h.changes : JSON.stringify(h.changes)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuotationDetails;
