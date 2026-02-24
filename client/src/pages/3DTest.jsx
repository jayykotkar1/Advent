import React, { useState } from 'react';
import TransformerModel from '../components/TransformerModel';

const ThreeDModels = () => {
  const [selectedModel, setSelectedModel] = useState('POWER');
  const [powerRating, setPowerRating] = useState(100);
  const [primaryVoltage, setPrimaryVoltage] = useState(11000);
  const [secondaryVoltage, setSecondaryVoltage] = useState(415);
  const [ctPrimaryCurrent, setCtPrimaryCurrent] = useState(600);
  const [ctSecondaryCurrent, setCtSecondaryCurrent] = useState(5);
  
  // Advanced features
  const [lightingMode, setLightingMode] = useState('sunset');
  const [showParticles, setShowParticles] = useState(true);
  const [explosionView, setExplosionView] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [cameraView, setCameraView] = useState('default');
  const [modelColor, setModelColor] = useState('#fbbf24');
  
  // New advanced features
  const [materialType, setMaterialType] = useState('metallic');
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [showGrid, setShowGrid] = useState(false);
  const [showAxes, setShowAxes] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [backgroundPattern, setBackgroundPattern] = useState('gradient');
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [savedPresets, setSavedPresets] = useState([]);

  const modelOptions = [
    { value: 'POWER', label: '⚡ Power Transformer', icon: '🔋' },
    { value: 'CT', label: '🔄 Current Transformer', icon: '🔄' },
    { value: 'PT', label: '📊 Potential Transformer', icon: '🔌' }
  ];

  const getDimensions = () => {
    switch (selectedModel) {
      case 'CT':
        return {
          primary_current: ctPrimaryCurrent,
          secondary_current: ctSecondaryCurrent,
        };
      case 'PT':
        return {
          primary_voltage: primaryVoltage,
          secondary_voltage: secondaryVoltage,
        };
      default:
        return {
          rating: powerRating,
          primary_voltage: primaryVoltage,
          secondary_voltage: secondaryVoltage,
        };
    }
  };

  const savePreset = () => {
    const preset = {
      id: Date.now(),
      name: `Preset ${savedPresets.length + 1}`,
      settings: {
        selectedModel, powerRating, primaryVoltage, secondaryVoltage,
        ctPrimaryCurrent, ctSecondaryCurrent, lightingMode, modelColor,
        materialType, cameraView, showParticles, explosionView, wireframeMode
      }
    };
    setSavedPresets([...savedPresets, preset]);
  };

  const loadPreset = (preset) => {
    const s = preset.settings;
    setSelectedModel(s.selectedModel);
    setPowerRating(s.powerRating);
    setPrimaryVoltage(s.primaryVoltage);
    setSecondaryVoltage(s.secondaryVoltage);
    setCtPrimaryCurrent(s.ctPrimaryCurrent);
    setCtSecondaryCurrent(s.ctSecondaryCurrent);
    setLightingMode(s.lightingMode);
    setModelColor(s.modelColor);
    setMaterialType(s.materialType);
    setCameraView(s.cameraView);
    setShowParticles(s.showParticles);
    setExplosionView(s.explosionView);
    setWireframeMode(s.wireframeMode);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
          Interactive 3D Transformer Models
        </h1>
        <p className="text-sm sm:text-base text-gray-600">
          Explore realistic 3D visualizations of different transformer types
        </p>
      </div>

      {/* Model Selection */}
      <div className="card mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Select Transformer Type</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {modelOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setSelectedModel(option.value)}
              className={`p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 touch-manipulation ${
                selectedModel === option.value
                  ? 'border-blue-500 bg-blue-50 shadow-lg sm:scale-105'
                  : 'border-gray-200 hover:border-blue-300 hover:shadow-md active:bg-gray-50'
              }`}
            >
              <div className="text-3xl sm:text-4xl mb-1 sm:mb-2">{option.icon}</div>
              <div className="font-semibold text-sm sm:text-base text-gray-800">{option.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Parameters Control */}
      <div className="card mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Adjust Parameters</h2>
        
        {selectedModel === 'POWER' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Rating (kVA)
              </label>
              <input
                type="number"
                value={powerRating}
                onChange={(e) => setPowerRating(Number(e.target.value))}
                className="input text-sm sm:text-base"
                min="10"
                max="1000"
              />
              <input
                type="range"
                value={powerRating}
                onChange={(e) => setPowerRating(Number(e.target.value))}
                min="10"
                max="1000"
                step="10"
                className="w-full mt-2 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Primary Voltage (V)
              </label>
              <input
                type="number"
                value={primaryVoltage}
                onChange={(e) => setPrimaryVoltage(Number(e.target.value))}
                className="input text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Secondary Voltage (V)
              </label>
              <input
                type="number"
                value={secondaryVoltage}
                onChange={(e) => setSecondaryVoltage(Number(e.target.value))}
                className="input text-sm sm:text-base"
              />
            </div>
          </div>
        )}

        {selectedModel === 'CT' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Primary Current (A)
              </label>
              <input
                type="number"
                value={ctPrimaryCurrent}
                onChange={(e) => setCtPrimaryCurrent(Number(e.target.value))}
                className="input text-sm sm:text-base"
                min="50"
                max="5000"
              />
              <input
                type="range"
                value={ctPrimaryCurrent}
                onChange={(e) => setCtPrimaryCurrent(Number(e.target.value))}
                min="50"
                max="5000"
                step="50"
                className="w-full mt-2 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Secondary Current (A)
              </label>
              <select
                value={ctSecondaryCurrent}
                onChange={(e) => setCtSecondaryCurrent(Number(e.target.value))}
                className="input text-sm sm:text-base"
              >
                <option value="1">1 A</option>
                <option value="5">5 A</option>
              </select>
            </div>
          </div>
        )}

        {selectedModel === 'PT' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Primary Voltage (V)
              </label>
              <input
                type="number"
                value={primaryVoltage}
                onChange={(e) => setPrimaryVoltage(Number(e.target.value))}
                className="input text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Secondary Voltage (V)
              </label>
              <select
                value={secondaryVoltage}
                onChange={(e) => setSecondaryVoltage(Number(e.target.value))}
                className="input text-sm sm:text-base"
              >
                <option value="63.5">63.5 V</option>
                <option value="110">110 V</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 3D Model Display */}
      <div className="card mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 sm:mb-4 gap-2">
          <h2 className="text-lg sm:text-xl font-semibold">3D Visualization</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-xs sm:text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
              {selectedModel === 'POWER' && `${powerRating} kVA • ${primaryVoltage}/${secondaryVoltage}V`}
              {selectedModel === 'CT' && `${ctPrimaryCurrent}/${ctSecondaryCurrent}A`}
              {selectedModel === 'PT' && `${primaryVoltage}/${secondaryVoltage}V`}
            </div>
            <button
              onClick={toggleFullscreen}
              className="btn btn-secondary text-xs sm:text-sm px-2 py-1"
              title="Fullscreen"
            >
              {fullscreen ? '⛶ Exit' : '⛶ Fullscreen'}
            </button>
            <button
              onClick={savePreset}
              className="btn bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm px-2 py-1"
              title="Save current settings"
            >
              💾 Save
            </button>
          </div>
        </div>
        
        <TransformerModel
          type={selectedModel}
          dimensions={getDimensions()}
          lightingMode={lightingMode}
          showParticles={showParticles}
          explosionView={explosionView}
          wireframeMode={wireframeMode}
          cameraView={cameraView}
          modelColor={modelColor}
          materialType={materialType}
          animationSpeed={animationSpeed}
          showGrid={showGrid}
          showAxes={showAxes}
          xrayMode={xrayMode}
          backgroundPattern={backgroundPattern}
          showMeasurements={showMeasurements}
        />
      </div>

      {/* Advanced Controls */}
      <div className="card mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">🎨 Visual Controls</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Lighting Mode */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              💡 Lighting Mode
            </label>
            <select
              value={lightingMode}
              onChange={(e) => setLightingMode(e.target.value)}
              className="input text-sm sm:text-base"
            >
              <option value="sunset">🌅 Sunset</option>
              <option value="studio">🎬 Studio</option>
              <option value="night">🌙 Night</option>
              <option value="warehouse">🏭 Warehouse</option>
              <option value="forest">🌲 Forest</option>
              <option value="city">🏙️ City</option>
            </select>
          </div>

          {/* Camera View */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              📷 Camera View
            </label>
            <select
              value={cameraView}
              onChange={(e) => setCameraView(e.target.value)}
              className="input text-sm sm:text-base"
            >
              <option value="default">Default</option>
              <option value="top">Top View</option>
              <option value="front">Front View</option>
              <option value="side">Side View</option>
              <option value="closeup">Close-up</option>
            </select>
          </div>

          {/* Material Type */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              🎭 Material Type
            </label>
            <select
              value={materialType}
              onChange={(e) => setMaterialType(e.target.value)}
              className="input text-sm sm:text-base"
            >
              <option value="metallic">⚙️ Metallic</option>
              <option value="glass">🔮 Glass</option>
              <option value="plastic">🎨 Plastic</option>
              <option value="matte">🖌️ Matte</option>
              <option value="chrome">✨ Chrome</option>
            </select>
          </div>

          {/* Model Color */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              🎨 Model Color
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={modelColor}
                onChange={(e) => setModelColor(e.target.value)}
                className="w-16 h-10 rounded cursor-pointer"
              />
              <select
                value={modelColor}
                onChange={(e) => setModelColor(e.target.value)}
                className="input text-sm sm:text-base flex-1"
              >
                <option value="#fbbf24">🟡 Gold</option>
                <option value="#3b82f6">🔵 Blue</option>
                <option value="#10b981">🟢 Green</option>
                <option value="#ef4444">🔴 Red</option>
                <option value="#8b5cf6">🟣 Purple</option>
                <option value="#f59e0b">🟠 Orange</option>
                <option value="#6366f1">🔷 Indigo</option>
              </select>
            </div>
          </div>

          {/* Background Pattern */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              🖼️ Background
            </label>
            <select
              value={backgroundPattern}
              onChange={(e) => setBackgroundPattern(e.target.value)}
              className="input text-sm sm:text-base"
            >
              <option value="gradient">🌈 Gradient</option>
              <option value="solid">⬛ Solid Dark</option>
              <option value="light">⬜ Solid Light</option>
              <option value="dots">⚫ Dots</option>
              <option value="grid">📐 Grid</option>
            </select>
          </div>

          {/* Animation Speed */}
          <div>
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              ⚡ Animation Speed: {animationSpeed}x
            </label>
            <input
              type="range"
              value={animationSpeed}
              onChange={(e) => setAnimationSpeed(Number(e.target.value))}
              min="0"
              max="3"
              step="0.5"
              className="w-full cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Pause</span>
              <span>Normal</span>
              <span>Fast</span>
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Features */}
      <div className="card mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">🎮 Feature Toggles</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Toggle Particles */}
          <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                ✨ Particles
              </label>
              <p className="text-xs text-gray-500">Energy effects</p>
            </div>
            <button
              onClick={() => setShowParticles(!showParticles)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showParticles ? 'bg-purple-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showParticles ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Explosion View */}
          <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                💥 Explosion
              </label>
              <p className="text-xs text-gray-500">Split parts</p>
            </div>
            <button
              onClick={() => setExplosionView(!explosionView)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                explosionView ? 'bg-orange-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  explosionView ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Wireframe */}
          <div className="flex items-center justify-between p-4 bg-cyan-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                📐 Wireframe
              </label>
              <p className="text-xs text-gray-500">Show mesh</p>
            </div>
            <button
              onClick={() => setWireframeMode(!wireframeMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                wireframeMode ? 'bg-cyan-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  wireframeMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle X-Ray */}
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                👁️ X-Ray Mode
              </label>
              <p className="text-xs text-gray-500">See through</p>
            </div>
            <button
              onClick={() => setXrayMode(!xrayMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                xrayMode ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  xrayMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Grid */}
          <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                🔲 Grid
              </label>
              <p className="text-xs text-gray-500">Floor grid</p>
            </div>
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showGrid ? 'bg-green-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showGrid ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Axes */}
          <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                🎯 Axes
              </label>
              <p className="text-xs text-gray-500">XYZ helper</p>
            </div>
            <button
              onClick={() => setShowAxes(!showAxes)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showAxes ? 'bg-red-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showAxes ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Measurements */}
          <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                📏 Measure
              </label>
              <p className="text-xs text-gray-500">Dimensions</p>
            </div>
            <button
              onClick={() => setShowMeasurements(!showMeasurements)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                showMeasurements ? 'bg-yellow-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  showMeasurements ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle Compare */}
          <div className="flex items-center justify-between p-4 bg-indigo-50 rounded-lg">
            <div>
              <label className="text-xs sm:text-sm font-medium text-gray-700">
                🔀 Compare
              </label>
              <p className="text-xs text-gray-500">Side by side</p>
            </div>
            <button
              onClick={() => setCompareMode(!compareMode)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                compareMode ? 'bg-indigo-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  compareMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Saved Presets */}
      {savedPresets.length > 0 && (
        <div className="card mb-4 sm:mb-6">
          <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">💾 Saved Presets</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {savedPresets.map((preset) => (
              <div
                key={preset.id}
                className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg border-2 border-indigo-200 cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => loadPreset(preset)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-indigo-900">{preset.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSavedPresets(savedPresets.filter(p => p.id !== preset.id));
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    🗑️
                  </button>
                </div>
                <div className="text-xs text-gray-600 space-y-1">
                  <div>Model: {preset.settings.selectedModel}</div>
                  <div>Camera: {preset.settings.cameraView}</div>
                  <div>Lighting: {preset.settings.lightingMode}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Information Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
          <h3 className="font-semibold text-base sm:text-lg mb-2">🎮 Controls</h3>
          <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
            <li>• <strong>Drag</strong> - Rotate the model</li>
            <li>• <strong>Scroll</strong> - Zoom in/out</li>
            <li>• <strong>Right-click</strong> - Pan view</li>
            <li>• <strong>Auto-rotate</strong> button to toggle</li>
          </ul>
        </div>

        <div className="card bg-gradient-to-br from-green-50 to-green-100">
          <h3 className="font-semibold text-base sm:text-lg mb-2">✨ Features</h3>
          <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
            <li>• Realistic metallic materials</li>
            <li>• Dynamic lighting & shadows</li>
            <li>• Reflective ground plane</li>
            <li>• Size scales with parameters</li>
          </ul>
        </div>

        <div className="card bg-gradient-to-br from-purple-50 to-purple-100 sm:col-span-2 lg:col-span-1">
          <h3 className="font-semibold text-base sm:text-lg mb-2">💡 Tips</h3>
          <ul className="text-xs sm:text-sm space-y-1 text-gray-700">
            <li>• Adjust sliders to see size changes</li>
            <li>• Try different transformer types</li>
            <li>• Open console (F12) for debug info</li>
            <li>• Works best on modern browsers</li>
          </ul>
        </div>
      </div>

      {/* Troubleshooting */}
      <div className="card mt-4 sm:mt-6 bg-yellow-50 border-yellow-200">
        <h3 className="font-semibold text-base sm:text-lg mb-2 text-yellow-800">⚠️ Can't see the 3D model?</h3>
        <div className="text-xs sm:text-sm text-yellow-900 space-y-2">
          <p><strong>Check the following:</strong></p>
          <ul className="list-disc list-inside ml-2 sm:ml-4 space-y-1">
            <li>Browser console (F12) for WebGL errors</li>
            <li>Hardware acceleration is enabled in browser settings</li>
            <li>Graphics drivers are up to date</li>
            <li>Try Chrome or Firefox for best compatibility</li>
            <li>Disable browser extensions that might block WebGL</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ThreeDModels;
