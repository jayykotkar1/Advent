import React, { useRef, useMemo, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Html, PerspectiveCamera, Float, MeshReflectorMaterial, Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';

// Power Transformer 3D Model
const PowerTransformerModel = ({ dimensions, explosionView = false, wireframeMode = false, modelColor = '#fbbf24' }) => {
  const groupRef = useRef();
  
  // Provide default values to prevent crashes
  const rating = dimensions?.rating || dimensions?.transformer_rating || 100;
  const primary_voltage = dimensions?.primary_voltage || 11000;
  const secondary_voltage = dimensions?.secondary_voltage || 415;

  console.log('PowerTransformerModel rendering with:', { rating, primary_voltage, secondary_voltage });

  // Scale model based on kVA rating
  const scale = Math.min(Math.max(rating / 100, 0.6), 3);
  const height = 1.8 * scale;
  const width = 1.2 * scale;
  const depth = 0.8 * scale;

  // Explosion offset
  const explosionOffset = explosionView ? 0.5 : 0;

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.3}>
      <group ref={groupRef}>
        {/* Main Tank Body with metallic finish */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial
            color={modelColor}
            metalness={0.9}
            roughness={0.15}
            envMapIntensity={1.5}
            emissive={modelColor}
            emissiveIntensity={0.1}
            wireframe={wireframeMode}
          />
        </mesh>

        {/* Oil Conservator Tank on top */}
        <group position={[0, height / 2 + 0.25 + explosionOffset, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.5, 32]} />
            <meshStandardMaterial
              color="#718096"
              metalness={0.85}
              roughness={0.2}
              wireframe={wireframeMode}
            />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <sphereGeometry args={[0.15, 32, 32]} />
            <meshStandardMaterial 
              color="#f59e0b" 
              emissive="#f59e0b" 
              emissiveIntensity={0.3}
              wireframe={wireframeMode}
            />
          </mesh>
        </group>

        {/* Cooling Radiators */}
        {[-1, 1].map((side, idx) => (
          <group key={idx} position={[side * (width / 2 + 0.15 + explosionOffset * side), 0, 0]}>
            {[...Array(5)].map((_, i) => (
              <mesh
                key={i}
                position={[0, (i - 2) * 0.3, 0]}
                castShadow
              >
                <boxGeometry args={[0.08, 0.25, depth * 0.9]} />
                <meshStandardMaterial
                  color="#2d3748"
                  metalness={0.7}
                  roughness={0.3}
                  wireframe={wireframeMode}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* High Voltage Bushings */}
        <group position={[0, height / 2 + explosionOffset, -depth / 2 - explosionOffset]}>
          {[-0.3, 0, 0.3].map((x, idx) => (
            <mesh key={idx} position={[x, 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 0.8, 16]} />
              <meshStandardMaterial
                color="#cbd5e0"
                metalness={0.8}
                roughness={0.1}
                wireframe={wireframeMode}
              />
            </mesh>
          ))}
        </group>

        {/* Low Voltage Bushings */}
        <group position={[0, height / 2 + explosionOffset, depth / 2 + explosionOffset]}>
          {[-0.25, 0.25].map((x, idx) => (
            <mesh key={idx} position={[x, 0.3, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.1, 0.6, 16]} />
              <meshStandardMaterial
                color="#cbd5e0"
                metalness={0.8}
                roughness={0.1}
              />
            </mesh>
          ))}
        </group>

        {/* Base Platform */}
        <mesh position={[0, -height / 2 - 0.08, 0]} receiveShadow>
          <boxGeometry args={[width + 0.3, 0.15, depth + 0.3]} />
          <meshStandardMaterial
            color="#1a202c"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>

        {/* Nameplate */}
        <mesh position={[width / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.4, 0.3]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Labels */}
        <Html position={[0, height / 2 + 0.9, -depth / 2]} center>
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg">
            HV: {primary_voltage}V
          </div>
        </Html>
        <Html position={[0, height / 2 + 0.5, depth / 2]} center>
          <div className="bg-gradient-to-r from-green-600 to-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-lg">
            LV: {secondary_voltage}V
          </div>
        </Html>
        <Html position={[width / 2 + 0.02, 0, 0]} center>
          <div className="bg-gradient-to-r from-yellow-500 to-amber-600 text-white px-2 py-1 rounded text-xs font-semibold">
            {rating} kVA
          </div>
        </Html>
      </group>
    </Float>
  );
};

// CT (Current Transformer) 3D Model
const CTModel = ({ dimensions }) => {
  const groupRef = useRef();
  
  // Provide default values to prevent crashes
  const primary_current = dimensions?.primary_current || 600;
  const secondary_current = dimensions?.secondary_current || 5;

  console.log('CTModel rendering with:', { primary_current, secondary_current });

  // Scale model based on current rating
  const scale = Math.min(Math.max(primary_current / 500, 0.8), 2);
  const ringRadius = 0.4 * scale;
  const ringThickness = 0.1 * scale;

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });

  // Create magnetic field effect particles
  const magneticField = useMemo(() => {
    const points = [];
    for (let i = 0; i < 50; i++) {
      const angle = (i / 50) * Math.PI * 2;
      const radius = ringRadius + 0.15;
      points.push(
        new THREE.Vector3(
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 0.5,
          Math.sin(angle) * radius
        )
      );
    }
    return points;
  }, [ringRadius]);

  return (
    <Float speed={2} rotationIntensity={0.3} floatIntensity={0.2}>
      <group ref={groupRef} scale={scale}>
        {/* Core - Toroidal shape with enhanced materials */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[ringRadius, ringThickness, 24, 48]} />
          <meshStandardMaterial
            color="#3b82f6"
            metalness={0.9}
            roughness={0.1}
            envMapIntensity={2}
            emissive="#2563eb"
            emissiveIntensity={0.2}
          />
        </mesh>

        {/* Primary Winding - Copper coils */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[ringRadius + 0.03, ringRadius + 0.03, 0.2, 48]} />
          <meshStandardMaterial
            color="#d97706"
            metalness={0.95}
            roughness={0.05}
            emissive="#d97706"
            emissiveIntensity={0.1}
          />
        </mesh>

        {/* Secondary Winding visualization */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[ringRadius - 0.05, ringRadius - 0.05, 0.15, 48]} />
          <meshStandardMaterial
            color="#b45309"
            metalness={0.9}
            roughness={0.1}
            transparent
            opacity={0.8}
          />
        </mesh>

        {/* Terminal connections */}
        {[0, Math.PI].map((angle, idx) => (
          <group key={idx} rotation={[0, angle, 0]}>
            <mesh position={[ringRadius + 0.15, 0, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.05, 0.25, 16]} />
              <meshStandardMaterial
                color="#94a3b8"
                metalness={0.85}
                roughness={0.15}
              />
            </mesh>
            <mesh position={[ringRadius + 0.25, 0, 0]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshStandardMaterial
                color={idx === 0 ? "#ef4444" : "#22c55e"}
                emissive={idx === 0 ? "#ef4444" : "#22c55e"}
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        ))}

        {/* Magnetic field visualization */}
        <Sparkles
          count={30}
          scale={ringRadius * 3}
          size={2}
          speed={0.3}
          color="#60a5fa"
        />

        {/* Labels with enhanced styling */}
        <Html position={[ringRadius + 0.35, 0, 0]} center>
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xl border border-blue-400">
            Primary: {primary_current}A
          </div>
        </Html>
        <Html position={[-ringRadius - 0.35, 0, 0]} center>
          <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xl border border-green-400">
            Secondary: {secondary_current}A
          </div>
        </Html>
      </group>
    </Float>
  );
};

// PT (Potential Transformer) 3D Model
const PTModel = ({ dimensions }) => {
  const groupRef = useRef();
  
  // Provide default values to prevent crashes
  const primary_voltage = dimensions?.primary_voltage || 11000;
  const secondary_voltage = dimensions?.secondary_voltage || 110;

  console.log('PTModel rendering with:', { primary_voltage, secondary_voltage });

  // Scale model based on voltage rating
  const scale = Math.min(Math.max(primary_voltage / 5000, 0.8), 2.5);
  const height = 1.5 * scale;
  const radius = 0.45 * scale;

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.25;
    }
  });

  return (
    <Float speed={1.8} rotationIntensity={0.25} floatIntensity={0.25}>
      <group ref={groupRef} scale={scale}>
        {/* Main tank/body with enhanced metallic finish */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius * 1.05, height, 48]} />
          <meshStandardMaterial
            color="#10b981"
            metalness={0.85}
            roughness={0.2}
            envMapIntensity={1.8}
            emissive="#059669"
            emissiveIntensity={0.15}
          />
        </mesh>

        {/* Oil level indicator */}
        <mesh position={[radius + 0.02, height * 0.3, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.3, 16]} />
          <meshStandardMaterial
            color="#fbbf24"
            metalness={0.7}
            roughness={0.3}
            transparent
            opacity={0.8}
          />
        </mesh>

        {/* Top mounting plate */}
        <mesh position={[0, height / 2 + 0.05, 0]} castShadow>
          <cylinderGeometry args={[radius + 0.08, radius + 0.08, 0.1, 48]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.7}
            roughness={0.35}
          />
        </mesh>

        {/* High Voltage Bushings with porcelain insulators */}
        {[0, 0.25].map((offset, idx) => (
          <group key={idx} position={[offset, height / 2 + 0.15, 0]}>
            {/* Porcelain insulator segments */}
            {[0, 0.15, 0.3].map((y, segIdx) => (
              <mesh key={segIdx} position={[0, y, 0]} castShadow>
                <cylinderGeometry args={[0.09 - segIdx * 0.01, 0.11 - segIdx * 0.01, 0.1, 24]} />
                <meshStandardMaterial
                  color="#e0e7ff"
                  metalness={0.3}
                  roughness={0.1}
                />
              </mesh>
            ))}
            {/* Terminal cap */}
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.08, 24, 24]} />
              <meshStandardMaterial
                color={idx === 0 ? "#dc2626" : "#16a34a"}
                emissive={idx === 0 ? "#dc2626" : "#16a34a"}
                emissiveIntensity={0.4}
                metalness={0.8}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* Base with mounting bolts */}
        <group position={[0, -height / 2 - 0.15, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[radius + 0.15, radius + 0.15, 0.15, 48]} />
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          {/* Mounting bolts */}
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle, idx) => (
            <mesh
              key={idx}
              position={[
                Math.cos(angle) * (radius + 0.1),
                0.08,
                Math.sin(angle) * (radius + 0.1),
              ]}
            >
              <cylinderGeometry args={[0.03, 0.03, 0.1, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Internal windings visualization (semi-transparent) */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[radius * 0.65, radius * 0.65, height * 0.75, 48]} />
          <meshStandardMaterial
            color="#d97706"
            metalness={0.9}
            roughness={0.1}
            transparent
            opacity={0.5}
          />
        </mesh>

        {/* Core structure (inside windings) */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[radius * 0.45, radius * 0.45, height * 0.8, 32]} />
          <meshStandardMaterial
            color="#1e40af"
            metalness={0.85}
            roughness={0.15}
            transparent
            opacity={0.6}
          />
        </mesh>

        {/* Voltage indicator sparkles */}
        <Sparkles
          count={20}
          scale={radius * 4}
          size={1.5}
          speed={0.2}
          color="#8b5cf6"
        />

        {/* Labels with enhanced styling */}
        <Html position={[0, height / 2 + 0.7, 0]} center>
          <div className="bg-gradient-to-r from-red-600 to-rose-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xl border border-red-400">
            HV: {primary_voltage}V
          </div>
        </Html>
        <Html position={[0.25, height / 2 + 0.7, 0]} center>
          <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-xl border border-green-400">
            LV: {secondary_voltage}V
          </div>
        </Html>
      </group>
    </Float>
  );
};

// Main 3D Model Component
const TransformerModel = ({ 
  type, 
  dimensions, 
  lightingMode = 'sunset', 
  showParticles = true, 
  explosionView = false, 
  wireframeMode = false, 
  cameraView = 'default',
  modelColor = '#fbbf24',
  materialType = 'metallic',
  animationSpeed = 1,
  showGrid = false,
  showAxes = false,
  xrayMode = false,
  backgroundPattern = 'gradient',
  showMeasurements = false
}) => {
  const [autoRotate, setAutoRotate] = useState(true);
  const [error, setError] = useState(null);
  const [showStats, setShowStats] = useState(false);
  const [fps, setFps] = useState(60);

  // Log props for debugging
  console.log('TransformerModel received:', { type, dimensions, lightingMode, showParticles });

  // Camera positions based on view
  const cameraPositions = {
    default: [4, 3, 4],
    top: [0, 8, 0],
    front: [0, 3, 8],
    side: [8, 3, 0],
    closeup: [2, 2, 2]
  };

  // Background patterns
  const backgrounds = {
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
    solid: '#1a1a2e',
    light: '#f0f0f0',
    dots: 'radial-gradient(circle, #667eea 1px, transparent 1px)',
    grid: 'repeating-linear-gradient(0deg, #667eea33 0px, #667eea33 1px, transparent 1px, transparent 20px), repeating-linear-gradient(90deg, #667eea33 0px, #667eea33 1px, transparent 1px, transparent 20px)'
  };

  // Material properties
  const getMaterialProps = () => {
    switch (materialType) {
      case 'glass':
        return { metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.6 };
      case 'plastic':
        return { metalness: 0.3, roughness: 0.7, transparent: false, opacity: 1 };
      case 'matte':
        return { metalness: 0, roughness: 1, transparent: false, opacity: 1 };
      case 'chrome':
        return { metalness: 1, roughness: 0, transparent: false, opacity: 1 };
      default: // metallic
        return { metalness: 0.9, roughness: 0.15, transparent: false, opacity: 1 };
    }
  };

  // Check WebGL support
  React.useEffect(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      console.error('WebGL not supported!');
      setError(new Error('WebGL is not supported in your browser. Please use a modern browser like Chrome, Firefox, or Edge.'));
    } else {
      console.log('WebGL is supported ✓');
    }
  }, []);

  if (error) {
    return (
      <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl bg-red-50 flex items-center justify-center" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
        <div className="text-center p-4 sm:p-8 max-w-md mx-auto">
          <p className="text-red-600 font-semibold mb-2 text-base sm:text-lg">⚠️ 3D Visualization Error</p>
          <p className="text-xs sm:text-sm text-gray-600 mb-4">{error.message}</p>
          <div className="text-xs text-gray-500 bg-gray-100 p-2 sm:p-3 rounded">
            <p className="font-medium mb-2">Troubleshooting Tips:</p>
            <ul className="text-left space-y-1">
              <li>• Enable hardware acceleration in your browser settings</li>
              <li>• Update your graphics drivers</li>
              <li>• Try a different browser (Chrome/Firefox recommended)</li>
              <li>• Disable browser extensions that may block WebGL</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  try {
    return (
      <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
        <Suspense fallback={
          <div className="flex items-center justify-center h-full bg-gradient-to-br from-gray-100 to-gray-200">
            <div className="text-center">
              <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-sm sm:text-base text-gray-600">Loading 3D Model...</p>
            </div>
          </div>
        }>
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: cameraPositions[cameraView] || cameraPositions.default, fov: 45 }}
            style={{
              background: backgrounds[backgroundPattern] || backgrounds.gradient,
            }}
            onCreated={() => console.log('Canvas created successfully')}
            onError={(error) => {
              console.error('Canvas error:', error);
              setError(error);
            }}
            gl={{ 
              antialias: true,
              alpha: false,
              preserveDrawingBuffer: true 
            }}
            onPointerMissed={() => console.log('Clicked background')}
          >
          {/* Enhanced Lighting Setup */}
          <ambientLight intensity={xrayMode ? 0.8 : 0.4} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={xrayMode ? 0.5 : 1.2}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
          />
          <pointLight position={[-10, 5, -5]} intensity={0.8} color="#60a5fa" />
          <pointLight position={[10, -5, 5]} intensity={0.6} color="#f472b6" />
          <spotLight
            position={[0, 10, 0]}
            intensity={0.5}
            angle={0.6}
            penumbra={1}
            castShadow
          />

          {/* Grid Helper */}
          {showGrid && (
            <gridHelper args={[20, 20, '#667eea', '#aaaaaa']} position={[0, -2.4, 0]} />
          )}

          {/* Axes Helper */}
          {showAxes && (
            <axesHelper args={[5]} position={[0, 0, 0]} />
          )}

          {/* Model Selection */}
          <Suspense fallback={null}>
            {type === 'CT' ? (
              <CTModel 
                dimensions={dimensions} 
                explosionView={explosionView} 
                wireframeMode={wireframeMode} 
                modelColor={modelColor}
                materialProps={getMaterialProps()}
                xrayMode={xrayMode}
                animationSpeed={animationSpeed}
                showMeasurements={showMeasurements}
              />
            ) : type === 'PT' ? (
              <PTModel 
                dimensions={dimensions} 
                explosionView={explosionView} 
                wireframeMode={wireframeMode} 
                modelColor={modelColor}
                materialProps={getMaterialProps()}
                xrayMode={xrayMode}
                animationSpeed={animationSpeed}
                showMeasurements={showMeasurements}
              />
            ) : (
              <PowerTransformerModel 
                dimensions={dimensions} 
                explosionView={explosionView} 
                wireframeMode={wireframeMode} 
                modelColor={modelColor}
                materialProps={getMaterialProps()}
                xrayMode={xrayMode}
                animationSpeed={animationSpeed}
                showMeasurements={showMeasurements}
              />
            )}
          </Suspense>

          {/* Particles */}
          {showParticles && (
            <Sparkles
              count={50}
              scale={8}
              size={3}
              speed={0.4 * animationSpeed}
              color={modelColor}
              opacity={xrayMode ? 0.3 : 1}
            />
          )}

          {/* Enhanced Ground with Reflections */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]} receiveShadow>
            <planeGeometry args={[20, 20]} />
            <MeshReflectorMaterial
              blur={[300, 100]}
              resolution={512}
              mixBlur={1}
              mixStrength={wireframeMode || xrayMode ? 0.2 : 0.5}
              roughness={1}
              depthScale={1.2}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
              color="#1a1a2e"
              metalness={0.8}
            />
          </mesh>

          {/* Soft Contact Shadows */}
          <ContactShadows
            position={[0, -2.4, 0]}
            opacity={0.6}
            scale={15}
            blur={2.5}
            far={5}
          />

          {/* Interactive Controls */}
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            autoRotate={autoRotate && animationSpeed > 0}
            autoRotateSpeed={0.5 * animationSpeed}
            minDistance={3}
            maxDistance={12}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 1.5}
          />

          {/* Studio Environment for Realistic Reflections */}
          <Suspense fallback={null}>
            <Environment preset={lightingMode} />
          </Suspense>
        </Canvas>
        </Suspense>

      {/* Enhanced Info Overlay */}
      <div className="absolute bottom-3 sm:bottom-6 left-3 sm:left-6 bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-md text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg sm:rounded-xl shadow-2xl border border-white/10 max-w-xs sm:max-w-none">
        <p className="font-bold text-sm sm:text-lg mb-1">
          {type === 'CT' ? '⚡ Current Transformer' : type === 'PT' ? '🔌 Potential Transformer' : '🔋 Power Transformer'}
        </p>
        <p className="text-xs text-gray-300 mb-2 hidden sm:block">
          Interactive 3D Visualization
        </p>
        <div className="flex flex-wrap gap-1 sm:gap-2 text-xs">
          <span className="bg-white/10 px-2 py-1 rounded">🖱️ Drag</span>
          <span className="bg-white/10 px-2 py-1 rounded">🔍 Zoom</span>
          <span className="bg-white/10 px-2 py-1 rounded hidden sm:inline">⌨️ Pan</span>
        </div>
        {showStats && (
          <div className="mt-2 pt-2 border-t border-white/20 text-xs space-y-1">
            <div>🎬 Environment: {lightingMode}</div>
            <div>📷 Camera: {cameraView}</div>
            <div>✨ Particles: {showParticles ? 'On' : 'Off'}</div>
            <div>🎭 Material: {materialType}</div>
            <div>⚡ Speed: {animationSpeed}x</div>
            <div>🖼️ Background: {backgroundPattern}</div>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="absolute top-3 sm:top-6 right-3 sm:right-6 flex gap-2 flex-wrap justify-end max-w-md">
        <button
          onClick={() => setShowStats(!showStats)}
          className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
          title="Toggle Stats"
        >
          <span className="hidden sm:inline">📊 {showStats ? 'Hide' : 'Stats'}</span>
          <span className="sm:hidden">📊</span>
        </button>
        <button
          onClick={() => {
            const canvas = document.querySelector('canvas');
            if (canvas) {
              const link = document.createElement('a');
              link.download = `transformer-${type}-${Date.now()}.png`;
              link.href = canvas.toDataURL();
              link.click();
              alert('Screenshot saved! 📸');
            }
          }}
          className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
          title="Take Screenshot"
        >
          <span className="hidden sm:inline">📸 Capture</span>
          <span className="sm:hidden">📸</span>
        </button>
        <button
          onClick={() => window.location.reload()}
          className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
          title="Reset All Settings"
        >
          <span className="hidden sm:inline">🔄 Reset</span>
          <span className="sm:hidden">🔄</span>
        </button>
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className="bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-md text-white px-3 sm:px-4 py-2 rounded-lg shadow-lg transition-all duration-300 border border-white/20 font-semibold text-xs sm:text-sm touch-manipulation"
          title={autoRotate ? 'Pause Rotation' : 'Start Rotation'}
        >
          <span className="hidden sm:inline">{autoRotate ? '⏸️ Pause' : '▶️ Rotate'}</span>
          <span className="sm:hidden">{autoRotate ? '⏸️' : '▶️'}</span>
        </button>
      </div>
    </div>
  );
  } catch (err) {
    console.error('TransformerModel render error:', err);
    return (
      <div className="canvas-container relative w-full rounded-xl overflow-hidden shadow-2xl bg-yellow-50 flex items-center justify-center" style={{ height: 'clamp(400px, 60vh, 600px)' }}>
        <div className="text-center p-4 sm:p-8">
          <p className="text-yellow-600 font-semibold text-sm sm:text-base mb-2">Unable to render 3D model</p>
          <p className="text-xs sm:text-sm text-gray-600">{err.message}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 active:bg-yellow-700 text-sm touch-manipulation"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
};

export default TransformerModel;

