import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { transformerAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';

const ResultPage = () => {
  const { id } = useParams();
  const [transformer, setTransformer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTransformer = async () => {
      try {
        console.log('Fetching transformer with ID:', id);
        const response = await transformerAPI.getById(id);
        console.log('Transformer response:', response.data);
        setTransformer(response.data.data);
        setError(null);
      } catch (error) {
        console.error('Error fetching transformer:', error);
        const message = error.response?.data?.message || 'Failed to load transformer';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchTransformer();
    } else {
      setError('No transformer ID provided');
      setLoading(false);
    }
  }, [id]);

  const generatePDF = () => {
    const doc = new jsPDF();
    const t = transformer;

    // Header
    doc.setFontSize(20);
    doc.setTextColor(37, 99, 235);
    doc.text(`${t.type} Design Specification`, 105, 20, { align: 'center' });

    // Subtitle
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on ${new Date().toLocaleString()}`, 105, 28, { align: 'center' });

    // Input Parameters Section
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Input Parameters', 14, 45);

    const inputParams = t.type === 'CT'
      ? [
          ['Primary Current', `${t.input_parameters.primary_current} A`],
          ['Secondary Current', `${t.input_parameters.secondary_current} A`],
          ['Burden', `${t.input_parameters.burden} VA`],
          ['Accuracy Class', t.input_parameters.accuracy_class],
          ['Frequency', `${t.input_parameters.frequency} Hz`],
          ['Core Material', ['Silicon Steel', 'Amorphous', 'Nanocrystalline'][t.input_parameters.core_material]],
        ]
      : [
          ['Primary Voltage', `${t.input_parameters.primary_voltage} V`],
          ['Secondary Voltage', `${t.input_parameters.secondary_voltage} V`],
          ['Burden', `${t.input_parameters.burden} VA`],
          ['Accuracy Class', t.input_parameters.accuracy_class],
          ['Frequency', `${t.input_parameters.frequency} Hz`],
          ['Insulation Type', ['Oil', 'Epoxy', 'SF6', 'Air'][t.input_parameters.insulation_type]],
        ];

    doc.autoTable({
      startY: 50,
      head: [['Parameter', 'Value']],
      body: inputParams,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] },
    });

    // Calculated Parameters Section
    const currentY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Calculated Parameters', 14, currentY);

    const calcParams = t.type === 'CT'
      ? [
          ['Current Ratio', `${t.calculated_parameters.current_ratio}:1`],
          ['Rated VA', `${t.calculated_parameters.rated_va} VA`],
          ['Core Losses', `${t.calculated_parameters.core_losses_w} W`],
          ['Copper Losses', `${t.calculated_parameters.copper_losses_w} W`],
          ['Total Losses', `${t.calculated_parameters.total_losses_w} W`],
          ['Efficiency', `${t.calculated_parameters.efficiency_percent}%`],
        ]
      : [
          ['Voltage Ratio', `${t.calculated_parameters.voltage_ratio}:1`],
          ['Rated VA', `${t.calculated_parameters.rated_va} VA`],
          ['Core Losses', `${t.calculated_parameters.core_losses_w} W`],
          ['Copper Losses', `${t.calculated_parameters.copper_losses_w} W`],
          ['Total Losses', `${t.calculated_parameters.total_losses_w} W`],
          ['Voltage Regulation', `${t.calculated_parameters.voltage_regulation_percent}%`],
        ];

    doc.autoTable({
      startY: currentY + 5,
      head: [['Parameter', 'Value']],
      body: calcParams,
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] },
    });

    // Predictions Section
    if (t.predictions && t.predictions.length > 0) {
      const pred = t.predictions[0];
      const predY = doc.lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.text('ML Predicted Errors', 14, predY);

      const predData = [
        ['Phase Error', `${pred.phase_error.toFixed(6)}°`],
        ['Ratio Error', `${pred.ratio_error.toFixed(6)}%`],
      ];

      doc.autoTable({
        startY: predY + 5,
        head: [['Error Type', 'Predicted Value']],
        body: predData,
        theme: 'striped',
        headStyles: { fillColor: [239, 68, 68] },
      });
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      'Generated by Instrument Transformer Calculator',
      105,
      280,
      { align: 'center' }
    );

    // Save PDF
    doc.save(`${t.type}_design_${id}.pdf`);
    toast.success('PDF downloaded successfully!');
  };

  if (loading) {
    return <Loading />;
  }

  if (error || !transformer) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            {error || 'Transformer Not Found'}
          </h2>
          <p className="text-gray-600 mb-6">
            {error 
              ? 'There was an error loading the transformer data. Please try again.'
              : 'The requested transformer could not be found.'}
          </p>
          <div className="flex gap-3 justify-center">
            <Link to="/dashboard" className="btn btn-primary">
              Back to Dashboard
            </Link>
            <Link to="/history" className="btn btn-secondary">
              View History
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const t = transformer;
  const prediction = t.predictions && t.predictions.length > 0 ? t.predictions[0] : null;

  console.log('Rendering transformer:', t);
  console.log('Transformer type:', t.type || t.transformer_type);
  console.log('Input parameters:', t.input_parameters);
  console.log('Calculated parameters:', t.calculated_parameters);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center space-x-3">
            <span className={`badge ${t.type === 'CT' ? 'badge-ct' : 'badge-pt'} text-sm`}>
              {t.type}
            </span>
            <h1 className="text-3xl font-bold text-gray-800">Calculation Results</h1>
          </div>
          <p className="text-gray-600 mt-1">
            Created on {new Date(t.created_at).toLocaleString()}
          </p>
        </div>
        <div className="flex space-x-3">
          <button onClick={generatePDF} className="btn btn-primary">
            📄 Download PDF
          </button>
          <Link to="/new-calculation" className="btn btn-secondary">
            + New Calculation
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Results Section */}
        <div className="space-y-6">
          {/* Input Parameters */}
          <div className="card">
            <h2 className="card-header">Input Parameters</h2>
            <div className="grid grid-cols-2 gap-4">
              {t.type === 'CT' ? (
                <>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.primary_current || 'N/A'}</div>
                    <div className="result-label">Primary Current (A)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.secondary_current || 'N/A'}</div>
                    <div className="result-label">Secondary Current (A)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.burden || 'N/A'}</div>
                    <div className="result-label">Burden (VA)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.accuracy_class || 'N/A'}</div>
                    <div className="result-label">Accuracy Class</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="result-item">
                    <div className="result-value">
                      {t.input_parameters?.primary_voltage?.toLocaleString() || 'N/A'}
                    </div>
                    <div className="result-label">Primary Voltage (V)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.secondary_voltage || 'N/A'}</div>
                    <div className="result-label">Secondary Voltage (V)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.burden || 'N/A'}</div>
                    <div className="result-label">Burden (VA)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.input_parameters?.accuracy_class || 'N/A'}</div>
                    <div className="result-label">Accuracy Class</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Calculated Parameters */}
          <div className="card">
            <h2 className="card-header">Calculated Parameters</h2>
            <div className="result-grid">
              {t.type === 'CT' ? (
                <>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.current_ratio || 'N/A'}:1</div>
                    <div className="result-label">Current Ratio</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.rated_va || 'N/A'}</div>
                    <div className="result-label">Rated VA</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.efficiency_percent || 'N/A'}%</div>
                    <div className="result-label">Efficiency</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.core_losses_w || 'N/A'}</div>
                    <div className="result-label">Core Losses (W)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.copper_losses_w || 'N/A'}</div>
                    <div className="result-label">Copper Losses (W)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.total_losses_w || 'N/A'}</div>
                    <div className="result-label">Total Losses (W)</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.voltage_ratio || 'N/A'}:1</div>
                    <div className="result-label">Voltage Ratio</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.rated_va || 'N/A'}</div>
                    <div className="result-label">Rated VA</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.voltage_regulation_percent || 'N/A'}%</div>
                    <div className="result-label">Voltage Regulation</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.core_losses_w || 'N/A'}</div>
                    <div className="result-label">Core Losses (W)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.copper_losses_w || 'N/A'}</div>
                    <div className="result-label">Copper Losses (W)</div>
                  </div>
                  <div className="result-item">
                    <div className="result-value">{t.calculated_parameters?.total_losses_w || 'N/A'}</div>
                    <div className="result-label">Total Losses (W)</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ML Predictions */}
          <div className="card">
            <h2 className="card-header">ML Predicted Errors</h2>
            {prediction ? (
              <div className="result-grid">
                <div className="result-item">
                  <div className="result-value text-red-500">
                    {prediction.phase_error.toFixed(6)}°
                  </div>
                  <div className="result-label">Phase Error</div>
                </div>
                <div className="result-item">
                  <div className="result-value text-red-500">
                    {prediction.ratio_error.toFixed(6)}%
                  </div>
                  <div className="result-label">Ratio Error</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500">
                Predictions not available
              </div>
            )}
          </div>
        </div>

        {/* 3D Model Section */}
        <div>
          <div className="card">
            <h2 className="card-header">3D Model</h2>
            <TransformerModel
              type={t.transformer_type || t.type}
              dimensions={
                (t.transformer_type === 'CT' || t.type === 'CT')
                  ? {
                      primary_current: t.input_parameters?.primary_current || t.primary_current || 600,
                      secondary_current: t.input_parameters?.secondary_current || t.secondary_current || 5,
                    }
                  : (t.transformer_type === 'PT' || t.type === 'PT')
                  ? {
                      primary_voltage: t.input_parameters?.primary_voltage || t.primary_voltage || 11000,
                      secondary_voltage: t.input_parameters?.secondary_voltage || t.secondary_voltage || 110,
                    }
                  : {
                      rating: t.input_parameters?.rating || t.transformer_rating || 100,
                      primary_voltage: t.input_parameters?.primary_voltage || t.primary_voltage || 11000,
                      secondary_voltage: t.input_parameters?.secondary_voltage || t.secondary_voltage || 415,
                    }
              }
            />
          </div>

          {/* Summary Card */}
          <div className="card mt-4">
            <h2 className="card-header">Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Type</span>
                <span className="font-medium">{t.type === 'CT' ? 'Current Transformer' : 'Potential Transformer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Rating</span>
                <span className="font-medium">{t.calculated_parameters?.rated_va || 'N/A'} VA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Ratio</span>
                <span className="font-medium">
                  {t.type === 'CT'
                    ? `${t.calculated_parameters?.current_ratio || 'N/A'}:1`
                    : `${t.calculated_parameters?.voltage_ratio || 'N/A'}:1`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total Losses</span>
                <span className="font-medium">{t.calculated_parameters?.total_losses_w || 'N/A'} W</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Back Link */}
      <div className="mt-8 text-center">
        <Link to="/history" className="text-primary-600 hover:text-primary-700">
          ← Back to History
        </Link>
      </div>
    </div>
  );
};

export default ResultPage;

