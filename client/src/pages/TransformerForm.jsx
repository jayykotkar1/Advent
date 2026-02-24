import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { transformerAPI } from '../services/api';
import { toast } from 'react-toastify';
import Loading from '../components/Loading';
import TransformerModel from '../components/TransformerModel';

const TransformerForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialType = searchParams.get('type') || 'POWER';

  const [transformerType, setTransformerType] = useState(initialType);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  // State for Power Transformer fields
  const [formData, setFormData] = useState({
    // Common fields
    frequency: '50',
    phase: '1',
    core_type: 'CRGO',
    
    // Power Transformer specific
    transformer_rating: '',
    primary_voltage: '',
    secondary_voltage: '',
    winding_type: 'Copper',
    
    // CT specific
    voltage_class_kv: '',
    cooling_type: 'Oil Cooled',
    installation_type: 'Outdoor',
    
    // PT specific (uses voltage fields)
    burden_va: '',
    accuracy_class_pt: '0.5',
  });

  // CT Ratios state (dynamic array for CT)
  const [ctRatios, setCtRatios] = useState([
    { primary_current: '', secondary_current: '5' }
  ]);

  // CT Burden state
  const [ctBurden, setCtBurden] = useState({
    metering_va: '',
    protection_va: ''
  });

  // CT Accuracy Class state
  const [ctAccuracyClass, setCtAccuracyClass] = useState({
    metering: '0.5',
    protection: '5P10'
  });

  // Phase options
  const phaseOptions = [
    { value: '1', label: 'Single Phase' },
    { value: '3', label: 'Three Phase' }
  ];

  // Core type options
  const coreTypeOptions = [
    { value: 'Nano', label: 'Nano' },
    { value: 'CRGO', label: 'CRGO' }
  ];

  // Frequency options
  const frequencyOptions = [
    { value: '50', label: '50 Hz' },
    { value: '60', label: '60 Hz' }
  ];

  // Cooling type options (for CT/PT)
  const coolingTypeOptions = [
    { value: 'Oil Cooled', label: 'Oil Cooled' },
    { value: 'Dry', label: 'Dry' },
    { value: 'SF6', label: 'SF6' },
    { value: 'Air', label: 'Air' }
  ];

  // Installation type options (for CT)
  const installationTypeOptions = [
    { value: 'Indoor', label: 'Indoor' },
    { value: 'Outdoor', label: 'Outdoor' }
  ];

  // CT metering accuracy classes
  const ctMeteringClasses = [
    { value: '0.1', label: '0.1' },
    { value: '0.2', label: '0.2' },
    { value: '0.5', label: '0.5' },
    { value: '1.0', label: '1.0' }
  ];

  // CT protection accuracy classes
  const ctProtectionClasses = [
    { value: '5P10', label: '5P10' },
    { value: '5P20', label: '5P20' },
    { value: '10P10', label: '10P10' },
    { value: '10P20', label: '10P20' }
  ];

  // PT accuracy classes
  const ptAccuracyClasses = [
    { value: '0.1', label: '0.1' },
    { value: '0.2', label: '0.2' },
    { value: '0.5', label: '0.5' },
    { value: '1.0', label: '1.0' },
    { value: '3.0', label: '3.0' }
  ];

  useEffect(() => {
    setTransformerType(initialType);
  }, [initialType]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Handle CT ratio input changes
  const handleCtRatioChange = (index, field, value) => {
    const newRatios = [...ctRatios];
    newRatios[index][field] = value;
    setCtRatios(newRatios);
  };

  // Add new CT ratio input
  const addCtRatio = () => {
    setCtRatios([...ctRatios, { primary_current: '', secondary_current: '5' }]);
  };

  // Remove CT ratio input
  const removeCtRatio = (index) => {
    if (ctRatios.length > 1) {
      const newRatios = ctRatios.filter((_, i) => i !== index);
      setCtRatios(newRatios);
    }
  };

  // Handle CT burden changes
  const handleCtBurdenChange = (field, value) => {
    setCtBurden({
      ...ctBurden,
      [field]: value
    });
  };

  // Handle CT accuracy class changes
  const handleCtAccuracyChange = (field, value) => {
    setCtAccuracyClass({
      ...ctAccuracyClass,
      [field]: value
    });
  };

  // Validate form based on transformer type
  const validateForm = () => {
    if (transformerType === 'POWER') {
      if (!formData.transformer_rating || !formData.primary_voltage || !formData.secondary_voltage) {
        toast.error('Please fill all required fields for Power Transformer');
        return false;
      }
    } else if (transformerType === 'CT') {
      if (!formData.voltage_class_kv) {
        toast.error('Please enter Voltage Class for CT');
        return false;
      }
      // Validate at least one CT ratio
      if (ctRatios.length === 0 || !ctRatios[0].primary_current || !ctRatios[0].secondary_current) {
        toast.error('Please add at least one CT ratio');
        return false;
      }
      // Validate burden
      if (!ctBurden.metering_va || !ctBurden.protection_va) {
        toast.error('Please fill both Metering and Protection Burden for CT');
        return false;
      }
    } else if (transformerType === 'PT') {
      if (!formData.primary_voltage || !formData.secondary_voltage || !formData.burden_va) {
        toast.error('Please fill all required fields for PT');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('Current transformer type:', transformerType);
    console.log('Form data:', formData);
    
    // Validate form
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      // Build payload based on transformer type
      let payload = {
        transformer_type: transformerType,
        frequency_hz: parseInt(formData.frequency),
        phase: formData.phase === '1' ? 'Single Phase' : 'Three Phase',
        core_type: formData.core_type,
      };
      
      console.log('Initial payload:', payload);

      if (transformerType === 'POWER') {
        // Power Transformer payload
        payload = {
          ...payload,
          transformer_rating: parseFloat(formData.transformer_rating),
          primary_voltage: parseFloat(formData.primary_voltage),
          secondary_voltage: parseFloat(formData.secondary_voltage),
          winding_type: formData.winding_type,
        };
      } else if (transformerType === 'CT') {
        // Current Transformer (CT) payload - NO kVA!
        payload = {
          ...payload,
          voltage_class_kv: parseFloat(formData.voltage_class_kv),
          cooling_type: formData.cooling_type,
          installation_type: formData.installation_type,
          // CT-specific arrays/objects
          ct_ratios: ctRatios.map(ratio => ({
            primary_current: parseFloat(ratio.primary_current),
            secondary_current: parseFloat(ratio.secondary_current)
          })),
          burden: {
            metering_va: parseFloat(ctBurden.metering_va),
            protection_va: parseFloat(ctBurden.protection_va)
          },
          accuracy_class: {
            metering: ctAccuracyClass.metering,
            protection: ctAccuracyClass.protection
          }
        };
      } else if (transformerType === 'PT') {
        // Potential Transformer (PT) payload
        payload = {
          ...payload,
          primary_voltage: parseFloat(formData.primary_voltage),
          secondary_voltage: parseFloat(formData.secondary_voltage),
          voltage_ratio: parseFloat(formData.primary_voltage) / parseFloat(formData.secondary_voltage),
          burden_va: parseFloat(formData.burden_va),
          accuracy_class_pt: formData.accuracy_class_pt,
          cooling_type: formData.cooling_type,
        };
      }

      console.log('Final payload being sent:', payload);
      
      const response = await transformerAPI.calculate(payload);

      const { data } = response.data;
      setResult(data);
      toast.success('✅ Transformer specification saved successfully!');
      
      // Redirect to history page to see the saved transformer
      setTimeout(() => {
        navigate('/history');
      }, 1500);
      
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to save specification. Please try again.';
      toast.error(message);
      console.error('Submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              Transformer Specification Form
            </h1>
            <p className="text-gray-600 mt-2">
              Enter transformer parameters for Power Transformer, CT, or PT.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Transformer Specifications</h2>
          
          <form onSubmit={handleSubmit}>
            {/* ============================================ */}
            {/* TRANSFORMER TYPE DROPDOWN (TOP OF FORM)     */}
            {/* ============================================ */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <label className="form-label text-lg font-semibold text-blue-900">
                Transformer Type <span className="text-red-500">*</span>
              </label>
              <select
                value={transformerType}
                onChange={(e) => setTransformerType(e.target.value)}
                className="form-input mt-2 text-lg font-medium"
                required
              >
                <option value="POWER">Power Transformer</option>
                <option value="CT">Current Transformer (CT)</option>
                <option value="PT">Potential Transformer (PT)</option>
              </select>
              <p className="text-sm text-gray-600 mt-2">
                {transformerType === 'POWER' && '⚡ For voltage transformation and power distribution'}
                {transformerType === 'CT' && '🔄 For current measurement and protection circuits'}
                {transformerType === 'PT' && '📊 For voltage measurement and metering'}
              </p>
            </div>

            {/* ============================================ */}
            {/* CONDITIONAL FORM FIELDS BY TYPE             */}
            {/* ============================================ */}
            
            {/* POWER TRANSFORMER FIELDS */}
            {transformerType === 'POWER' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Transformer Rating (kVA) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="transformer_rating"
                      value={formData.transformer_rating}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 100"
                      required
                      min="1"
                      step="0.01"
                    />
                  </div>
                  <div>
                    <label className="form-label">Primary Voltage (V) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="primary_voltage"
                      value={formData.primary_voltage}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 11000"
                      required
                      min="100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Secondary Voltage (V) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="secondary_voltage"
                      value={formData.secondary_voltage}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 415"
                      required
                      min="10"
                    />
                  </div>
                  <div>
                    <label className="form-label">Frequency (Hz)</label>
                    <select
                      name="frequency"
                      value={formData.frequency}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {frequencyOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Phase</label>
                    <select
                      name="phase"
                      value={formData.phase}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {phaseOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Core Type</label>
                    <select
                      name="core_type"
                      value={formData.core_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {coreTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label">Winding Type</label>
                  <input
                    type="text"
                    name="winding_type"
                    value={formData.winding_type}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="e.g., Copper, Aluminum"
                  />
                </div>
              </div>
            )}

            {/* CURRENT TRANSFORMER (CT) FIELDS */}
            {transformerType === 'CT' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Voltage Class (kV) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="voltage_class_kv"
                      value={formData.voltage_class_kv}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 33"
                      required
                      min="0.1"
                      step="0.1"
                    />
                    <p className="text-xs text-gray-500 mt-1">e.g., 0.66, 11, 33, 132 kV</p>
                  </div>
                  <div>
                    <label className="form-label">Frequency (Hz)</label>
                    <select
                      name="frequency"
                      value={formData.frequency}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {frequencyOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Phase</label>
                    <select
                      name="phase"
                      value={formData.phase}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {phaseOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Core Type</label>
                    <select
                      name="core_type"
                      value={formData.core_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {coreTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Cooling Type</label>
                    <select
                      name="cooling_type"
                      value={formData.cooling_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {coolingTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Installation</label>
                    <select
                      name="installation_type"
                      value={formData.installation_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {installationTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* CT RATIOS - Dynamic inputs */}
                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center justify-between mb-3">
                    <label className="form-label text-base font-semibold">
                      CT Ratios <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={addCtRatio}
                      className="btn btn-sm bg-green-500 text-white px-3 py-1 text-sm rounded hover:bg-green-600"
                    >
                      + Add Ratio
                    </button>
                  </div>
                  
                  {ctRatios.map((ratio, index) => (
                    <div key={index} className="grid grid-cols-2 gap-4 mb-3 items-end">
                      <div>
                        <label className="form-label text-sm">Primary Current (A)</label>
                        <input
                          type="number"
                          value={ratio.primary_current}
                          onChange={(e) => handleCtRatioChange(index, 'primary_current', e.target.value)}
                          className="form-input"
                          placeholder="e.g., 600"
                          required
                          min="1"
                        />
                      </div>
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="form-label text-sm">Secondary Current (A)</label>
                          <input
                            type="number"
                            value={ratio.secondary_current}
                            onChange={(e) => handleCtRatioChange(index, 'secondary_current', e.target.value)}
                            className="form-input"
                            placeholder="e.g., 5"
                            required
                            min="0.1"
                            step="0.1"
                          />
                        </div>
                        {ctRatios.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCtRatio(index)}
                            className="btn bg-red-500 text-white px-3 rounded hover:bg-red-600 self-end"
                            title="Remove ratio"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      {ratio.primary_current && ratio.secondary_current && (
                        <p className="text-xs text-gray-600 col-span-2">
                          Ratio: {(parseFloat(ratio.primary_current) / parseFloat(ratio.secondary_current)).toFixed(2)}:1
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* CT BURDEN */}
                <div className="border-t pt-4 mt-4">
                  <label className="form-label text-base font-semibold mb-3 block">
                    Burden <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label text-sm">Metering Burden (VA)</label>
                      <input
                        type="number"
                        value={ctBurden.metering_va}
                        onChange={(e) => handleCtBurdenChange('metering_va', e.target.value)}
                        className="form-input"
                        placeholder="e.g., 30"
                        required
                        min="0.1"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="form-label text-sm">Protection Burden (VA)</label>
                      <input
                        type="number"
                        value={ctBurden.protection_va}
                        onChange={(e) => handleCtBurdenChange('protection_va', e.target.value)}
                        className="form-input"
                        placeholder="e.g., 30"
                        required
                        min="0.1"
                        step="0.1"
                      />
                    </div>
                  </div>
                </div>

                {/* CT ACCURACY CLASS */}
                <div className="border-t pt-4 mt-4">
                  <label className="form-label text-base font-semibold mb-3 block">
                    Accuracy Class <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="form-label text-sm">Metering Class</label>
                      <select
                        value={ctAccuracyClass.metering}
                        onChange={(e) => handleCtAccuracyChange('metering', e.target.value)}
                        className="form-input"
                        required
                      >
                        {ctMeteringClasses.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="form-label text-sm">Protection Class</label>
                      <select
                        value={ctAccuracyClass.protection}
                        onChange={(e) => handleCtAccuracyChange('protection', e.target.value)}
                        className="form-input"
                        required
                      >
                        {ctProtectionClasses.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* POTENTIAL TRANSFORMER (PT) FIELDS */}
            {transformerType === 'PT' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Primary Voltage (V) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="primary_voltage"
                      value={formData.primary_voltage}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 11000"
                      required
                      min="100"
                    />
                  </div>
                  <div>
                    <label className="form-label">Secondary Voltage (V) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="secondary_voltage"
                      value={formData.secondary_voltage}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 110"
                      required
                      min="10"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <p className="text-sm text-gray-600">
                    <strong>Voltage Ratio:</strong>{' '}
                    {formData.primary_voltage && formData.secondary_voltage
                      ? `${(parseFloat(formData.primary_voltage) / parseFloat(formData.secondary_voltage)).toFixed(2)}:1`
                      : 'Enter values to calculate'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Burden (VA) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      name="burden_va"
                      value={formData.burden_va}
                      onChange={handleInputChange}
                      className="form-input"
                      placeholder="e.g., 10"
                      required
                      min="0.5"
                      step="0.5"
                    />
                  </div>
                  <div>
                    <label className="form-label">Accuracy Class</label>
                    <select
                      name="accuracy_class_pt"
                      value={formData.accuracy_class_pt}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {ptAccuracyClasses.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Frequency (Hz)</label>
                    <select
                      name="frequency"
                      value={formData.frequency}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {frequencyOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Phase</label>
                    <select
                      name="phase"
                      value={formData.phase}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {phaseOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Core Type</label>
                    <select
                      name="core_type"
                      value={formData.core_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {coreTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Cooling Type</label>
                    <select
                      name="cooling_type"
                      value={formData.cooling_type}
                      onChange={handleInputChange}
                      className="form-input"
                      required
                    >
                      {coolingTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8">
              <button
                type="submit"
                className="btn w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <span className="spinner mr-2"></span>
                    Saving Specification...
                  </span>
                ) : (
                  `Save ${transformerType === 'POWER' ? 'Power Transformer' : transformerType} Specification`
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Info/Preview Section */}
        <div>
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              {transformerType === 'POWER' && '⚡ Power Transformer Info'}
              {transformerType === 'CT' && '🔄 Current Transformer (CT) Info'}
              {transformerType === 'PT' && '📊 Potential Transformer (PT) Info'}
            </h2>
            
            {transformerType === 'POWER' && (
              <div className="space-y-3 text-sm text-gray-600">
                <p><strong>Purpose:</strong> Converts voltage levels for power transmission and distribution</p>
                <p><strong>Key Parameters:</strong></p>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>Transformer Rating (kVA)</li>
                  <li>Primary & Secondary Voltage</li>
                  <li>Frequency & Phase</li>
                  <li>Core Type & Winding</li>
                </ul>
              </div>
            )}

            {transformerType === 'CT' && (
              <div className="space-y-3 text-sm text-gray-600">
                <p><strong>Purpose:</strong> Steps down high currents for measurement and protection</p>
                <p><strong>Important Notes:</strong></p>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>CT secondary should NEVER be open-circuited</li>
                  <li>Multiple ratios can be specified</li>
                  <li>Burden is the load on CT secondary</li>
                  <li>Accuracy class determines measurement precision</li>
                </ul>
                <p className="mt-3"><strong>Example 33kV CT Ratios:</strong></p>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>600/5A (Primary 600A, Secondary 5A)</li>
                  <li>300/5A</li>
                  <li>150/5A</li>
                </ul>
              </div>
            )}

            {transformerType === 'PT' && (
              <div className="space-y-3 text-sm text-gray-600">
                <p><strong>Purpose:</strong> Steps down high voltages for measurement and metering</p>
                <p><strong>Key Parameters:</strong></p>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>Primary voltage (system voltage)</li>
                  <li>Secondary voltage (usually 110V or 63.5V)</li>
                  <li>Burden (connected load in VA)</li>
                  <li>Accuracy class (0.1 to 3.0)</li>
                </ul>
              </div>
            )}
          </div>

          {/* Quick Tips */}
          <div className="card mt-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">💡 Quick Tips</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>• All required fields are marked with <span className="text-red-500">*</span></li>
              <li>• Double-check voltage class/rating values</li>
              <li>• Lower accuracy class (0.1) means higher precision</li>
              <li>• Select appropriate cooling type based on application</li>
            </ul>
          </div>
        </div>
      </div>

      {/* History Link */}
      <div className="mt-8 text-center">
        <Link to="/history" className="text-blue-600 hover:text-blue-700 font-medium">
          View Specification History →
        </Link>
      </div>
    </div>
  );
};

export default TransformerForm;

